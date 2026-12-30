import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  ADAPTER_MANIFEST_FILENAME,
  readSafeJsonFile,
} from "./adapter-discovery.mjs";
import { PILOT_VERSION, redactSensitiveText } from "./pack-rules.mjs";
import {
  readProjectAdapterDeclaration,
  validateProjectAdapters,
} from "./project-adapter-installation.mjs";

const DEFAULT_CORE_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
);

const REFUSED_BEHAVIOR = [
  "no target project builds",
  "no target project tests",
  "no package installs",
  "no runtime checks",
  "no deployments",
  "no migrations",
  "no secret-file reads",
  "no project writes",
];

const GENERIC_IGNORED_PATHS = [
  ".git",
  ".env",
  ".env.*",
  ".next",
  ".nuxt",
  ".output",
  ".turbo",
  ".cache",
  "node_modules",
  "dist",
  "build",
  "coverage",
  "validation-output",
  "supabase/.temp",
  "secrets",
  "tokens",
  "credentials",
  "private",
];

const GENERIC_DOCUMENTATION_PRECEDENCE = [
  "README.md",
  "docs/README.md",
  "docs/kb/README.md",
  "AGENTS.md",
  "CLAUDE.md",
  "RUNBOOK.md",
  "CONTRIBUTING.md",
];

const GENERIC_SAFE_READ_PATHS = [
  "README.md",
  "docs",
  "app",
  "apps",
  "src",
  "lib",
  "pages",
  "components",
  "server",
  "api",
  "routes",
  "services",
  "packages",
  "schemas",
  "scripts",
  "tests",
  ".github/workflows",
  "package.json",
  "tsconfig.json",
  "vite.config.ts",
  "vite.config.js",
  "next.config.ts",
  "next.config.js",
];

const GENERIC_ROOT_MARKERS = [
  "README.md",
  "package.json",
  "pnpm-lock.yaml",
  "package-lock.json",
  "yarn.lock",
  "bun.lockb",
  "tsconfig.json",
  "vite.config.ts",
  "vite.config.js",
  "next.config.ts",
  "next.config.js",
  "pyproject.toml",
  "Cargo.toml",
  "go.mod",
];

const PACKAGE_MANAGER_MARKERS = [
  ["pnpm-lock.yaml", "pnpm"],
  ["package-lock.json", "npm"],
  ["yarn.lock", "yarn"],
  ["bun.lockb", "bun"],
  ["package.json", "npm-compatible"],
];

function inside(root, candidate) {
  const relative = path.relative(root, candidate);
  return relative === "" || (!relative.startsWith("..") && !path.isAbsolute(relative));
}

function unique(values) {
  return [...new Set(values.filter((value) => typeof value === "string" && value))];
}

function describeApprovedPath(projectRoot, relativePath) {
  if (
    typeof relativePath !== "string" ||
    !relativePath ||
    relativePath.startsWith("/") ||
    relativePath.split(/[\\/]+/).includes("..") ||
    /(^|\/)\.env(?:\.|$)/.test(relativePath)
  ) {
    return {
      path: String(relativePath),
      status: "unsafe",
      type: "unknown",
    };
  }

  const absolute = path.resolve(projectRoot, relativePath);
  if (!inside(projectRoot, absolute)) {
    return {
      path: relativePath,
      status: "unsafe",
      type: "unknown",
    };
  }

  let current = projectRoot;
  for (const segment of path.relative(projectRoot, absolute).split(path.sep).filter(Boolean)) {
    current = path.join(current, segment);
    if (!fs.existsSync(current)) {
      return {
        path: relativePath,
        status: "missing",
        type: "unknown",
      };
    }
    if (fs.lstatSync(current).isSymbolicLink()) {
      return {
        path: relativePath,
        status: "symlink",
        type: "unknown",
      };
    }
  }

  const stat = fs.lstatSync(absolute);
  return {
    path: relativePath,
    status: "present",
    type: stat.isDirectory() ? "directory" : stat.isFile() ? "file" : "other",
  };
}

