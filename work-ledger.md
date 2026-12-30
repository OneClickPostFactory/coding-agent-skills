# Work Ledger

## Current State

- Repository: `coding-agent-skills`
- Branch: `main`
- Pilot skills: `repo-map`, `route-trace`, `env-audit`, `secret-audit`, `api-contract-audit`, `migration-review`, `github-handoff`, `deployment-preflight`, `build-verify`, `git-preflight`, `runtime-truth`, `llm-drift-control`
- Adapter discovery, project adapter installation, stale-pin detection, upgrade evidence, compatibility-chain validation, evidence-bundle verification, retention policy, provenance design, archive-report rendering, archive-index fixtures, retention-expiry advisory reporting, and detached-signature verification planning are implemented.
- Real-project adapter adoption readiness is documented as a planning-only approval gate.
- First external project-owned adapter adoption completed for `/home/oneclickwebsitedesignfactory/tax-lien-platform` at candidate commit `c548b1a6cbb3455a70b89d0e301e22435bfccac9`.
- The adopted adapter is `repo-map` only, docs/metadata-only, and contains no commands, runtime checks, build/test/package behavior, platform/deployment behavior, or secret-aware behavior.
- The shared repository does not contain real adapter manifests; real project adapters remain owned by their project repositories.
- Public npm package release `v0.2.20` exposes the dependency-free
  `coding-agent-skills` CLI under MIT license.
- `v0.2.18` formalizes the public JSON result schema, corrects missing-input and
  safety-refusal semantics, and adds deterministic aggregate `audit` output.
- `route-trace` is implemented as an audit-only static route tracing skill.
- `env-audit` is implemented as an audit-only value-free environment variable name mapping
  skill.
- `secret-audit` is implemented as an audit-only redacted secret exposure detection skill.
- `api-contract-audit` is implemented as an audit-only static API contract surface mapping
  skill.
- `migration-review` is implemented as an audit-only static migration and schema evidence
  review skill.
- `github-handoff` is implemented as an audit-only local Git handoff evidence skill.
- `deployment-preflight` is implemented as an audit-only static deployment readiness
  evidence skill.
- Builder-mode approval: complete the remaining read-only skill wave for
  `coding-agent-skills` itself. Real-world project execution constraints remain unchanged.

## Last Completed Version

`v0.2.20` (npm, published 2026-10-10; see `docs/release/npm-v0.2.20-evidence.json`).
The latest observed GitHub Release is still `v0.2.19`; do not infer a `v0.2.20`
GitHub Release from npm publication.

## Current Recommended Milestone

Upstream PR #4 integrated 0.2.21 at `ae25ab3e0f1f9dcece482e9435911de35a735a69`.
Owner-directed benchmark corrections and plain-language onboarding form the 0.2.22
candidate. Local synthetic benchmark: 40/40 criteria on an identical fixture
(previous candidate 27/40); 24 repeat executions, 81 file hashes unchanged.
This does not establish general recall, performance advantage, or native host
provisioning. The 0.2.20 listing was public on 30 December; preserve installed
customers and the pending 0.2.21 publisher draft. Require the normal upstream CI
matrix, exact archive identity, publisher validation/review/publication and
fresh native execution before claiming release acceptance. npm publication is a
separate gate. See [benchmark correction evidence](docs/release/benchmark-0.2.22.md).


## Allowed Next Actions

- Inspect local repository state.
- Read `ROADMAP.md`, `CHANGELOG.md`, and this ledger.
- Run pack validation.
- Run release tests.
- Run maintainer-loop validation.
- Select the next bounded milestone.
- Maintain planning documentation for the approved real-project adapter adoption gate.
- Write maintainer-loop evidence to `runs/skill-runs.md`.
- Update this ledger with local maintainer decisions.
- Record completed real-project adapter adoption evidence in shared docs and run logs.
- Maintain public package metadata and release evidence for approved patch releases.

## Blocked Actions

- Adding skills outside the approved builder-mode read-only wave.
- Creating real project adapters.
- Modifying real project repositories.
- Publishing release artifacts without explicit approval.
- Adding dependencies without explicit approval.
- Weakening safety, adapter, evidence, command-policy, or completion rules.
- Running infrastructure, database, service, or process mutations.

## Evidence Required

- Current branch and tag summary.
- Clean or dirty Git state.
- Validation commands and results.
- Selected milestone and required permission.
- Files changed by the maintainer-loop run.
- Stop boundary reached.
- Recommended next action.

