import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { repoRootFrom } from "../scripts/lib/fs-utils.mjs";

const SCHEMAS_DIR = join(repoRootFrom(import.meta.url, 1), "skills/blog-autopilot-builder/references/schemas");
const EXPECTED_SCHEMAS = [
  "browser-binding.schema.json",
  "cycle-receipt.schema.json",
  "draft-meta.schema.json",
  "fact-ledger.schema.json",
  "governance.schema.json",
  "headless-runner.schema.json",
  "locks.schema.json",
  "notify-secrets.schema.json",
  "pending-board-patch.schema.json",
  "profile.schema.json",
];

function collectObjectNodes(node, acc = []) {
  if (!node || typeof node !== "object" || Array.isArray(node)) return acc;
  if (node.type === "object" && node.properties) acc.push(node);
  for (const val of Object.values(node)) {
    if (Array.isArray(val)) val.forEach((item) => collectObjectNodes(item, acc));
    else collectObjectNodes(val, acc);
  }
  return acc;
}

describe("Draft 2020-12 JSON schemas completeness and structural contracts", () => {
  it("ships all 10 canonical schemas with unique $id and additionalProperties: false", () => {
    const files = readdirSync(SCHEMAS_DIR).filter((f) => f.endsWith(".schema.json")).sort();
    assert.deepEqual(files, EXPECTED_SCHEMAS);

    const ids = new Set();
    for (const file of files) {
      const schema = JSON.parse(readFileSync(join(SCHEMAS_DIR, file), "utf8"));
      assert.equal(schema.$schema, "https://json-schema.org/draft/2020-12/schema", file);
      assert.equal(typeof schema.$id, "string", file);
      assert.equal(ids.has(schema.$id), false, `duplicate $id in ${file}`);
      ids.add(schema.$id);

      for (const objNode of collectObjectNodes(schema)) {
        if (objNode.propertyNames) continue;
        assert.equal(objNode.additionalProperties, false, `${file} object node missing additionalProperties: false`);
      }
    }
  });

  it("enforces mandatory security, conditional, and column-ownership constraints in key schemas", () => {
    const load = (name) => JSON.parse(readFileSync(join(SCHEMAS_DIR, name), "utf8"));

    const gov = load("governance.schema.json");
    assert.equal(gov.properties.permanentDenials.allOf.length, 6);
    assert.equal(gov.properties.egressPolicy.properties.denyInlineNetworkScripts.const, true);

    const locks = load("locks.schema.json");
    assert.ok(locks.$defs.cycleRunnerLock);
    assert.ok(locks.$defs.sessionLock);
    assert.equal(locks.$defs.pendingOps.properties.reconcileStatus.enum.includes("aborted"), true);

    const headless = load("headless-runner.schema.json");
    assert.ok(headless.properties.browserRecovery.properties.userDataDir);
    assert.equal(headless.properties.browserRecovery.properties.sidePanelRequired.const, true);
    assert.equal(headless.properties.browserRecovery.allOf.length, 1);

    const receipt = load("cycle-receipt.schema.json");
    assert.equal(receipt.allOf.length, 2);

    const patch = load("pending-board-patch.schema.json");
    const forbiddenHuman = patch.properties.patches.items.properties.aiColumns.propertyNames.not.enum;
    for (const col of ["verdict", "scheduleSlot", "planOK", "draftOK", "mediaOK", "humanMemo", "reviewState", "priority", "humanDirective"]) {
      assert.equal(forbiddenHuman.includes(col), true, `missing human column guard ${col}`);
    }

    const draftMeta = load("draft-meta.schema.json");
    assert.equal(draftMeta.allOf.length, 1);

    const factLedger = load("fact-ledger.schema.json");
    assert.equal(factLedger.properties.claims.items.allOf.length, 1);
  });
});
