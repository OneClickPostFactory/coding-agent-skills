# Benchmark corrections — 0.2.22 candidate

30 December 2026. Owner-directed isolated regression work, based on upstream
`ae25ab3e0f1f9dcece482e9435911de35a735a69`, tree
`22b0b92525f4976ac56f25fa000bed6a136051cb`.

## Controlled comparison

Identical synthetic PawLedger fixture, original archive SHA-256
`a5df08fca24cf2befb7749fa6bc40013f54766469846b4eb7e3bd388923a308d`.
The same 40 predefined binary assertions cover package identity/entry/test/CI/Git,
static route declarations and unresolved dynamic registration, environment names,
redacted credentials, API contract/client/type evidence, directional migration
risks, Git state and deployment metadata. No real project or live service was
used. All eight candidate runners scored 5/5 on this one fixture.

| Skill | 0.2.21 | 0.2.22 |
|---|---:|---:|
| repo-map | 1/5 | 5/5 |
| route-trace | 2/5 | 5/5 |
| env-audit | 5/5 | 5/5 |
| secret-audit | 5/5 | 5/5 |
| api-contract-audit | 3/5 | 5/5 |
| migration-review | 2/5 | 5/5 |
| github-handoff | 5/5 | 5/5 |
| deployment-preflight | 4/5 | 5/5 |

Candidate review ZIP SHA-256
`64bac872306c942f0211659dc5758d15ef91768a1047a7705e2ea0bf48f467bc`.
Verified 133 manifest checksums. In an extracted package on Node 24.24.0,
Git 2.56.1, each command ran three times:
`node <extracted>/scripts/run-audit.mjs <skill-name> <absolute-fixture-root>`.
All 24 invocations returned exit 0, byte-identical JSON per skill and 81
unchanged file hashes. Routes and API contracts report partial because
unsupported/dynamic evidence remains; six other scans report complete within
their declared static scope. The execution canary was absent; matched credential
values were not printed. The extracted-package CI tests exercise positive and
negative cases, including ignored files, comments, quoted route decoys, duplicate
registrations, dynamically constructed routes and bounded/unbounded SQL.

Pack validation, 97 pack assertions, maintainer-loop validation, evidence-bundle
verification/report, 12 built-in tests (including six extracted-package tests),
JSON parsing, diff checks, offline npm dry run and temporary tarball installation
passed. The npm package has not been published.

## Limits and onboarding

Literal-pattern inspection is not a language parser. The new static-source
helper masks common comments and quoted text and recognises direct FastAPI
imports/decorators, not arbitrary aliases, mounts, interpolation, regex routes,
indirect clients, or all syntax. API comparison reports unmatched literal
signatures, not actual contract conformance, and does not resolve references.
SQL WHERE-token absence is a risk indicator, not proof of affected rows. Local
metadata does not prove CI, merge, or production status. Preserve adapter
narrowing, no-target-execution and redaction boundaries.

Listing hook: **Check your code before AI changes it.** Starter prompts offer
orientation before editing, configuration/API/database checks before deployment,
and local change evidence before merging. No claim that the tool prevents all
bad changes. The eight packaged audits remain the same scope.

These local results do not prove native 0.2.22 provisioning, user activation,
retention, general superiority to ordinary ChatGPT, or production readiness.
Require exact upstream CI and publisher acceptance before public release, then
fresh native host execution. Keep 0.2.20 customer access and existing release
records intact.