## Stop Conditions

- Working tree is dirty before the loop starts.
- No permission flag is supplied.
- Supplied permission does not match the next required action.
- Validation fails.
- The next action would exceed the approved repository scope.
- The next action requires human approval.

## Human Approval Required For

- Implementing the next evidence-retention or provenance milestone.
- Selecting a real project adapter candidate.
- Gathering evidence from a real project repository.
- Creating, changing, or removing skills outside the approved builder-mode read-only wave.
- Adding real project adapters.
- Expanding the adopted `tax-lien-platform` adapter beyond `repo-map`.
- Enabling candidate repo package scripts, build verification, runtime checks, or command aliases.
- Allowing or bypassing project Git hooks during future adapter publication.
- Touching real project repositories.
- Changing release publication behavior.
- Publishing a new npm version outside the approved builder-mode read-only wave or another
  explicitly approved release.
- Commit, tag, or push operations.
- Any action not listed in the allowed next actions above.

## Next Run Command

```bash
No next runner command is currently queued.
```

## Maintainer Decisions

No autonomous maintainer-loop run has been recorded yet.

### 2026-07-03T13:00:00Z

- Latest tag observed: `v0.2.13`
- Implemented milestone: `github-handoff` audit-only local Git handoff evidence skill and CLI command.
- Required permission: `builder-mode-skill-implementation`
- Validation result: passed; `v0.2.14` commit, tag, npm publication, registry smoke, npm exec, and GitHub Release completed
- Next recommended milestone: continue builder-mode wave with `deployment-preflight-skill`
  after `v0.2.14` publication completes.

### 2026-07-03T14:00:00Z

- Latest tag observed: `v0.2.14`
- Implemented milestone: `deployment-preflight` audit-only static deployment readiness
  evidence skill and CLI command.
- Required permission: `builder-mode-skill-implementation`
- Validation result: passed; `v0.2.15` commit, tag, npm publication, registry smoke,
  npm exec, and GitHub Release completed
- Next recommended milestone: implement the OpenClaw-compatible JSON output and exit-code
  contract before continuing to `cloudflare-preflight-skill`.

### 2026-07-03T15:00:00Z

- Latest tag observed: `v0.2.15`
- Implemented milestone: OpenClaw-compatible optional `--json` output and documented
  exit-code semantics for every public CLI command.
- Required permission: `orchestrator-output-contract`
- Validation result: pass pending final release validation matrix
- Next recommended milestone: continue builder-mode wave with `cloudflare-preflight-skill`
  after `v0.2.16` publication completes.

### 2026-07-11T00:00:00Z

- Latest tag observed: `v0.2.17`
- Implemented milestone: formal public CLI result schema, corrected missing-project and
  unsafe-adapter exit semantics, and deterministic aggregate `audit` command.
- Required permission: approved end-to-end package and OpenClaw integration release.
- Validation result: passed; package commit `d610704`, tag `v0.2.18`, npm publication,
  registry install, npm exec, GitHub Release, OpenClaw plugin PR #2, merge `88933d6`,
  global install, gateway restart, and 12-tool runtime inspection completed.
- Next recommended milestone: select from current evidence after `v0.2.18` publication
  and `coding_audit` registration complete.

### 2026-07-12T00:00:00Z

- Latest tag observed: `v0.2.19`
- Implemented milestone: normalize controlled legacy empty/unsafe CLI statuses into the
  formal public result schema.
- Required permission: bounded release compatibility fix.
- Validation result: passed; commit `0c811f8`, tag `v0.2.19`, npm publication, GitHub
  Release, tarball and registry installs, npm exec, global install, schema regression
  checks, and aggregate global audit completed. OpenClaw remained loaded with 12 optional
  tools including `coding_audit`; no wrapper change or gateway restart was required.
- Next recommended milestone: reassess current evidence before selecting another bounded
  read-only capability.

### 2026-07-03T12:00:00Z

- Latest tag observed: `v0.2.12`
- Implemented milestone: `migration-review` audit-only static migration and schema evidence review skill and CLI command.
- Required permission: `builder-mode-skill-implementation`
- Validation result: passed; `v0.2.13` commit, tag, npm publication, registry smoke, npm exec, and GitHub Release completed
- Next recommended milestone: continue builder-mode wave with `github-handoff-skill`
  after `v0.2.13` publication completes.


### 2026-07-03T12:00:00Z

