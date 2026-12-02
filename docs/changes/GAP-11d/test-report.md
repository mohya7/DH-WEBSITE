# GAP-11d test report

## Round 1

Commit tested: `c8bedfc` (fix `54b8617`, red `9f688d2`, base `3b31f96`), on a detached worktree `D:\work\DigitalHub\dh-platform-claude-gap-11d-test` (removed after). Base `out/` taken from `D:\work\DigitalHub\dh-platform-gap-11d-base` (3b31f96, left in place). Commands run from `website/` unless noted. `npm ci` exit 0.

### Red test was red

| Command | Exit | Output |
| --- | --- | --- |
| base `check-output.ts` (from 3b31f96) with the new tests: `npx vitest run test/output.test.ts -t "GAP-11d"` | 1 | `Tests 5 failed \| 3 passed`. Failing: tests 1 (href), 2 (xlink:href), 3 (with integrity), 4 (href over xlink:href), 7 (depth, `RangeError: Maximum call stack size exceeded`). Passing: 5, 6, 8. This matches the plan. |
| head: `npx vitest run test/output.test.ts` | 0 | `Tests 38 passed (38)` |

### Test plan

| Command | Exit | Output |
| --- | --- | --- |
| `npx vitest run` (full suite), first run while another agent was busy | 1 | `Tests 8 failed \| 479 passed \| 1 skipped (488)`: `design.test.ts` "match origin/feature/interviewer-portal..." hit the 5 s timeout, and 7 tests in `screenshot-parity-browser.test.ts` failed with `EADDRINUSE 127.0.0.1:4284`. Port 4284 was held by PID 35104, a vitest worker from `D:\work\DigitalHub\dh-platform-claude-fast-uri-test` (another agent's tester run, not stopped by me). |
| `npx vitest run test/design.test.ts test/no-hiring-system.test.ts test/sources.test.ts` | 0 | `Tests 37 passed (37)`, 3.75 s |
| `npx vitest run test/screenshot-parity-browser.test.ts`, run while the other run still had Chromium going | 1 | 27 failed. The single test `-t full-style` passed alone |
| same, after the other agent finished | 0 | `Tests 30 passed \| 1 skipped (31)` |
| `npx vitest run` (full suite), quiet machine | 0 | `Test Files 24 passed (24)`, `Tests 487 passed \| 1 skipped (488)` |
| `CONTENT_SOURCE=snapshot PUBLIC_SITE_URL=https://digitalhub.com.eg npm run build` | 0 | `Script integrity: every external script carries a sha384 integrity and crossorigin (warning only until 2026-11-26).` |
| `npm run check:csp` | 0 | Report-only CSP console lines only (as on base) |
| `git diff --no-index --stat <base>/website/out website/out` | 0 | No output: `out/` identical to base |
| `SRI_BLOCKING_FROM` | - | `check-output.ts` still reads `"2026-11-26"`; not in the diff |
| Playwright e2e | NOT RUN | Left to CI by the coordinator. No e2e surface changed. CI `ci.yml` e2e job covers it |
| api / studio suites | NOT RUN | No file changed there. CI .NET and studio jobs cover them |

On the developer's full-suite failures: they come from the environment, not from this change. The full suite passes on the head commit once the machine is quiet (487/488, the same as GAP-11c's 479/480 plus the 8 new tests). The failures came from another worktree's concurrent vitest run, which held the fixed port 4284 used by `screenshot-parity-browser.test.ts` and loaded the CPU enough that the git-reading design test and two other tests passed the 5 s timeout. Nothing in #79/#81 is involved, and the browsers are installed. Side note, not a finding for this change: `screenshot-parity-browser.test.ts` uses a fixed port, so two worktrees running it at once collide. That is worth a separate item.

### Security

