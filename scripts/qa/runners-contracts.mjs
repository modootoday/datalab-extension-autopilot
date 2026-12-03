import assert from "node:assert/strict";
import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isRegularFile, readJson, readText } from "../lib/fs-utils.mjs";

export const CONTRACT_CI_RUNNERS = {
  "ci-schemas-and-contracts"(rootDir) {
    const schemaDir = join(rootDir, "skills/blog-autopilot-builder/references/schemas");
    const files = readdirSync(schemaDir).filter((f) => f.endsWith(".schema.json")).sort();
    assert.equal(files.length, 10);
    const ids = new Set();
    for (const f of files) {
      const s = readJson(join(schemaDir, f));
      assert.ok(String(s.$schema).includes("2020-12"), `${f} not Draft 2020-12`);
      assert.ok(s.$id && !ids.has(s.$id), `Duplicate/missing $id in ${f}`);
      ids.add(s.$id);
      if (f !== "locks.schema.json") assert.equal(s.additionalProperties, false, `${f} missing additionalProperties:false`);
    }
    const patchS = readJson(join(schemaDir, "pending-board-patch.schema.json"));
    const bannedCols = patchS.properties.patches.items.properties.aiColumns.propertyNames.not.enum;
    assert.ok(bannedCols.includes("verdict") && bannedCols.includes("reviewState"));

    const dlDoc = readText(join(rootDir, "skills/blog-autopilot-builder/references/contracts/datalab-19-groups.md"));
    for (const token of ["datalab_call({ tool, args, browser? })", "media_stage_begin", "gallery"]) {
      assert.ok(dlDoc.includes(token), `datalab-19-groups.md missing "${token}"`);
    }
    const p0Doc = readText(join(rootDir, "skills/blog-autopilot-builder/references/phases/phase-0-probe.md"));
    assert.ok(p0Doc.includes("15~30분+") || p0Doc.includes("publishSafetyState"));
    return { status: "VERIFIED", pass: true, command: "schema-contracts audit", observedOutput: { schemas: files.length, uniqueIds: ids.size, dlDocSynced: true } };
  },

  "ci-site-static-csp"(rootDir, runDir) {
    const siteOut = join(runDir, "_site");
    mkdirSync(join(siteOut, "assets"), { recursive: true });
    cpSync(join(rootDir, "site"), siteOut, { recursive: true });
    copyFileSync(join(rootDir, "llms.txt"), join(siteOut, "llms.txt"));
    copyFileSync(join(rootDir, "docs/social/og-github-social-preview.png"), join(siteOut, "og.png"));
    for (const f of readdirSync(join(rootDir, "assets"))) {
      if (f === "logo.svg" || /^readme-.*-(?:light|dark)\.svg$/.test(f)) {
        copyFileSync(join(rootDir, "assets", f), join(siteOut, "assets", f));
      }
    }
    writeFileSync(join(siteOut, ".nojekyll"), "", "utf8");
    const html = readText(join(siteOut, "index.html"));
    assert.ok(/<meta\s+http-equiv="Content-Security-Policy"[^>]*default-src\s+'self'/i.test(html), "Missing Strict CSP");
    assert.equal(/\bstyle\s*=/i.test(html), false, "Inline style= forbidden under Strict CSP");
    assert.equal(/\son[a-z]+\s*=/i.test(html), false, "Inline on* handler forbidden under Strict CSP");

    const countAll = (d) => readdirSync(d, { withFileTypes: true }).reduce(
      (n, ent) => n + (ent.isDirectory() ? countAll(join(d, ent.name)) : 1),
      0,
    );
    const totalAssets = countAll(siteOut);
    assert.ok(totalAssets >= 40, `Expected >=40 assembled _site files, got ${totalAssets}`);
    return { status: "VERIFIED", pass: true, command: "assemble _site + Strict CSP + asset audit", observedOutput: { totalAssets, strictCsp: true, inlineViolations: 0 } };
  },

  "ci-evals-contract"(rootDir) {
    const evalsDir = join(rootDir, "evals");
    const slugs = readdirSync(evalsDir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
    assert.ok(slugs.length >= 10, `Expected >=10 evals, found ${slugs.length}`);
    for (const slug of slugs) {
      const pFile = join(evalsDir, slug, "prompt.md");
      assert.equal(isRegularFile(pFile) && readText(pFile).trim().length >= 20, true, `Bad prompt.md in ${slug}`);
      const gradersDir = join(evalsDir, slug, "graders");
      const gFiles = existsSync(gradersDir) ? readdirSync(gradersDir).filter((f) => f.endsWith(".md")) : [];
      assert.ok(gFiles.length >= 1, `Missing grader .md in ${slug}`);
      for (const gf of gFiles) {
        assert.ok(/\bPASS\b/.test(readText(join(gradersDir, gf))), `Missing PASS criterion in ${slug}/${gf}`);
      }
    }
    return { status: "VERIFIED", pass: true, command: "evals 10/10 prompt+grader contract check", observedOutput: { evalsVerified: slugs.length } };
  },
};