function existingPathRecords(projectRoot, candidates) {
  return candidates
    .map((relativePath) => describeApprovedPath(projectRoot, relativePath))
    .filter((record) => record.status === "present");
}

function genericRootMarkers(projectRoot) {
  return GENERIC_ROOT_MARKERS
    .map((relativePath) => describeApprovedPath(projectRoot, relativePath))
    .filter((record) => record.status === "present")
    .map((record) => ({
      kind: record.type,
      path: record.path,
    }));
}

function genericPackageManagers(projectRoot) {
  return PACKAGE_MANAGER_MARKERS
    .filter(([relativePath]) => describeApprovedPath(projectRoot, relativePath).status === "present")
    .map(([, manager]) => manager);
}

// Generic metadata only, within approved conventional paths. No traversal of
// dependencies, secret-bearing paths, links, or arbitrary manifest targets.
function genericProjectEvidence(projectRoot) {
  const evidence = { packageName: null, entryPoint: null, tests: [], workflows: [], warnings: [] };
  const approvedSource = candidate => typeof candidate === "string" &&
    /^(?:[\w.-]+\/)*[\w.-]+\.(?:[cm]?[jt]s|[jt]sx)$/i.test(candidate) &&
    !candidate.split("/").some(part => /^(?:\.|node_modules$|dist$|build$|coverage$|out$|secrets?$|credentials?$|tokens?$|private$)/i.test(part)) &&
    GENERIC_SAFE_READ_PATHS.some(prefix => candidate.startsWith(prefix + "/")) &&
    describeApprovedPath(projectRoot, candidate).type === "file";
  if (describeApprovedPath(projectRoot, "package.json").type === "file") {
    try {
      const result = readSafeJsonFile(path.join(projectRoot, "package.json"));
      if (!result.value) evidence.warnings.push("package metadata not available; bounded safe JSON inspection");
      else {
        if (typeof result.value.name === "string" && /^(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]{0,213}$/i.test(result.value.name)) evidence.packageName = result.value.name;
        const candidate = typeof result.value.main === "string" ? result.value.main.replace(/^\.\//, "") : null;
        if (approvedSource(candidate)) evidence.entryPoint = candidate;
        else if (candidate) evidence.warnings.push("declared main entry not verified within generic approved source paths");
      }
    } catch { evidence.warnings.push("package metadata could not be read"); }
  }
  for (const [directory, key, pattern] of [
    ["tests", "tests", /(?:\.test|\.spec)\.(?:[cm]?[jt]s|[jt]sx)$|^test_[a-z0-9_]+\.py$/i],
    [".github/workflows", "workflows", /^[a-z0-9_.-]+\.ya?ml$/i],
  ]) {
    if (describeApprovedPath(projectRoot, directory).type !== "directory") continue;
    try {
      const entries = fs.readdirSync(path.join(projectRoot, directory), { withFileTypes: true }).sort((a,b) => a.name.localeCompare(b.name));
      const candidates = entries.filter(entry => entry.isFile() && !entry.isSymbolicLink() &&
        pattern.test(entry.name) && /^[a-z0-9_.-]+$/i.test(entry.name) &&
        !/(?:secret|credential|token|private)/i.test(entry.name));
      if (candidates.length > 100) evidence.warnings.push(`${directory} inventory capped at 100 files`);
      evidence[key] = candidates.slice(0, 100).map(entry => directory + "/" + entry.name);
    } catch { evidence.warnings.push(`could not inventory ${directory}`); }
  }
  return evidence;
}

function gitSummary(projectRoot) {
  const summary = {
    isGitRepo: null,
    root: null,
    branchState: null,
    branch: null,
    head: null,
    remoteNames: null,
    hasUncommittedChanges: null,
    changeCounts: null,
    warnings: [],
  };
  const runGit = (...args) => spawnSync("git", ["--no-optional-locks", "-c", "core.fsmonitor=false", ...args], {
    cwd: projectRoot,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, LC_ALL: "C" },
  });
  const root = runGit("rev-parse", "--show-toplevel");
  if (root.status !== 0) {
    if (/not a git repository/i.test(root.stderr ?? "")) summary.isGitRepo = false;
    summary.warnings.push(summary.isGitRepo === false ? "git repository not detected" : "git repository identity unavailable");
    return summary;
  }
  summary.isGitRepo = true;
  summary.root = root.stdout.trim();
  const status = runGit("status", "--porcelain=v1", "--branch", "--untracked-files=all");
  if (status.status === 0) {
    const lines = status.stdout.split(/\r?\n/).filter(Boolean);
    summary.branchState = lines[0] ?? null;
    summary.hasUncommittedChanges = lines.length > 1;
    summary.changeCounts = { staged: 0, unstaged: 0, untracked: 0, conflicts: 0 };
    for (const line of lines.slice(1)) {
      const xy = line.slice(0, 2);
      if (xy === "??") summary.changeCounts.untracked++;
      else if (/^(?:DD|AU|UD|UA|DU|AA|UU)$/.test(xy)) summary.changeCounts.conflicts++;
      else if (xy !== "!!") {
        if (xy[0] !== " ") summary.changeCounts.staged++;
        if (xy[1] !== " ") summary.changeCounts.unstaged++;
      }
    }
    if (summary.hasUncommittedChanges) summary.warnings.push("working tree has local changes; filenames omitted");
    if (/\[(?:ahead|behind|gone|diverged)[^\]]*\]/i.test(summary.branchState ?? "")) {
      summary.warnings.push("branch state indicates remote divergence; revalidate after update");
    }
  } else summary.warnings.push("git status unavailable");
  let branch = runGit("symbolic-ref", "--quiet", "--short", "HEAD");
  if (branch.status !== 0) branch = runGit("rev-parse", "--abbrev-ref", "HEAD");
  if (branch.status === 0) summary.branch = branch.stdout.trim();
  else summary.warnings.push("git branch unavailable");
  const head = runGit("rev-parse", "HEAD");
  if (head.status === 0) summary.head = head.stdout.trim();
  else summary.warnings.push("git HEAD unavailable");
  const remotes = runGit("remote");
  if (remotes.status === 0) summary.remoteNames = remotes.stdout.split(/\r?\n/).filter(Boolean).sort();
  else summary.warnings.push("git remote names unavailable");
  return summary;
}