| Check | Command | Exit | Output |
| --- | --- | --- | --- |
| npm audit | `npm audit --audit-level=high` | 0 | 1 moderate, no high or critical |
| npm audit gate | `RUNNER_TEMP=<scratch> bash ../.github/security/run-npm-audit.sh website` | 0 | `website: 0 finding(s) at the gate's level; 0 known, 0 new.` |
| Semgrep | `RUNNER_TEMP=<scratch> bash .github/security/run-semgrep.sh` (repo root) | 0 | `semgrep: 1 finding(s) at the gate's level; 1 known, 0 new.` |
| gitleaks | NOT RUN | - | Not installed. Covered by the `gitleaks-pr` job in `security.yml` |
| dotnet audit | NOT RUN | - | No .NET change. `dotnet-vulnerable` job |
| Secrets in diff | `git diff 3b31f96 c8bedfc \| grep -iE "password\|secret\|token\|apikey"` | - | Only prose in plan.md. No secrets |
| Routes / roles / host / body / errors | n/a | - | No route changed |

Probes of `checkScriptIntegrity` on the head commit, through a throwaway vitest file I deleted afterwards. Results:

| Input | Result | Correct? |
| --- | --- | --- |
| `<SVG><SCRIPT HREF=https://...>` (upper case) | flagged SVG | yes |
| `XLINK:HREF` upper case | flagged SVG | yes |
| `xlink:href` without an xmlns:xlink declaration | flagged SVG | yes (the HTML parser maps the prefix itself) |
| `foo:href` with foo bound to the xlink namespace | not flagged | yes: the HTML parser does not honour xmlns bindings, so the browser does not load it |
| `xml:href` | not flagged | yes |
| `<foreignObject><script src=ext>` | flagged as an HTML script (missing integrity) | yes |
| `<foreignObject><script href=ext>` | not flagged | yes (HTML script ignores href) |
| nested `<svg><g><svg><script href>` | flagged SVG | yes |
| `<math><script href>` | not flagged | yes (a MathML script does not run) |
| `<math><script src>` | flagged as HTML (false positive only, the same as base) | acceptable |
| `<math><annotation-xml encoding=text/html><svg><script href>` | flagged SVG | yes |
| `<template><svg><script href>` | flagged SVG | yes |
| `href="https&#58;//..."` (entity) | flagged SVG | yes |
| `href="  https://... "` (whitespace) | flagged; the message shows the untrimmed value | yes (cosmetic) |
| SVG `<script src=ext>` | not flagged | yes (SVG script ignores src) |
| duplicate `href` (local first) | not flagged | yes (the first attribute wins, as in the browser) |
| `href="" xlink:href=ext` | not flagged | yes (a present href, even empty, takes precedence) |
| `href=data:...` | not flagged | yes (not http or https) |
| mixed order: SVG, then HTML, then SVG xlink | 3 problems in document order | yes |
| `<svg>` + 30000 `<g>` + script | flagged SVG, 86 ms | yes |
| 3000 nested `<template>` + script | flagged, 44 ms | yes |

### Track checklist (G1)

One gate per PR: yes. The reporting date is unchanged at 2026-11-26. Canary fixtures are tests 1, 2, 3 and 7. No pins changed. Baselines only shrink: D-002 and D-003 are removed and no baseline changed. Verified against the diff.

### Findings

None at Blocker, Major or Minor.

### Coverage rows verified

| Item | Status | Evidence |
| --- | --- | --- |
| SVG `href` external reported | Verified | red test 1 fails on base, passes on head; probes |
| SVG `xlink:href` external reported | Verified | red test 2; probes for case, undeclared prefix and foreign prefix |
| SVG script reported even with integrity | Verified | red test 3 |
| href preferred over xlink:href | Verified | red test 4; empty-href probe |
| Iterative walk, depth | Verified | red test 7 RangeError on base; 30000-level SVG probe 86 ms |
| Document order | Verified | test 8; mixed-order probe |
| Existing GAP-11/11c tests unchanged | Verified | output.test.ts 38/38 |
| D-002, D-003 removed | Verified | diff of docs/deferred-items.md |
| SRI_BLOCKING_FROM 2026-11-26 | Verified | unchanged in the diff |
| out/ identical to base | Verified | `git diff --no-index` empty, exit 0 |
| npm test, build, check:csp, audit pass | Verified | full suite 487/488 on a quiet machine; the rest exit 0 |

Verdict: APPROVED

## Round 2

