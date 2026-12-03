#!/usr/bin/env node
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { isDirectRun, readJson, readText, repoRootFrom } from "./lib/fs-utils.mjs";

const SHA_PIN_RE = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)*@[0-9a-f]{40}$/;

function validateRuleset(rootDir, policy, errors) {
  const rsPath = join(rootDir, policy.rulesetBlueprint ?? "");
  if (!policy.rulesetBlueprint || !existsSync(rsPath)) {
    errors.push(`Missing ruleset blueprint "${policy.rulesetBlueprint ?? ""}".`);
    return;
  }
  const rs = readJson(rsPath);
  if (rs.target !== "branch" || rs.enforcement !== "active") {
    errors.push("Ruleset blueprint must set target=\"branch\" and enforcement=\"active\".");
  }
  if (!rs.conditions?.ref_name?.include?.includes("~DEFAULT_BRANCH")) {
    errors.push("Ruleset blueprint must target ~DEFAULT_BRANCH.");
  }
  const rules = rs.rules ?? [];
  for (const type of ["deletion", "non_fast_forward", "required_status_checks"]) {
    if (!rules.some((r) => r.type === type)) errors.push(`Ruleset missing rule type "${type}".`);
  }
  const checkRule = rules.find((r) => r.type === "required_status_checks");
  if (!checkRule?.parameters?.strict_required_status_checks_policy) {
    errors.push("Ruleset required_status_checks must enable strict_required_status_checks_policy.");
  }
  const contexts = (checkRule?.parameters?.required_status_checks ?? []).map((c) => c.context);
  if (!contexts.includes(policy.requiredStatusCheckName)) {
    errors.push(`Ruleset must require status check "${policy.requiredStatusCheckName}".`);
  }
  if (policy.prPolicy?.requirePullRequestRule) {
    const prRule = rules.find((r) => r.type === "pull_request");
    if (!prRule) {
      errors.push("Ruleset missing required pull_request rule to block direct pushes.");
    } else {
      if (!prRule.parameters?.dismiss_stale_reviews_on_push) {
        errors.push("Ruleset pull_request rule must set dismiss_stale_reviews_on_push=true.");
      }
      if (!prRule.parameters?.required_review_thread_resolution) {
        errors.push("Ruleset pull_request rule must set required_review_thread_resolution=true.");
      }
      if (
        policy.prPolicy.requiredApprovingReviewCount !== undefined &&
        prRule.parameters?.required_approving_review_count !== policy.prPolicy.requiredApprovingReviewCount
      ) {
        errors.push(`Ruleset pull_request rule must set required_approving_review_count=${policy.prPolicy.requiredApprovingReviewCount}.`);
      }
    }
  }
}

