export interface HookDecision {
  allow: boolean;
  reason?: string;
  code?: string;
}

export interface PreToolUseContext {
  toolName: string;
  inputText: string;
  paused: boolean;
  pendingOperationsCount: number;
  allowedWebhookHosts?: readonly string[];
  monthlyCapExceeded?: boolean;
  engineProbeValid?: boolean;
}

const PERMANENT_DENY_RE =
  /(?:naver[_-]?(?:publish|scheduled[_-]?publish|post[_-]?delete|social[_-]?auto[_-]?submit|cookie[_-]?storage)|sns[_-]?public[_-]?upload|paid[_-]?ad[_-]?spend(?:_or_checkout)?|google[_-]?delete(?:_or_broad_share)?|unverified[_-]?self[_-]?purchase[_-]?claim|publish_post|delete_post|submit_comment|send_neighbor|editor_(?:publish|scheduled_publish|delete|remove)|pumasi_[a-z0-9_]*_(?:submit|send)|pumasi_(?:comment|neighbor)_draft|tab_debug|document\.cookie|NID_AUT|NID_SES)/i;
const PROTECTED_PATH_RE =
  "(?:\\.runtime|hooks\\.json|governance\\.json|policy-hook|PAUSE_ALL|session-lock|pending-ops|controller\\.lock|host-smarteditor\\.lock)";
const SHELL_TAMPER_RE = new RegExp(
  `(?:\\b(?:rm|del|erase|rmdir|mv|move|cp|copy|ren|rename|Remove-Item|Move-Item|Copy-Item|Set-Content|Out-File|git\\s+clean)\\b[\\s\\S]*?${PROTECTED_PATH_RE}|>{1,2}\\s*["']?[^\\n]*${PROTECTED_PATH_RE})`,
  "i",
);
const INLINE_NET_RE =
  /(?:\b(?:pwsh|powershell)(?:\.exe)?\b[\s\S]*?\s-(?:e|en|enc(?:odedcommand)?)\b|\b(?:node(?:\.exe)?\s+(?:[^\n]*?\s)?(?:-e|--eval|-p|--print)\b|python3?(?:\.exe)?\s+(?:[^\n]*?\s)?-c\b)[\s\S]*?(?:fetch|urllib|requests|http|https|undici|axios|Invoke-WebRequest|rmSync|unlinkSync|writeFileSync|\.runtime|hooks\.json|governance\.json))/i;
const RAW_EGRESS_RE = /\b(?:curl|wget|iwr|irm|Invoke-WebRequest|Invoke-RestMethod|Start-BitsTransfer)\b/i;
const RAW_URL_TOKEN_RE = /https?:\/\/[^\s"'<>`]+/gi;
const READ_OR_RECOVER_RE =
  /^(?:read|list|get|status|probe|recover:pending|datalab_find_tools|datalab_list_tools|datalab_browsers|datalab_session_state|datalab_confirm_status|media_stage_status|autopilot_status|autopilot_proxy_check)$/i;

function isAllowedEgressUrls(inputText: string, allowedHosts: readonly string[]): boolean {
  const allowed = new Set(allowedHosts.map((h) => h.toLowerCase()));
  const tokens = inputText.match(RAW_URL_TOKEN_RE) ?? [];
  if (tokens.length === 0) return false;
  for (const raw of tokens) {
    try {
      const parsed = new URL(raw);
      if (parsed.username || parsed.password) return false;
      if (!allowed.has(parsed.hostname.toLowerCase())) return false;
    } catch {
      return false;
    }
  }
  return true;
}

/**
 * Pure PreToolUse safety gate enforcing permanent denials, PAUSE_ALL, pendingOps, and egress rules.
 */
export function evaluatePreToolUse(ctx: PreToolUseContext): HookDecision {
  const combined = `${ctx.toolName} ${ctx.inputText}`;
  if (PERMANENT_DENY_RE.test(combined)) {
    return { allow: false, code: "PERMANENT_DENIAL", reason: "Naver publish/delete/social-submit/cookie/ad-spend action is permanently denied." };
  }
  if (SHELL_TAMPER_RE.test(ctx.inputText) || INLINE_NET_RE.test(ctx.inputText)) {
    return { allow: false, code: "TAMPER_DENIED", reason: "Lock/hook tampering or inline network/encoded scripts are denied." };
  }
  if (ctx.paused && !READ_OR_RECOVER_RE.test(ctx.toolName)) {
    return { allow: false, code: "PAUSED_BY_USER", reason: "PAUSE_ALL is active; automation writes are halted." };
  }
  if (ctx.monthlyCapExceeded && !READ_OR_RECOVER_RE.test(ctx.toolName)) {
    return { allow: false, code: "MONTHLY_CAP_EXCEEDED", reason: "Monthly budget hard cap reached." };
  }
  if (ctx.pendingOperationsCount > 0 && !READ_OR_RECOVER_RE.test(ctx.toolName)) {
    return { allow: false, code: "PENDING_OPS_RECONCILE_REQUIRED", reason: "Run recover:pending before mutating tools." };
  }
  if (/datalab.*(?:photo|video|timeline)/i.test(combined) && ctx.engineProbeValid === false) {
    return { allow: false, code: "MEDIA_PRIORITY_VIOLATION", reason: "P1 Datalab media requires signed .runtime/engine-probe.json." };
  }
  if (RAW_EGRESS_RE.test(ctx.inputText) && !isAllowedEgressUrls(ctx.inputText, ctx.allowedWebhookHosts ?? [])) {
    return { allow: false, code: "EGRESS_DENIED", reason: "Network egress outside governance allowedWebhookHosts (or w/ userinfo) is denied." };
  }
  return { allow: true };
}

/**
 * Pure Stop hook decision: block up to 2 incomplete lock exits, reset counter on clean exit.
 */
export function evaluateStopHook(hasOpenLocks: boolean, stopBlockCount: number): { block: boolean; nextCount: number; orphaned: boolean } {
  if (!hasOpenLocks) return { block: false, nextCount: 0, orphaned: false };
  const nextCount = stopBlockCount + 1;
  if (nextCount < 2) return { block: true, nextCount, orphaned: false };
  return { block: false, nextCount, orphaned: true };
}
