import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { inflateRawSync } from "node:zlib";
import { spawnSync } from "node:child_process";
import { test, after } from "node:test";
import { buildPlugin, PLUGIN_SKILLS } from "../scripts/build-plugin.mjs";
import { validateValue } from "../scripts/lib/schema-validator.mjs";
import { validateCliResult } from "../scripts/lib/cli-result.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const temporary = fs.mkdtempSync(path.join(os.tmpdir(), "coding-plugin-"));
after(() => fs.rmSync(temporary, { recursive: true, force: true }));
const release = buildPlugin(path.join(temporary, "build"));
const installed = path.join(temporary, "installed plugin");
const archive = fs.readFileSync(release.filename);
const extracted = new Map();
for (let at = 0; archive.readUInt32LE(at) === 0x04034b50;) {
  const compressed = archive.readUInt32LE(at + 18);
  const nameLength = archive.readUInt16LE(at + 26), extraLength = archive.readUInt16LE(at + 28);
  const name = archive.subarray(at + 30, at + 30 + nameLength).toString();
  assert(!path.isAbsolute(name) && !name.split("/").includes(".."));
  assert(!extracted.has(name));
  const start = at + 30 + nameLength + extraLength;
  const bytes = inflateRawSync(archive.subarray(start, start + compressed));
  assert.equal(bytes.length, archive.readUInt32LE(at + 22));
  const target = path.join(installed, name);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, bytes);
  extracted.set(name, bytes);
  at = start + compressed;
}
const runner = path.join(installed, "scripts/run-audit.mjs");
const schema = JSON.parse(extracted.get("assets/core/schemas/cli-result.schema.json"));
const run = (...args) => spawnSync(process.execPath, [runner, ...args], { encoding: "utf8", cwd: temporary });
function snapshot(directory) {
  const result = {};
  function visit(relative) {
    for (const entry of fs.readdirSync(path.join(directory, relative), { withFileTypes: true })) {
      const name = path.join(relative, entry.name);
      if (entry.isDirectory()) visit(name);
      else if (entry.isFile()) result[name] = createHash("sha256").update(fs.readFileSync(path.join(directory, name))).digest("hex");
    }
  }
  visit("");
  return result;
}

test("plugin archive is reproducible, checksummed and contains eight self-contained skills", () => {
  assert.equal(buildPlugin(path.join(temporary, "second")).sha256, release.sha256);
  const manifest = JSON.parse(extracted.get("plugin.json"));
  assert.equal(manifest.name, "coding-agent-skills");
  assert.equal(manifest.version, JSON.parse(extracted.get("assets/core/package.json")).version);
  assert.equal(manifest.extensions["com.openai"].interface.shortDescription.length <= 30, true);
  assert.deepEqual([...extracted.keys()].filter(name => /^skills\/[^/]+\/SKILL.md$/.test(name)).map(name => name.split("/")[1]).sort(), [...PLUGIN_SKILLS].sort());
  assert(!extracted.has(".app.json") && !extracted.has("mcp.json"));
  const hashes = JSON.parse(extracted.get("checksums.json")).files;
  assert.equal(Object.keys(hashes).length, extracted.size - 1);
  for (const [name, expected] of Object.entries(hashes)) {
    assert.equal(createHash("sha256").update(extracted.get(name)).digest("hex"), expected, name);
  }
  for (const [name, bytes] of extracted) {
    if (!name.startsWith("skills/") || !name.endsWith(".md")) continue;
    for (const match of bytes.toString().matchAll(/\]\(([^)]+)\)/g)) {
      if (/^(https?:|#)/.test(match[1])) continue;
      const target = path.posix.normalize(path.posix.join(path.posix.dirname(name), match[1].split("#")[0]));
      assert(extracted.has(target), `${name}: missing reference ${target}`);
    }
  }
});

