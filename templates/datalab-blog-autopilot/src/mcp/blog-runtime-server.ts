import { createInterface } from "node:readline";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { evaluatePreToolUse } from "../domain/governance-guard.js";
import { readPauseFlag, readPendingOpsCount, resolveWorkspaceRoot } from "../platform/workspace-locator.js";

interface JsonRpcRequest {
  jsonrpc: "2.0";
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
}

function readServerVersion(): string {
  try {
    const pkgPath = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "package.json");
    const parsed = JSON.parse(readFileSync(pkgPath, "utf8").replace(/^\uFEFF/, "")) as { version?: unknown };
    if (typeof parsed.version === "string" && parsed.version.trim()) return parsed.version.trim();
  } catch {}
  return "0.2.1";
}

const CORE_TOOLS = [
  { name: "autopilot_status", description: "Read current $W workspace path, PAUSE_ALL state, and pending ops count.", inputSchema: { type: "object", properties: {} } },
  { name: "autopilot_proxy_check", description: "Evaluate a candidate tool call against PreToolUse governance rules (Tier-B proxy gate).", inputSchema: { type: "object", required: ["toolName", "inputText"], properties: { toolName: { type: "string" }, inputText: { type: "string" } } } },
];

/**
 * Handle one JSON-RPC MCP message cleanly without side effects outside $W.
 */
export function handleMcpRequest(req: JsonRpcRequest, workspaceRoot: string | null): Record<string, unknown> | null {
  if (!req || typeof req !== "object" || req.id === undefined) return null;
  const reply = (result: unknown) => ({ jsonrpc: "2.0", id: req.id, result });

  switch (req.method) {
    case "initialize":
      return reply({
        protocolVersion: "2024-11-05",
        capabilities: { tools: {}, prompts: {}, resources: {} },
        serverInfo: { name: "datalab-blog-autopilot-runtime", version: readServerVersion() },
      });
    case "ping":
      return reply({});
    case "tools/list":
      return reply({ tools: CORE_TOOLS });
    case "prompts/list":
      return reply({ prompts: [] });
    case "resources/list":
      return reply({
        resources: workspaceRoot
          ? [{ uri: pathToFileURL(join(workspaceRoot, "plugins", "datalab-blog-autopilot", "rules", "AGENTS.md")).href, name: "AGENTS.md", mimeType: "text/markdown" }]
          : [],
      });
    case "resources/read": {
      const reqUri = typeof req.params?.uri === "string" ? req.params.uri : "";
      if (!reqUri) return { jsonrpc: "2.0", id: req.id, error: { code: -32602, message: "Missing resource uri" } };
      const agentsPath = workspaceRoot ? join(workspaceRoot, "plugins", "datalab-blog-autopilot", "rules", "AGENTS.md") : "";
      const agentsUri = agentsPath ? pathToFileURL(agentsPath).href : "";
      if (!agentsUri || reqUri !== agentsUri || !existsSync(agentsPath)) {
        return { jsonrpc: "2.0", id: req.id, error: { code: -32002, message: `Resource not found: ${reqUri}` } };
      }
      return reply({ contents: [{ uri: agentsUri, mimeType: "text/markdown", text: readFileSync(agentsPath, "utf8") }] });
    }
    case "tools/call": {
      const name = String(req.params?.name ?? "");
      const args = (req.params?.arguments ?? {}) as Record<string, unknown>;
      if (name === "autopilot_status") {
        const pause = workspaceRoot ? readPauseFlag(workspaceRoot) : null;
        const pendingOperationsCount = workspaceRoot ? readPendingOpsCount(workspaceRoot) : 0;
        return reply({ content: [{ type: "text", text: JSON.stringify({ workspaceRoot, pause, pendingOperationsCount }) }] });
      }
      if (name === "autopilot_proxy_check") {
        const paused = workspaceRoot ? readPauseFlag(workspaceRoot).paused : true;
        const pendingOperationsCount = workspaceRoot ? readPendingOpsCount(workspaceRoot) : 1;
        const govPath = workspaceRoot ? join(workspaceRoot, "plugins", "datalab-blog-autopilot", "governance.json") : "";
        let allowedHosts: string[] = [];
        if (govPath && existsSync(govPath)) {
          try {
            const gov = JSON.parse(readFileSync(govPath, "utf8").replace(/^\uFEFF/, "")) as { egressPolicy?: { allowedWebhookHosts?: unknown } };
            if (Array.isArray(gov?.egressPolicy?.allowedWebhookHosts)) {
              allowedHosts = gov.egressPolicy.allowedWebhookHosts.filter((h): h is string => typeof h === "string");
            }
          } catch {
            return reply({ content: [{ type: "text", text: JSON.stringify({ allow: false, code: "CORRUPT_GOVERNANCE", reason: "Failed to parse governance.json." }) }] });
          }
        }
        const decision = evaluatePreToolUse({
          toolName: String(args.toolName ?? ""),
          inputText: String(args.inputText ?? ""),
          paused,
          pendingOperationsCount,
          allowedWebhookHosts: allowedHosts,
        });
        return reply({ content: [{ type: "text", text: JSON.stringify(decision) }] });
      }
      return { jsonrpc: "2.0", id: req.id, error: { code: -32601, message: `Unknown tool: ${name}` } };
    }
    default:
      return { jsonrpc: "2.0", id: req.id, error: { code: -32601, message: `Method not found: ${req.method}` } };
  }
}

export function startStdioMcpServer(): void {
  const ws = resolveWorkspaceRoot(process.cwd(), homedir(), dirname(fileURLToPath(import.meta.url)));
  const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", (line: string) => {
    if (!line.trim()) return;
    try {
      const req = JSON.parse(line) as JsonRpcRequest;
      const res = handleMcpRequest(req, ws);
      if (res) process.stdout.write(`${JSON.stringify(res)}\n`);
    } catch {
      process.stdout.write(`${JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } })}\n`);
    }
  });
}

function isDirectEntry(): boolean {
  if (!process.argv[1]) return false;
  try {
    const selfPath = realpathSync(fileURLToPath(import.meta.url));
    const entryPath = realpathSync(resolve(process.argv[1]));
    return process.platform === "win32" ? selfPath.toLowerCase() === entryPath.toLowerCase() : selfPath === entryPath;
  } catch {
    return false;
  }
}

if (isDirectEntry()) {
  startStdioMcpServer();
}
