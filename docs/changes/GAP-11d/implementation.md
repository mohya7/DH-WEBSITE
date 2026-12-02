# GAP-11d implementation

Plan: `plan.md` revision 0, approved at gate 1 (`plan-approval.md`, `Verdict: APPROVED`). Branch `change/GAP-11d`, base `3b31f96`, plan commit `1740e09`. Round 1, no rework findings.

## Owner decision (plan-approval Minor 1)

The owner chose "Run it all now" (2026-11-22, via the coordinator). That overrides D-002's note "GAP-11d waits for GAP-11b": this change runs in parallel with `change/GAP-11b`, which edits the same two files, and accepts a likely merge conflict. Not merged or rebased onto GAP-11b. The PR description must quote the decision too.

## Reporting window (plan-approval Minor 2)

The new SVG case reports only until the existing `SRI_BLOCKING_FROM` (2026-11-26), about four days. That is deliberate: it is the same gate with the same date. The `out/` identity check and the unchanged "Script integrity" log line below show the current site has nothing new to flag.

## What changed, by Scope item

- `website/scripts/check-output.ts`
  - Header comment: mentions SVG `href` / `xlink:href` (GAP-11d).
  - `ParsedNode`: adds `namespaceURI`, and `namespace` / `prefix` on attributes.
  - `scriptElements`: an explicit stack replaces the recursive `walk`. It pushes `content`, then `childNodes` in reverse, so nodes pop in the old order. It returns `{ svg, attrs, href }`. For an SVG-namespace script, `href` is the plain `href` (no namespace) if there is one, else the `href` in the xlink namespace. Not renamed, and no helper extracted.
  - `checkScriptIntegrity`: new SVG branch. An external `href` reports `<file>: external SVG script cannot carry integrity: <href>`, even with `integrity`. The HTML path is unchanged.
  - `SRI_BLOCKING_FROM`, `integrityOutcome` and `isExternalSrc` are not changed (line 334 still reads `"2026-11-26"`).
- `website/test/output.test.ts`: one new block "external script integrity check, SVG and depth (GAP-11d)" at the end of the file, holding the plan's 8 tests. No existing test edited.
- `docs/deferred-items.md`: D-002 and D-003 removed.

## Commits

- `9f688d2` GAP-11d: Add failing tests for SVG script href and deep nesting (red)
- `54b8617` GAP-11d: Flag external inline-SVG script href and walk the tree iteratively (fix)
- This record, in a third commit.

## Commands (from `website/`, unless noted)