- Latest tag observed: `v0.2.11`
- Implemented milestone: `api-contract-audit` audit-only static API contract surface mapping skill and CLI command.
- Required permission: `builder-mode-skill-implementation`
- Validation result: pass pending final publication evidence
- Next recommended milestone: continue builder-mode wave with `migration-review-skill`
  after `v0.2.12` publication completes.


### 2026-07-03T11:00:00Z

- Latest tag observed: `v0.2.10`
- Implemented milestone: `secret-audit` audit-only redacted secret exposure detection skill and CLI command.
- Required permission: `builder-mode-skill-implementation`
- Validation result: pass pending final publication evidence
- Next recommended milestone: continue builder-mode wave with `api-contract-audit-skill`
  after `v0.2.11` publication completes.


### 2026-07-03T10:00:00Z

- Latest tag observed: `v0.2.9`
- Implemented milestone: `env-audit` audit-only environment variable name mapping skill and CLI command.
- Required permission: `builder-mode-skill-implementation`
- Validation result: pass pending final publication evidence
- Next recommended milestone: continue builder-mode wave with `secret-audit-skill` after
  `v0.2.10` publication completes.


### 2026-06-19T00:00:00Z

- Latest tag observed: `v0.2.7`
- Implemented milestone: Public npm release for `coding-agent-skills`.
- Required permission: `release-preflight`
- Validation result: pass pending final publication evidence
- Next recommended milestone: No next runner command is queued; future package
  publication, new skills, real adapter expansion, platform work, and deployment/preflight
  skills require separate human approval.


### 2026-07-03T00:00:00Z

- Latest tag observed: `v0.2.8`
- Implemented milestone: `route-trace` audit-only static route tracing skill and CLI command.
- Required permission: `skill-implementation`
- Validation result: pass pending final publication evidence
- Next recommended milestone: no next runner command is queued; future real adapter
  expansion, new skills, platform work, deployment/preflight skills, and release-policy
  changes require separate human approval.


### 2026-06-15T21:02:34.116Z

- Latest tag observed: `v0.2.0`
- Selected milestone: Evidence-bundle verification, deterministic replay, and cross-release compatibility regression reporting.
- Required permission: `evidence-harness`
- Validation result: pass
- Stop boundary: implementation requires human approval


### 2026-06-16T12:16:32Z

- Latest tag observed: `v0.2.0`
- Implemented milestone: Evidence-bundle verification, deterministic replay, and cross-release compatibility regression reporting.
- Required permission: `evidence-harness`
- Validation result: pass
- Next recommended milestone: Evidence-bundle retention policy, signed provenance design, and report archival hardening.


### 2026-06-16T11:48:47.963Z

- Latest tag observed: `v0.2.1`
- Selected milestone: Evidence-bundle retention policy, signed provenance design, and report archival hardening.
- Required permission: `evidence-harness`
- Validation result: pass
- Stop boundary: implementation requires human approval


### 2026-06-16T00:00:00Z

- Latest tag observed: `v0.2.1`
- Implemented milestone: Evidence-bundle retention policy, signed provenance design, and report archival hardening.
- Required permission: `evidence-harness`
- Validation result: pass
- Next recommended milestone: Evidence-bundle archive index fixtures, retention-expiry advisory reporting, and detached-signature verification planning.


### 2026-06-16T22:56:07.929Z

- Latest tag observed: `v0.2.2`
- Selected milestone: Evidence-bundle archive index fixtures, retention-expiry advisory reporting, and detached-signature verification planning.
- Required permission: `evidence-harness`
- Validation result: pass
- Stop boundary: implementation requires human approval


### 2026-06-17T00:00:00Z

- Latest tag observed: `v0.2.2`
- Implemented milestone: Evidence-bundle archive index fixtures, retention-expiry advisory reporting, and detached-signature verification planning.
- Required permission: `evidence-harness`
- Validation result: pass
- Next recommended milestone: human direction required before selecting the next bounded milestone.


## Distribution reconciliation — 2026-10-09

Candidate `0.2.20` reconciles npm with the current GitHub implementation under the owner-authorised package update objective. Local validation, tarball inspection, clean installation, and authenticated publication are required. Registry publication is pending; existing product authority and execution boundaries remain unchanged.

Validation evidence: Passed pack validation, complete npm test, maintainer-loop validation, evidence-bundle replay and archive report. A fresh-cache tarball install passed installed validate-pack. Synthetic .env.example fixtures are intentional; no credential-pattern matches were found. Registry publication and post-publication installation remain pending.