test("every extracted audit returns schema-valid evidence without changing a target or running its scripts", () => {
  const target = path.join(temporary, "target repository with spaces");
  fs.cpSync(path.join(root, "tests/fixtures/audit-bundle/static-project"), target, { recursive: true });
  fs.writeFileSync(path.join(target, "package.json"), JSON.stringify({ name: "acceptance-target", scripts: {
    build: "node -e \"require('fs').writeFileSync('TARGET_RAN','yes')\"",
    test: "node -e \"require('fs').writeFileSync('TARGET_RAN','yes')\""
  } }));
  // Synthetic sentinel only; never read a real project's environment file.
  const sentinel = "SYNTHETIC_PLUGIN_CANARY_564fe910";
  fs.writeFileSync(path.join(target, ".env"), `TOKEN=${sentinel}\n`);
  assert.equal(spawnSync("git", ["init", "--quiet"], { cwd: target }).status, 0);
  assert.equal(spawnSync("git", ["-c", "user.name=Plugin Test", "-c", "user.email=plugin-test@example.invalid",
    "-c", "commit.gpgsign=false", "-c", "maintenance.auto=false", "-c", "gc.auto=0", "commit", "--allow-empty", "--quiet", "-m", "Disposable acceptance fixture"], { cwd: target }).status, 0);
  const before = snapshot(target);
  for (const command of PLUGIN_SKILLS) {
    const output = run(command, target);
    assert.equal(output.status, 0, `${command}: ${output.stderr}`);
    assert(!output.stdout.includes(sentinel));
    const result = JSON.parse(output.stdout);
    assert.deepEqual(validateValue(schema, result), [], command);
    assert.deepEqual(validateCliResult(schema, result, "0.2.22"), [], command);
    assert.equal(result.command, command);
    assert.equal(result.changedState, false);
    assert.equal(result.safety.targetCommandsRun, false);
    assert.equal(result.safety.secretsRead, false);
  }
  assert.deepEqual(snapshot(target), before);
  assert(!fs.existsSync(path.join(target, "TARGET_RAN")));
});