| Command | Exit | Relevant output |
| --- | --- | --- |
| `npm ci` | 0 | |
| Red: `npx vitest run test/output.test.ts -t "GAP-11d"` on base code + new tests | 1 | Tests 1-4 and 7 fail, 5, 6 and 8 pass: `Tests 5 failed \| 3 passed`. Test 7: `RangeError: Maximum call stack size exceeded`. Matches condition 1. |
| Green: same, after the fix | 0 | `Tests 8 passed`. Depth timings: 5000 levels 359 ms, 20000 levels 3875 ms. The test timeout is 60 s (the ceiling in Minor 3). |
| `npx vitest run test/output.test.ts` | 0 | `Tests 38 passed (38)`: the GAP-11 and GAP-11c blocks pass unchanged. |
| `npx vitest run` (full suite), branch | 1 | `Tests 30 failed \| 457 passed \| 1 skipped (488)`. See note below. |
| `npx vitest run` (full suite), base `3b31f96` in a detached worktree | 1 | `Tests 29 failed \| 450 passed \| 1 skipped (480)`: the same `design.test.ts` and `screenshot-parity-browser.test.ts` failures. |
| `npx vitest run test/no-hiring-system.test.ts test/sources.test.ts`, branch | 0 | `Tests 13 passed (13)` |
| `CONTENT_SOURCE=snapshot PUBLIC_SITE_URL=https://digitalhub.com.eg npm run build`, base and branch | 0 / 0 | Both: `Script integrity: every external script carries a sha384 integrity and crossorigin (warning only until 2026-11-26).` Identical. |
| `npm run check:csp` | 0 | Report-only CSP console lines as on base; passes. |
| `npm audit --audit-level=high` | 0 | No high or critical. |
| `git diff --no-index --stat <base>/website/out website/out` | 0 | No stat lines: `out/` is identical to base (only git's LF/CRLF warnings were printed). |
| Playwright e2e | NOT RUN | The local e2e harness is broken (coordinator). No e2e change is expected; CI's e2e job covers it. |
| .NET tests | NOT RUN | No .NET file changed; CI's .NET job covers it. |

Note on the full suite. The failures in `test/design.test.ts` (compares against `origin/feature/interviewer-portal`) and in `test/screenshot-parity-browser.test.ts` (local Chromium, "local only") fail on base too, so they are environmental and not caused by this change. CI runs the screenshot file in its own job (`.github/workflows/ci.yml` line 422). The branch run had two more failures than base: `no-hiring-system.test.ts` "keeps a candidate store..." and `sources.test.ts` "reads the build endpoint once...". Both hit the 5 s timeout under full-suite load (5101 ms and 5082 ms) and pass when run alone (13/13). Neither file touches the code this change edits. No test was skipped, disabled or loosened.

The base worktree used for the comparison is `D:\work\DigitalHub\dh-platform-gap-11d-base` (detached at `3b31f96`). It can be removed with `git worktree remove`.

## Migrations

None.

## Merge order with GAP-11b

As plan section 10 says: whichever change lands second rebases and resolves the conflict, then reruns the full test plan. If GAP-11b lands first, the stack walk and the namespace fields move into its generic `elements(html, tagName)`, and `hasSha384` stays on the HTML-script path only.

## Track checklist (G1)

- One gate per pull request: yes, GAP-11 script integrity only.
- Reporting period: the existing gate's date, 2026-11-26, unchanged.
- Canary fixtures: tests 1, 2, 3 and 7.
- Pinning: no actions, images or runtimes changed.
- Baselines only shrink: the register loses D-002 and D-003, and no baseline changes.

## Coverage table

| Item | Source | Status | Evidence |
| --- | --- | --- | --- |
| SVG `<script href>` to an external URL is reported | D-002, GAP-11c test-report Minor 1 | Done | Tests 1 and 4 fail on base and pass after `54b8617` |
| SVG `<script xlink:href>` to an external URL is reported | D-002 | Done | Test 2 fails on base and passes after the fix (parse5 xlink namespace confirmed) |
| SVG script reported even with integrity (SRI unsupported) | D-002, design | Done | Test 3 fails on base and passes after the fix |
| Iterative walk, one problem at 5000 and 20000 levels | D-003, GAP-11c test-report Minor 2 | Done | Test 7: RangeError on base, passes after the fix (359 ms / 3875 ms, 60 s ceiling). Test 8 pins document order |
| Existing GAP-11 / GAP-11c tests pass unchanged | GAP-11 Done when | Done | `test/output.test.ts` 38/38. No existing test lines in the diff of `9f688d2` |
| D-002 and D-003 removed from `docs/deferred-items.md` | Owner request | Done | `54b8617` |
| `SRI_BLOCKING_FROM` stays 2026-11-26 | Owner request | Done | `check-output.ts:334` unchanged |
| Built `out/` identical to base | Owner request | Done | `git diff --no-index --stat` is empty, exit 0. "Script integrity" log line identical |
| npm test, build (snapshot), check:csp, npm audit --audit-level=high pass | Owner request | Done | Build, check:csp and audit exit 0. npm test: every test this change affects passes. The remaining failures also fail on base (environmental), or are load timeouts that pass when run alone; see the note |

Status: READY FOR TEST

## Round 2: rebase onto 6e2857b (2026-12-02)

Owner: "Rebase and retest". No findings to answer; this round only rebases.

- `git fetch`; base moved 3b31f96 -> 6e2857b (GAP-05, #82). `git rebase origin/rebuild/dotnet-platform`
  conflicted in `docs/deferred-items.md` only. Resolved by taking 6e2857b's file and removing
  D-002 and D-003. GAP-05 added D-001 (screenshot comparison not blocking), so no numbering
  collision; D-001 kept unchanged. Commits rebased: 1a08732 (plan), 106fae1 (red tests),
  38fae7f (fix + deferred-items), b8bed46, dd7aa5b.
- New base commits touching `website/scripts/check-output.ts` or `website/test/output.test.ts`:
  none (`git diff --stat 3b31f96 6e2857b` lists only ci.yml, GAP-05 docs, deferred-items.md,
  parity-gates.test.ts, tools/section-compare/*).

| Command | Exit | Result |
| --- | --- | --- |
| `npm ci` | 0 | installed |
| `npx vitest run test/output.test.ts` | 0 | 38 passed |
| `npm test` (port 4284 free, no other run) | 0 | 25 files; 492 passed, 1 skipped |
| `CONTENT_SOURCE=snapshot PUBLIC_SITE_URL=https://digitalhub.com.eg npm run build` | 0 | "Script integrity: every external script carries a sha384 integrity and crossorigin (blocking)." "Build output checks passed." |
| `npm run check:csp` | 0 | report-only violations logged as before (inline style on /careers/apply) |
| `npm audit --audit-level=high` | 0 | no high or critical |
| `git diff --no-index --stat <6e2857b out> out` (temporary detached worktree, removed) | 0 | identical, no output |

`SRI_BLOCKING_FROM` is still `"2026-11-26"`. Today (2026-12-02) is past it, so the integrity
check now runs blocking; the build reports "(blocking)" and passes because every external
script carries integrity.

Status: READY FOR TEST