function gitIdentityStatus(git) {
  return git.isGitRepo === false || (git.isGitRepo === true && git.branch && git.head &&
    git.branchState && git.hasUncommittedChanges !== null && git.remoteNames !== null)
    ? "complete" : "partial";
}

function gitIdentityDetails(git) {
  const { isGitRepo, root, branchState, branch, head, remoteNames, hasUncommittedChanges, changeCounts } = git;
  return { git: { isGitRepo, root, branchState, branch, head, remoteNames, hasUncommittedChanges, changeCounts } };
}

function loadRepoMapAdapters(loaded) {
  const adapters = [];
  const errors = [];
  const declarations = loaded.declaration.adapters ?? [];
  const container = path.resolve(loaded.projectRoot, loaded.declaration.adapterRoot);
  const manifestCandidates = [];

  if (!inside(loaded.projectRoot, container) || !fs.existsSync(container)) {
    return { adapters, errors: ["adapter-root-not-found"] };
  }

  for (const entry of fs.readdirSync(container, { withFileTypes: true })) {
    if (entry.isSymbolicLink() || !entry.isDirectory()) continue;
    const manifestPath = path.join(container, entry.name, ADAPTER_MANIFEST_FILENAME);
    if (!inside(loaded.projectRoot, manifestPath) || !fs.existsSync(manifestPath)) continue;
    const record = readSafeJsonFile(manifestPath);
    if (!record.value) {
      errors.push(...record.codes);
      continue;
    }
    manifestCandidates.push({
      manifestPath,
      manifest: record.value,
    });
  }

  for (const declaration of declarations) {
    if (!(declaration.skillIds ?? []).includes("repo-map")) continue;
    const match = manifestCandidates.find(
      (candidate) => candidate.manifest.adapterId === declaration.id,
    );
    if (!match) {
      errors.push("declared-repo-map-adapter-not-found");
      continue;
    }
    adapters.push({
      declaration,
      manifestPath: path.relative(loaded.projectRoot, match.manifestPath),
      manifest: match.manifest,
    });
  }

  return { adapters, errors };
}

