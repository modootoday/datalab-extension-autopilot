#!/usr/bin/env node
import { existsSync, realpathSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const eventName = process.argv[2] || "PreToolUse";

function failClosed(reason) {
  const deny = {
    hookSpecificOutput: {
      hookEventName: eventName,
      permissionDecision: "deny",
      permissionDecisionReason: reason,
    },
  };
  process.stdout.write(`${JSON.stringify(deny)}\n`);
  process.exit(2);
}

const here = dirname(realpathSync(fileURLToPath(import.meta.url)));
const pluginRoot = dirname(here);
const distEntry = join(pluginRoot, "dist", "hooks", "policy-hooks.js");

if (!existsSync(distEntry)) {
  failClosed("Compiled policy hook dist/hooks/policy-hooks.js is missing. Run npm run build first.");
}

try {
  const mod = await import(pathToFileURL(realpathSync(distEntry)).href);
  if (typeof mod?.runPolicyHookCli !== "function") {
    failClosed("Compiled policy hook dist/hooks/policy-hooks.js is missing runPolicyHookCli export.");
  }
  const exitCode = await mod.runPolicyHookCli(process.argv.slice(2));
  if (typeof exitCode !== "number" || !Number.isInteger(exitCode)) {
    failClosed("Compiled policy hook returned an invalid exit status; failing closed.");
  }
  process.exit(exitCode);
} catch (err) {
  const msg = err instanceof Error ? err.message : String(err);
  failClosed(`Compiled policy hook execution failed closed: ${msg.slice(0, 160)}`);
}