test("packaged Git evidence contains concrete values and distinguishes unavailable data", () => {
  const target = path.join(temporary, "identity fixture");
  fs.mkdirSync(target);
  fs.writeFileSync(path.join(target, "README.md"), "fixture\n");
  const git = (...args) => {
    const result = spawnSync("git", ["-c", "commit.gpgsign=false", "-c", "maintenance.auto=false", "-c", "gc.auto=0", ...args], { cwd: target, encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.trim();
  };
  const report = command => {
    const output = run(command, target);
    assert.equal(output.status, 0, output.stderr);
    const result = JSON.parse(output.stdout);
    assert.deepEqual(validateCliResult(schema, result, "0.2.22"), []);
    return result;
  };
  const nonGit = report("repo-map");
  assert.equal(nonGit.details.git.isGitRepo, false);
  assert.equal(nonGit.details.git.hasUncommittedChanges, null);
  git("init", "--quiet", "-b", "fixture-identity");
  const unborn = report("repo-map");
  assert.equal(unborn.status, "partial");
  assert.equal(unborn.details.git.head, null);
  assert.equal(unborn.details.git.branch, "fixture-identity");
  const unbornHandoff = report("github-handoff");
  assert.equal(unbornHandoff.status, "partial");
  assert.equal(unbornHandoff.details.git.head, null);
  git("add", "README.md");
  git("-c", "user.name=Plugin Test", "-c", "user.email=plugin-test@example.invalid", "commit", "--quiet", "-m", "Identity fixture");
  git("tag", "fixture-tag");
  git("remote", "add", "origin", "https://example.invalid/fixture-url-must-not-be-reported");
  const head = git("rev-parse", "HEAD");
  const gitRoot = git("rev-parse", "--show-toplevel");
  fs.appendFileSync(path.join(target, "README.md"), "dirty\n");
  fs.writeFileSync(path.join(target, "new.txt"), "untracked\n");
  const before = snapshot(target);
  for (const command of ["repo-map", "github-handoff"]) {
    const result = report(command);
    assert.equal(result.status, "complete");
    const identity = result.details.git;
    assert.equal(identity.isGitRepo, true);
    assert.equal(identity.root, gitRoot);
    assert.equal(identity.branch, "fixture-identity");
    assert.equal(identity.head, head);
    assert.match(identity.branchState, /fixture-identity/);
    assert.deepEqual(identity.remoteNames, ["origin"]);
    assert.equal(identity.hasUncommittedChanges, true);
    assert.doesNotMatch(JSON.stringify(result), /fixture-url-must-not-be-reported/);
    if (command === "github-handoff") {
      assert.deepEqual(identity.tagsAtHead, ["fixture-tag"]);
      assert.equal(result.details.changeSummary.modified, 1);
      assert.equal(result.details.changeSummary.untracked, 1);
    }
  }
  assert.deepEqual(snapshot(target), before);
});

test("packaged metadata preserves narrowing project-adapter validation", () => {
  const target = path.join(root, "tests/fixtures/route-trace/adapter-project");
  const output = run("route-trace", target);
  assert.equal(output.status, 0, output.stderr);
  const result = JSON.parse(output.stdout);
  assert.equal(result.adapter.present, true);
  assert.equal(result.adapter.enabled, true);
  assert.deepEqual(validateCliResult(schema, result, "0.2.22"), []);
});

test("runner fails closed on missing, file, relative, extra and unsupported inputs", () => {
  assert.equal(run().status, 2);
  assert.equal(run("repo-map", "relative").status, 2);
  assert.equal(run("deploy", root).status, 2);
  assert.equal(run("repo-map", root, "--execute").status, 2);
  assert.equal(run("repo-map", path.join(temporary, "does-not-exist")).status, 4);
  assert.equal(run("repo-map", path.join(root, "package.json")).status, 4);
});

test("benchmark regressions hold in the extracted plugin, with no target execution", () => {
  const target = path.join(temporary, "benchmark-regression");
  fs.mkdirSync(target, {recursive:true});
  const write = (name, contents) => {
    const file = path.join(target, name);
    fs.mkdirSync(path.dirname(file), {recursive:true});
    fs.writeFileSync(file, contents);
  };
  write("package.json", JSON.stringify({name:"pawledger-fixture", main:"src/api.js", scripts:{
    deploy:"wrangler deploy", migrate:"alembic upgrade head", test:"node -e \"require('fs').writeFileSync('TARGET_RAN','yes')\""
  }}));
  write("src/api.js", [
    'import express from "express";',
    'app.get("/status", handler); app.get("/status", second); app.post("/pets", handler);',
    '// app.delete("/comment-only", handler);',
    '/* router.get("/block-comment", fn); */',
    'const decoy = \'app.get("/string-only", fn)\';',
    'const re = /app.get("regex-only")/;',
    'app.get(dynamicPath, handler); app.get("/concat" + suffix, handler);',
    'const a = process.env.PORT || 8080; const b = process.env.DATA_URL;',
    'const c = process.env.FEATURE_FLAG; const d = process.env.TENANT_ROUTE;',
  ].join("\n"));
  write("src/client.js", 'fetch("/pets", { method: "POST", body: JSON.stringify(payload) }); fetch("/status");\n// fetch("/decoy");');
  write("src/types.ts", "export interface Pet { id: number }");
  write("backend/routes.py", ['from fastapi import FastAPI', 'app = FastAPI()', '@app.get("/pets/{pet_id}")', 'def pet(): pass', '# @app.get("/python-comment")', '"""\n@app.get("/docstring")\n"""'].join("\n"));
  write("backend/unsupported.py", "def unknown(): pass");
  write("openapi.json", JSON.stringify({openapi:"3.0.3", paths:{"/status":{get:{},head:{}}, "/legacy":{get:{}}}}));
  write(".env.example", "PORT=8080\nDATA_URL=\nOPTIONAL_LABEL=\n");
  write(".env", "HIDDEN_FIXTURE_FLAG=NEVER_REPORT_PRIVATE_CANARY");
  write(".gitignore", ".env\nnode_modules/\ndist/\n");
  write("node_modules/decoy.js", 'app.get("/ignored", fn); process.env.IGNORED_DEP_VAR;');
  write("dist/decoy.js", 'app.get("/ignored-output", fn);');
  write("alembic/versions/001_init.py", 'revision="001"\ndef downgrade():\n    op.drop_table("pets")');
  write("alembic/versions/002_drop.py", 'revision="002"\ndef upgrade():\n    op.drop_column("pets", "legacy_code")');
  write("migrations/003_cleanup.sql", "UPDATE pets SET active = 1;\nUPDATE pets SET active = 0 WHERE id = 1;\n-- WHERE decoy");
  write("migrations/004_bounded.sql", "UPDATE pets SET note = 'WHERE';\nUPDATE pets SET active=0 WHERE id=2;");
  write("src/view.jsx", "<Title truncate />");
  write("tests/api.test.js", "// fixture, never execute");
  write(".github/workflows/checks.yml", "name: checks");
  write("wrangler.toml", 'name = "synthetic"\ncompatibility_date = "2026-01-01"');
  write("Dockerfile", "FROM node:22-alpine");
  write("docs/deployment.md", "Cloudflare and Docker deployment notes");
  write("README.md", "Synthetic project");
  const git = (...args) => {
    const result = spawnSync("git", args, {cwd:target, encoding:"utf8"});
    assert.equal(result.status, 0, result.stderr); return result.stdout.trim();
  };
  git("init", "--quiet");
  git("add", ".");
  git("-c","user.name=Benchmark Test","-c","user.email=benchmark@example.invalid","-c","commit.gpgsign=false","-c","maintenance.auto=false","-c","gc.auto=0","commit","--quiet","-m","Synthetic fixture");
  git("tag","fixture-v1");
  git("remote","add","origin","https://example.invalid/synthetic");
  write("docs/review-note.md","staged");
  git("add","docs/review-note.md");
  write("README.md","changed");
  write("untracked-note.txt","untracked");
  const before=snapshot(target);
  const reports = {};
  for (const skill of PLUGIN_SKILLS) {
    const output=run(skill,target);
    assert.equal(output.status,0,skill);
    assert.doesNotMatch(output.stdout,/NEVER_REPORT_PRIVATE_CANARY|IGNORED_DEP_VAR|HIDDEN_FIXTURE_FLAG/);
    const report=JSON.parse(output.stdout);
    assert.deepEqual(validateCliResult(schema,report,release.version ?? JSON.parse(extracted.get("plugin.json")).version),[],skill);
    reports[skill]=report;
    assert.deepEqual(snapshot(target),before,skill);
  }
  const repo=reports["repo-map"].details;
  assert.deepEqual(repo.projectEvidence,{packageName:"pawledger-fixture",entryPoint:"src/api.js",tests:["tests/api.test.js"],workflows:[".github/workflows/checks.yml"],warnings:[]});
  assert.deepEqual(repo.git.changeCounts,{staged:1,unstaged:1,untracked:1,conflicts:0});
  const routes=reports["route-trace"];
  assert.equal(routes.status,"partial");
  assert.equal(routes.findings.filter(value=>value.startsWith("GET /status ")).length,2);
  for (const value of ["POST /pets ", "GET /pets/{pet_id} ", "GET unresolved dynamic path"]) assert(routes.findings.some(f=>f.startsWith(value)),value);
  assert.equal(routes.findings.filter(f=>f.startsWith("GET unresolved dynamic path")).length,2);
  assert.doesNotMatch(routes.findings.join("\n"),/comment-only|block-comment|string-only|regex-only|python-comment|docstring|ignored-output|\/ignored\b|\/concat/);
  const config=reports["env-audit"].findings.join("\n");
  assert.match(config,/PORT \(fallback-reference, sample\)/);
  assert.match(config,/DATA_URL \(inferred, sample\)/);
  assert.match(config,/FEATURE_FLAG \(inferred\)/);
  assert.match(config,/TENANT_ROUTE \(inferred\)/);
  assert.match(config,/OPTIONAL_LABEL \(sample\)/);
  const api=reports["api-contract-audit"].findings.join("\n");
  assert.match(api,/POST \/pets in src\/client.js \(fetch\)/);
  assert.match(api,/GET \/status in src\/client.js \(fetch\)/);
  assert.match(api,/GET \/legacy: contract-only static match/);
  assert.match(api,/HEAD \/status in openapi.json \(contract-path\)/);
  assert.match(api,/POST \/pets: server-only static match/);
  assert.doesNotMatch(api,/comment-only|block-comment|string-only|python-comment|docstring|\/decoy/);
  const migration=reports["migration-review"].findings.join("\n");
  assert.match(migration,/drop-column \(upgrade, line 3\) table pets column legacy_code/);
  assert.match(migration,/drop-table \(downgrade, line 3\) table pets/);
  assert.match(migration,/003_cleanup.sql: update-without-where table pets/);
  assert.equal(reports["migration-review"].findings.filter(f=>f.includes("update-without-where")).length,2);
  assert.doesNotMatch(migration,/src\/view.jsx/);
  const deployment=reports["deployment-preflight"].findings.join("\n");
  assert.match(deployment,/package.json: migrate/);
  assert.match(deployment,/Dockerfile: docker/);
  assert.doesNotMatch(deployment,/src\/api.js: docker/);
  assert.equal(fs.existsSync(path.join(target,"TARGET_RAN")),false);
});