export function buildAdapterRepoMapReport(projectRootInput, options = {}) {
  const coreRoot = path.resolve(options.coreRoot ?? DEFAULT_CORE_ROOT);
  const loaded = readProjectAdapterDeclaration(projectRootInput);
  if (!loaded.ok) {
    if (loaded.codes.length === 1 && loaded.codes[0] === "missing-project-declaration") {
      const projectRoot = fs.realpathSync(path.resolve(projectRootInput));
      const git = gitSummary(projectRoot);
      const projectEvidence = genericProjectEvidence(projectRoot);
      return {
        ok: true,
        status: gitIdentityStatus(git),
        coreVersion: PILOT_VERSION,
        projectRoot,
        declarationPath: "not present",
        adapterRoot: "not present",
        projectId: "not declared",
        adapterIds: [],
        manifestPaths: [],
        enabledSkills: ["repo-map"],
        adapter: {
          present: false,
          enabled: false,
          mode: "generic-safe-discovery",
          codes: ["missing-project-declaration"],
        },
        adapterPresent: false,
        mode: "generic-safe-discovery",
        confidence: "reduced",
        rootMarkers: genericRootMarkers(projectRoot),
        maximumDepth: 2,
        scope: "generic-project-root",
        requireApprovalOutsideScope: true,
        documentationPrecedence: existingPathRecords(projectRoot, GENERIC_DOCUMENTATION_PRECEDENCE),
        safeReadPaths: existingPathRecords(projectRoot, GENERIC_SAFE_READ_PATHS),
        ignoredPaths: GENERIC_IGNORED_PATHS,
        requiredEvidence: [
          "repository root markers",
          "bounded generic file/directory inventory",
          "adapter absence evidence",
        ],
        packageManagers: unique(genericPackageManagers(projectRoot)),
        git,
        details: { ...gitIdentityDetails(git), projectEvidence },
        projectEvidence,
        notVerified: gitIdentityStatus(git) === "partial" ? ["complete local Git identity and working-tree state"] : [],
        warnings: unique([
          ...git.warnings,
          ...projectEvidence.warnings,
          "adapterPresent: false",
          "mode: generic-safe-discovery",
          "reduced confidence; adapter-provided project intent is unavailable",
          "no project adapter declaration found; repo-map used generic bounded discovery",
          "no target project build, test, runtime, deployment, migration, package, or secret-reading command was performed",
          "no secrets read",
        ]),
        refusedBehavior: REFUSED_BEHAVIOR,
        validation: {
          ok: false,
          status: "failed",
          acceptedAdapters: 0,
          acceptedSkills: [],
          codes: ["missing-project-declaration"],
        },
      };
    }
    return {
      ok: false,
      status: "failed",
      codes: loaded.codes,
      validation: {
        ok: false,
        status: "failed",
        acceptedAdapters: 0,
        acceptedSkills: [],
        codes: loaded.codes,
      },
    };
  }

  const validation = validateProjectAdapters(loaded.projectRoot, { coreRoot });
  if (!validation.ok) {
    return {
      ok: false,
      status: "failed",
      codes: validation.codes,
      validation,
    };
  }
  if (!validation.acceptedSkills.includes("repo-map")) {
    return {
      ok: false,
      status: "failed",
      codes: ["repo-map-not-enabled"],
      validation,
    };
  }

  const { adapters, errors } = loadRepoMapAdapters(loaded);
  if (errors.length > 0 || adapters.length === 0) {
    return {
      ok: false,
      status: "failed",
      codes: errors.length > 0 ? unique(errors) : ["repo-map-adapter-not-found"],
      validation,
    };
  }

  const rootMarkers = adapters.flatMap(
    (adapter) => adapter.manifest.project?.detection?.rootMarkers ?? [],
  );
  const maximumDepth = Math.max(
    ...adapters.map((adapter) => adapter.manifest.project?.detection?.maximumDepth ?? 0),
  );
  const documentationPrecedence = unique(
    adapters.flatMap((adapter) => adapter.manifest.extensions.documentationPrecedence),
  ).map((relativePath) => describeApprovedPath(loaded.projectRoot, relativePath));
  const safeReadPaths = unique(
    adapters.flatMap((adapter) => adapter.manifest.extensions.safeReadPaths),
  ).map((relativePath) => describeApprovedPath(loaded.projectRoot, relativePath));
  const ignoredPaths = unique(
    adapters.flatMap((adapter) => adapter.manifest.extensions.ignoredPaths),
  );
  const requiredEvidence = unique(
    adapters.flatMap((adapter) => adapter.manifest.extensions.requiredEvidence),
  );
  const packageManagers = unique(
    adapters.flatMap((adapter) => adapter.manifest.extensions.expectedPackageManagers),
  );
  const git = gitSummary(loaded.projectRoot);

  return {
    ok: true,
    status: gitIdentityStatus(git),
    coreVersion: PILOT_VERSION,
    projectRoot: loaded.projectRoot,
    declarationPath: loaded.declarationPath,
    adapterRoot: loaded.declaration.adapterRoot,
    projectId: loaded.declaration.projectId,
    adapterIds: adapters.map((adapter) => adapter.manifest.adapterId).sort(),
    manifestPaths: adapters.map((adapter) => adapter.manifestPath).sort(),
    enabledSkills: ["repo-map"],
    adapter: {
      present: true,
      enabled: true,
      mode: "adapter-limited",
      codes: [],
    },
    adapterPresent: true,
    mode: "adapter-limited",
    confidence: "adapter-declared",
    rootMarkers,
    maximumDepth,
    scope: "declared-project-root",
    requireApprovalOutsideScope: true,
    documentationPrecedence,
    safeReadPaths,
    ignoredPaths,
    requiredEvidence,
    packageManagers,
    git,
    details: gitIdentityDetails(git),
    notVerified: gitIdentityStatus(git) === "partial" ? ["complete local Git identity and working-tree state"] : [],
    warnings: unique([
      ...git.warnings,
      "adapter-aware repo-map is metadata-only and read-only",
    ]),
    refusedBehavior: REFUSED_BEHAVIOR,
    validation,
  };
}