Commit tested: `fc60fc0` (rebased onto `origin/rebuild/dotnet-platform` `6e2857b`; red `106fae1`, fix `38fae7f`), on a detached worktree `D:\work\DigitalHub\dh-platform-claude-test` (removed after). Base `out/` from a detached `6e2857b` worktree `D:\work\DigitalHub\dh-platform-gap-11d-base2` (removed after). Commands from `website/`. `npm ci` exit 0 in both.

### Rebase checks

| Check | Command | Exit | Result |
| --- | --- | --- | --- |
| deferred-items resolution | `git diff 6e2857b fc60fc0 -- docs/deferred-items.md` | 0 | Only D-002 and D-003 removed (34 deletions); D-001 (GAP-05, screenshot comparison) unchanged; no other D- ids added, no collision |
| Base commits on the changed files | `git log --oneline 3b31f96..6e2857b -- website/scripts/check-output.ts website/test/output.test.ts` | 0 | empty |
| Merge base | `git merge-base fc60fc0 6e2857b` | 0 | `6e2857b` |
| Diff scope under website/ | `git diff --stat 6e2857b fc60fc0 -- website` | 0 | only `scripts/check-output.ts`, `test/output.test.ts` |

### Red test was red (new base)

`git checkout 106fae1 -- scripts/check-output.ts test/output.test.ts` (check-output.ts identical to `6e2857b`), `npx vitest run test/output.test.ts`: exit 1, `Tests 5 failed | 33 passed (38)`. Failing: tests 1-4 (`AssertionError: expected [] to deeply equal [ Array(1) ]`) and test 7 (`RangeError: Maximum call stack size exceeded`). Tests 5, 6, 8 pass. Restored to `fc60fc0`; `git status` clean.

### Head

| Check | Command | Exit | Result |
| --- | --- | --- | --- |
| Unit | `npx vitest run test/output.test.ts` | 0 | `Tests 38 passed (38)` |
| Full suite | `npm test` | 1 | `24 passed`, 1 failed file: `test/screenshot-parity-browser.test.ts`, every failure `Error: listen EADDRINUSE: address already in use 127.0.0.1:4284`. See note |
| Browser suite on base `6e2857b` | `npx vitest run test/screenshot-parity-browser.test.ts` | 0 | `Tests 30 passed | 1 skipped (31)` (in a window when 4284 was free) |
| Browser suite on head, 5 more tries | same | 1 | 10-29 failures each, all EADDRINUSE 127.0.0.1:4284 (held by PID 11204, not started by the tester) |
| Snapshot build | `CONTENT_SOURCE=snapshot PUBLIC_SITE_URL=https://digitalhub.com.eg npm run build` | 0 | `Script integrity: every external script carries a sha384 integrity and crossorigin (blocking).` (2026-12-02, past SRI_BLOCKING_FROM 2026-11-26) |
| CSP | `npm run check:csp` | 0 | report-only console notes only, as on base |
| Audit | `npm audit --audit-level=high` | 0 | 1 moderate, no high/critical |
| Output parity | `diff -r` of head `out/` vs `6e2857b` `out/` | 0 | identical |

Note on the browser suite: the failures come from another process on port 4284 (a concurrent agent; the GAP-11b test worktree was active). The change does not touch this suite or anything it loads (diff scope above), and the same file passed on base when the port was free. Not a finding; CI job `website` in `ci.yml` runs `npm test` on a clean runner.

NOT RUN: e2e (left to CI per the coordinator); Semgrep and gitleaks not installed (covered by `security.yml` jobs `semgrep` and `gitleaks-pr`). No routes changed, so no role or host matrix.

### Findings

None.

### Coverage rows verified

| Item | Status | Evidence |
| --- | --- | --- |
| SVG `href`/`xlink:href` external reported | Verified | red tests 1-2 fail on new base, pass on head |
| SVG script reported even with integrity | Verified | red test 3 |
| href preferred over xlink:href | Verified | red test 4 |
| Iterative walk, depth | Verified | red test 7 RangeError on new base, passes on head |
| Build passes with the check blocking | Verified | snapshot build exit 0, `(blocking)` |
| Output unchanged | Verified | `diff -r` exit 0 vs `6e2857b` |
| D-002, D-003 removed; D-001 kept | Verified | diff of docs/deferred-items.md |

Verdict: APPROVED
