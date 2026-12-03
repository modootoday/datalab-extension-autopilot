#!/usr/bin/env node
import { existsSync, realpathSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(realpathSync(fileURLToPath(import.meta.url)));
const pluginRoot = dirname(here);
const distEntry = join(pluginRoot, "dist", "hooks", "policy-hooks.js");

if (!existsSync(distEntry)) {
  const deny = {
    hookSpecificOutput: {
      hookEventName: process.argv[2] || "PreToolUse",
      permissionDecision: "deny",
      permissionDecisionReason: "Compiled policy hook dist/hooks/policy-hooks.js is missing. Run npm run build first.",
    },
  };
  process.stdout.write(`${JSON.stringify(deny)}\n`);
  process.exit(2);
}

const mod = await import(pathToFileURL(realpathSync(distEntry)).href);
const exitCode = await mod.runPolicyHookCli(process.argv.slice(2));
process.exit(typeof exitCode === "number" ? exitCode : 0);