function formatPathRecord(record, index, numbered = false) {
  const prefix = numbered ? `${index + 1}.` : "-";
  return `${prefix} ${record.path} (${record.type} ${record.status})`;
}

function formatList(title, values) {
  if (!values.length) return [`## ${title}`, "- none declared"];
  return [`## ${title}`, ...values.map((value) => `- ${value}`)];
}

export function renderAdapterRepoMapReport(report) {
  if (!report.ok) {
    return [
      "# Adapter-Aware Repo Map",
      "",
      `Status: ${report.status}`,
      `Rejection codes: ${(report.codes ?? []).join(", ")}`,
    ].join("\n");
  }

  const lines = [
    "# Adapter-Aware Repo Map",
    "",
    `Status: ${report.status}`,
    `Core version: ${report.coreVersion}`,
    `Project ID: ${report.projectId}`,
    `Project root: ${redactSensitiveText(report.projectRoot)}`,
    `Declaration: ${report.declarationPath}`,
    `Adapter root: ${report.adapterRoot}`,
    `Adapter IDs: ${report.adapterIds.length ? report.adapterIds.join(", ") : "none"}`,
    `Adapter manifests: ${report.manifestPaths.length ? report.manifestPaths.join(", ") : "none"}`,
    `Enabled skills: ${report.enabledSkills.join(", ")}`,
    "",
    "## Adapter Scope",
    `- Adapter present: ${report.adapterPresent ? "yes" : "no"}`,
    `- Repo-map enabled: ${report.adapter?.enabled ? "yes" : "generic fallback"}`,
    `- Mode: ${report.mode}`,
    `- Confidence: ${report.confidence}`,
    "",
    "## Git State",
    `- Git root: ${redactSensitiveText(report.git.root ?? "not detected")}`,
    `- Branch state: ${redactSensitiveText(report.git.branchState ?? "not detected")}`,
    `- Current branch: ${redactSensitiveText(report.git.branch ?? "not detected")}`,
    `- HEAD: ${redactSensitiveText(report.git.head ?? "not detected")}`,
    `- Remote names: ${redactSensitiveText(report.git.remoteNames === null ? "not verified" : report.git.remoteNames.join(", ") || "none")}`,
    `- Local changes: ${report.git.hasUncommittedChanges === null ? "not verified" : report.git.hasUncommittedChanges ? "present; filenames omitted" : "none"}`,
    "",
    "## Adapter Bounds",
    `- Scope: ${report.scope}`,
    `- Maximum detection depth: ${report.maximumDepth}`,
    `- Approval outside scope: ${report.requireApprovalOutsideScope ? "required" : "not declared"}`,
    ...report.rootMarkers.map(
      (marker) => `- Root marker: ${marker.kind} ${marker.path}`,
    ),
    "",
    "## Project Evidence",
    ...(report.projectEvidence ? [
      ...(report.projectEvidence.packageName ? [`- package.json declares package ${report.projectEvidence.packageName}`] : []),
      ...(report.projectEvidence.entryPoint ? [`- package.json main entry exists: ${report.projectEvidence.entryPoint}`] : []),
      ...report.projectEvidence.tests.map(file => `- test file: ${file}`),
      ...report.projectEvidence.workflows.map(file => `- CI workflow: ${file}`),
    ] : []),
    ...(report.git.changeCounts ? [`- Local Git entries: staged ${report.git.changeCounts.staged}, unstaged ${report.git.changeCounts.unstaged}, untracked ${report.git.changeCounts.untracked}, conflicted ${report.git.changeCounts.conflicts}; filenames omitted`] : []),
    "",
    "## Documentation Precedence",
    ...(report.documentationPrecedence.length
      ? report.documentationPrecedence.map((record, index) =>
          formatPathRecord(record, index, true),
        )
      : ["- none declared"]),
    "",
    "## Safe Read Paths",
    ...(report.safeReadPaths.length
      ? report.safeReadPaths.map((record, index) => formatPathRecord(record, index))
      : ["- none declared"]),
    "",
    ...formatList("Ignored Paths", report.ignoredPaths),
    "",
    ...formatList("Required Evidence", report.requiredEvidence),
    "",
    ...formatList("Package Manager Hints", report.packageManagers),
    "",
    ...formatList("Warnings", report.warnings),
    "",
    ...formatList("Refused Behavior", report.refusedBehavior),
    "",
    "No target project build, test, runtime, deployment, migration, package installation, or secret-file read was performed.",
    "No project commands beyond safe repository metadata inspection were performed.",
    "No secrets were read.",
  ];

  return lines.join("\n");
}

export function adapterRepoMapCliResult(projectRoot, options = {}) {
  if (!projectRoot) {
    return {
      exitCode: 2,
      stream: "stderr",
      lines: ["usage: node scripts/render-adapter-repo-map.mjs <project-root>"],
    };
  }

  const report = buildAdapterRepoMapReport(projectRoot, options);
  return {
    exitCode: report.ok ? 0 : 1,
    stream: report.ok ? "stdout" : "stderr",
    lines: renderAdapterRepoMapReport(report).split("\n"),
    report,
  };
}