function validateWorkflowFile(wfPath, relName, policy, errors) {
  const text = readText(wfPath);
  const jobsIdx = text.search(/^jobs:\s*$/m);
  const topSection = jobsIdx === -1 ? text : text.slice(0, jobsIdx);
  const sc = policy.supplyChainPolicy ?? {};
  for (const trig of sc.forbidTriggers ?? []) {
    if (new RegExp(`\\b${trig}\\b`).test(topSection)) {
      errors.push(`${relName}: forbidden trigger "${trig}" detected.`);
    }
  }
  if (sc.requireConcurrency && !/^concurrency:\s*$/m.test(topSection)) {
    errors.push(`${relName}: missing top-level concurrency group.`);
  }
  const permMatch = topSection.match(/^permissions:[^\n]*(?:\n[ \t]+[^\n]*)*/m);
  const permBlock = permMatch ? permMatch[0] : "";
  if (sc.requiredTopLevelRead && !permBlock.includes(sc.requiredTopLevelRead)) {
    errors.push(`${relName}: top-level permissions must grant "${sc.requiredTopLevelRead}".`);
  }
  for (const forbidden of sc.forbidTopLevelPermissions ?? []) {
    if (permBlock.includes(forbidden)) {
      errors.push(`${relName}: forbidden top-level permission "${forbidden}".`);
    }
  }
  const allowedPrefixes = [...(sc.allowedActionPrefixes ?? ["actions/"]), ...(sc.allowThirdPartyPrefix ?? [])];
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i += 1) {
    const usesMatch = lines[i].match(/^\s*-?\s*uses:\s*([^\s#]+)/);
    if (!usesMatch) continue;
    const ref = usesMatch[1];
    if (ref.startsWith("./")) continue;
    if (allowedPrefixes.length > 0 && !allowedPrefixes.some((p) => ref.startsWith(p))) {
      errors.push(`${relName}:${i + 1}: unapproved external action "${ref}" outside allowed prefixes.`);
    }
    if (sc.requireCommitShaPinning && !SHA_PIN_RE.test(ref)) {
      errors.push(`${relName}:${i + 1}: action "${ref}" must be pinned to a 40-hex commit SHA.`);
    }
    if (sc.requirePersistCredentialsFalse && ref.startsWith("actions/checkout@")) {
      const windowEnd = lines.slice(i + 1, Math.min(lines.length, i + 12)).join("\n");
      const nextStep = windowEnd.split(/^\s*-\s+/m)[0];
      if (!/persist-credentials:\s*false/.test(nextStep)) {
        errors.push(`${relName}:${i + 1}: actions/checkout must set persist-credentials: false.`);
      }
    }
  }
  return text;
}

function validatePolicyContracts(rootDir, policy, wfMap, errors) {
  const reuseName = policy.reusableWorkflow?.split("/").pop();
  const reuseText = wfMap.get(reuseName);
  if (!reuseText) {
    errors.push(`Missing reusable workflow "${policy.reusableWorkflow}".`);
  } else {
    if (!/^\s*workflow_call:\s*$/m.test(reuseText)) {
      errors.push(`${reuseName}: missing workflow_call trigger.`);
    }
    if (!reuseText.includes("npm run check")) errors.push(`${reuseName}: must run npm run check.`);
    if (policy.nodeVersion && !new RegExp(`node-version:\\s*["']?${policy.nodeVersion}["']?`).test(reuseText)) {
      errors.push(`${reuseName}: must configure node-version "${policy.nodeVersion}".`);
    }
    const rp = policy.receiptPolicy ?? {};
    if (rp.artifactPrefix && !reuseText.includes(rp.artifactPrefix)) {
      errors.push(`${reuseName}: must upload receipts prefixed with "${rp.artifactPrefix}".`);
    }
    if (rp.githubStepSummaryFlag && !reuseText.includes(rp.githubStepSummaryFlag)) {
      errors.push(`${reuseName}: must pass ${rp.githubStepSummaryFlag} to qa-converge.`);
    }
    if (!reuseText.includes(`retention-days: ${rp.retentionDays ?? 14}`)) {
      errors.push(`${reuseName}: receipt upload must set retention-days: ${rp.retentionDays ?? 14}.`);
    }
  }
  const ciName = policy.callerWorkflows?.ci?.split("/").pop();
  const ciText = wfMap.get(ciName);
  if (!ciText) {
    errors.push(`Missing caller workflow "${policy.callerWorkflows?.ci}".`);
  } else {
    if (!ciText.includes(`./${policy.reusableWorkflow}`)) {
      errors.push(`${ciName}: must call ./${policy.reusableWorkflow}.`);
    }
    const gate = policy.requiredStatusCheckName;
    const gateMatch = ciText.match(new RegExp(`^\\s{2}${gate}:[\\s\\S]*?(?=^\\s{2}[A-Za-z0-9_-]+:|(?![\\s\\S]))`, "m"));
    const gateBlock = gateMatch ? gateMatch[0] : "";
    if (!gateBlock || !/if:\s*always\(\)/.test(gateBlock) || !/needs:/.test(gateBlock)) {
      errors.push(`${ciName}: must declare aggregator job "${gate}" with needs: and if: always().`);
    }
    const nameMatch = gateBlock.match(/^\s{4}name:\s*["']?([^\n"']+)["']?/m);
    if (nameMatch && nameMatch[1].trim() !== gate) {
      errors.push(`${ciName}: aggregator job "${gate}" overrides name to "${nameMatch[1].trim()}" != "${gate}".`);
    }
    for (const os of policy.requiredMatrixOs ?? []) {
      if (!ciText.includes(os)) errors.push(`${ciName}: missing required OS "${os}" in matrix.`);
    }
  }
  const auditName = policy.callerWorkflows?.governanceAudit?.split("/").pop();
  const auditText = wfMap.get(auditName);
  if (!auditText || !auditText.includes(`./${policy.reusableWorkflow}`)) {
    errors.push(`${auditName ?? "governance-audit.yml"}: must call ./${policy.reusableWorkflow}.`);
  } else {
    if (!/^\s*schedule:\s*$/m.test(auditText)) errors.push(`${auditName}: missing schedule trigger.`);
    if (policy.dailyAuditCron && !auditText.includes(policy.dailyAuditCron)) {
      errors.push(`${auditName}: missing daily cron "${policy.dailyAuditCron}".`);
    }
    if (!/^\s{2}alert-on-failure:/m.test(auditText)) {
      errors.push(`${auditName}: missing alert-on-failure notification job.`);
    }
  }
  const prMergeName = policy.callerWorkflows?.prAutomerge?.split("/").pop();
  const prMergeText = wfMap.get(prMergeName);
  if (!prMergeText) {
    errors.push(`Missing PR auto-merge workflow "${policy.callerWorkflows?.prAutomerge}".`);
  } else {
    if (policy.prPolicy?.sameRepoOnly && !prMergeText.includes("github.event.pull_request.head.repo.full_name == github.repository")) {
      errors.push(`${prMergeName}: missing same-repo non-fork guard (head.repo.full_name == github.repository).`);
    }
    if (!prMergeText.includes("github.event.pull_request.head.repo.id == github.event.pull_request.base.repo.id")) {
      errors.push(`${prMergeName}: missing head/base repo id equality guard.`);
    }
    if (!prMergeText.includes("isCrossRepository")) {
      errors.push(`${prMergeName}: missing isCrossRepository verification.`);
    }
    if (prMergeText.includes("actions/checkout")) errors.push(`${prMergeName}: must not run actions/checkout.`);
    if (!prMergeText.includes("github.event.pull_request.draft")) errors.push(`${prMergeName}: missing draft check.`);
    const hold = policy.prPolicy?.holdLabel ?? "hold";
    if (!prMergeText.includes(`'${hold}'`) || !prMergeText.includes("--disable-auto")) {
      errors.push(`${prMergeName}: must disarm (--disable-auto) when '${hold}' label is present.`);
    }
    if (!prMergeText.includes("--auto --squash")) errors.push(`${prMergeName}: must arm gh pr merge --auto --squash.`);
  }
  const pkg = readJson(join(rootDir, "package.json"));
  if (!pkg.scripts?.["check:ci-policy"]) errors.push("package.json missing check:ci-policy script.");
  if (!pkg.scripts?.check?.includes("check:ci-policy")) {
    errors.push("package.json scripts.check must include npm run check:ci-policy.");
  }
}

/**
 * Validate GitHub Actions CI Policy SSOT, ruleset blueprint, supply-chain pinning, and callers.
 * @param {string} rootDir
 * @returns {{ ok: boolean, errors: string[], workflowCount: number }}
 */
export function checkCiPolicy(rootDir) {
  const errors = [];
  const policyPath = join(rootDir, "qa/ci-policy.json");
  if (!existsSync(policyPath)) return { ok: false, errors: ["Missing qa/ci-policy.json"], workflowCount: 0 };
  const policy = readJson(policyPath);
  if (policy.schemaVersion !== 1) errors.push(`Unsupported qa/ci-policy.json schemaVersion=${policy.schemaVersion}`);
  validateRuleset(rootDir, policy, errors);

  const wfDir = join(rootDir, ".github/workflows");
  const wfMap = new Map();
  if (!existsSync(wfDir)) {
    errors.push("Missing .github/workflows directory.");
  } else {
    for (const name of readdirSync(wfDir).filter((f) => f.endsWith(".yml") || f.endsWith(".yaml")).sort()) {
      const text = validateWorkflowFile(join(wfDir, name), `.github/workflows/${name}`, policy, errors);
      wfMap.set(name, text);
    }
  }
  validatePolicyContracts(rootDir, policy, wfMap, errors);
  return { ok: errors.length === 0, errors, workflowCount: wfMap.size };
}

if (isDirectRun(import.meta.url)) {
  const rootDir = repoRootFrom(import.meta.url, 1);
  const res = checkCiPolicy(rootDir);
  if (!res.ok) {
    console.error(`check-ci-policy: FAIL (${res.errors.length} error(s))`);
    for (const e of res.errors) console.error(`  - ${e}`);
    process.exit(1);
  }
  console.log(`check-ci-policy: OK (${res.workflowCount} workflows & ruleset verified)`);
}
