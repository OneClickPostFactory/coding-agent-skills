# Customer acceptance • 30 December 2026

The registry tarball for 0.2.20 matched the SHA-256 and integrity in
[npm evidence](npm-v0.2.20-evidence.json). All 538 files matched canonical
commit `1d17b28db96c9466d2ae41519e7992a71cc06868`. The evidence-only merge
`975c0a2830db08521ec422e70c74944b3dd245dd` is the upstream base.
The 0.2.20 plugin ZIP reproduced the [recorded hash](plugin-v0.2.20.md).
OpenAI acknowledged receipt on 16 December and approval on 17 December.
The October intake pause no longer describes that submission. On 30 December the authenticated publisher overview showed
[0.2.20](https://chatgpt.com/plugins/plugins_6ace441e8acc819180f97de4e6600421)
as Published and Listed publicly, with eight skills, zero MCP servers and no
outstanding findings. All eight had recorded invocations. There was no complete
retention cohort. The overview does not establish the exact uploaded ZIP hash.

## Controlled use

Clean Linux, Node 24.24.0 and npm 11.21.3. The registry install with lifecycle
scripts disabled took 5.24 seconds after restoring the lab's required network
proxy. Validation took 0.90 seconds and repo-map 0.15 seconds. Upgrade from
0.2.19 validated, then uninstall removed the binary and package.

A separate agent installed from npm and inspected typicode/json-server
at `e1c0e35969caf72df65f6f5e394b366d3c81fca9`. After 4.72 seconds for
installation, 0.91 for validation and 0.38 for orientation, env-audit took
0.27 seconds. It exposed the optional PORT reference in src/bin.ts. The agent
compared the README with lines 41–46, 100 and 165, checked argument precedence
in isolation and documented the override in a disposable copy. The 0.24-second
rerun added one README reference. Only README.md changed. The agent diagnosed
the omission. The CLI alone does not judge documentation completeness.

## Accuracy and limits

Reproduce with the pinned examples in [plugin evidence](plugin-v0.2.20.md).
Use route-trace on examples/hello-world and migration-review on the FastAPI
checkout. For the single Express declaration, 0.2.20 emitted two matches and
the candidate one. For the four conventional Alembic revisions, the counts
were zero and four. Count revision records separately from risk indicators.
This does not establish general recall, runtime routing or applied migrations.

Run `node --test tests/customer-acceptance.test.mjs` and `npm test`.
On a disposable Git target, the published eight individual audits and aggregate
preserved file hashes, index, HEAD and dirty state. The target had one staged
addition, one unstaged edit, an untracked note and an excluded environment file.
Git preflight found both one-line additions, no conflicts or whitespace errors
and no remote. Handoff was partial pending scope review. A separate authorised
Node assertion fixture failed then passed after correcting the expected result.
Runtime truth matched a disposable loopback listener to its harness PID and
HTTP 200 response, then observed no listener after teardown. No production
health was tested. Terminating the audit before output left no completed report
and rerunning produced valid JSON.

Claim reconciliation classified the recorded npm release as confirmed, the
October review blocker as stale and public listing as confirmed by the dashboard. These
controlled exercises do not demonstrate external adoption, retention or demand.

A second review caught three JSX truncate properties misclassified as SQL
and missed Alembic operations. After correction the same FastAPI sample
reported zero JSX truncations, three upgrade and three downgrade column drops,
two downgrade table drops and one file with raw updates. The conventional
SQLModel table module and Alembic configuration filename were identified.
Configuration contents are unnecessary for that filename check. The static
patterns do not resolve aliases, custom migration layouts or dynamic operations.
