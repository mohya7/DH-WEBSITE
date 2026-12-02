# GAP-11d delivery approval (gate 2)

Head `c8bedfc` on `change/GAP-11d`. Records read: `plan.md` rev 0, `plan-review.md` (APPROVED), `plan-approval.md` (APPROVED), `implementation.md` (READY FOR TEST), `test-report.md` round 1 (`Verdict: APPROVED`, no findings).

## Decision

Approved for the owner. This is not the owner's confirmation. The push and the pull request wait for the owner.

## Verified myself

- `git log origin/rebuild/dotnet-platform..HEAD`: `1740e09` plan, `9f688d2` failing tests (only `website/test/output.test.ts`, +55), `54b8617` fix, `c8bedfc` record. The failing-test commit comes before the fix. Every subject starts `GAP-11d:` and carries the `Co-Authored-By` trailer (B-4).
- `git diff --stat origin/rebuild/dotnet-platform...HEAD`: only `website/scripts/check-output.ts`, `website/test/output.test.ts`, `docs/deferred-items.md` (-34, D-002 and D-003) and `docs/changes/GAP-11d/*`. That matches plan section 4.
- The diff of `check-output.ts` touches only the header comment, `ParsedNode`, `scriptElements` (explicit stack, still named the same, no helper extracted) and the new SVG branch in `checkScriptIntegrity`. `SRI_BLOCKING_FROM` still reads `"2026-11-26"`. The push order (content, then children in reverse) pops children before content, the same order as the old recursion.
- Re-ran `npx vitest run test/output.test.ts` in `website/` on `c8bedfc`: exit 0, `Tests 38 passed (38)`.
- Tester evidence is concrete: commands, exit codes and output for the red run on base code, the full suite (487 passed, 1 skipped on a quiet machine), the build, check:csp, audit, the audit and Semgrep gates, the `out/` identity check and 21 probes. Every coverage row has evidence.
- Gate-1 conditions are met: the red run is recorded; the scope is held; `out/` identity and the unchanged log line are shown; the trailers are present; there is no rebase onto GAP-11b; the test-7 timeout is 60 s (20000 levels takes 3.9 s); and the owner decision is quoted in `implementation.md`.

## Open items

- `test-report.md` and this file are uncommitted (untracked). The pipeline commits them before the push.
- CI, Security and Workflow lint on the final head: not run yet. Quote the run ids in the PR.
- Playwright e2e and the .NET suites were NOT RUN locally. The CI e2e and .NET jobs cover them.
- gitleaks NOT RUN locally. The `gitleaks-pr` job covers it.
- Merge conflict with `change/GAP-11b` is expected. Whichever lands second rebases, resolves the conflict as plan section 10 says, and reruns the full test plan.
- Side note from the tester, outside this change: `screenshot-parity-browser.test.ts` uses fixed port 4284, so parallel worktrees collide. It is worth a separate item.

## Draft pull request description

---

## What and why

GAP-11d closes deferred items D-002 and D-003, follow-ups of GAP-11 and GAP-11c (G1, Wave 1).

- D-002: `checkScriptIntegrity` skipped an inline-SVG `<script href>` or `xlink:href`, and browsers load these. An external one is now reported: `<file>: external SVG script cannot carry integrity: <url>`. It is reported even when the script has `integrity`, because SVG `<script>` does not implement SRI. A plain `href` wins over `xlink:href`, as in SVG 2.
- D-003: the recursive tree walk overflowed the stack at about 5000 levels. An explicit stack replaces it. Document order is kept, and depth is limited only by the heap.

This extends the existing script-integrity gate, so the same `SRI_BLOCKING_FROM = "2026-11-26"` applies: a warning until then, a failure from then on.

## Scope and boundaries

In scope: `website/scripts/check-output.ts` (header comment, `ParsedNode`, `scriptElements`, `checkScriptIntegrity`), one new describe block in `website/test/output.test.ts`, and the removal of D-002 and D-003 from `docs/deferred-items.md`.

Out of scope: `SRI_BLOCKING_FROM`, `integrityOutcome`, `isExternalSrc`, stylesheet integrity and `hasSha384` (GAP-11b), anything under `src/`, rendered output, and other SVG URL elements (`<use>`, `<image>`). No existing test was edited.

## Security impact

This strengthens a build gate. An external script loaded through inline SVG is now reported, and it blocks the build from 2026-11-26. Hostile nesting can no longer crash the check. No route, policy, data, secret or dependency changes.

## Tests and evidence

- Red, base code with the new tests: `npx vitest run test/output.test.ts -t "GAP-11d"`, exit 1, `Tests 5 failed | 3 passed`. Test 7 fails with `RangeError: Maximum call stack size exceeded`.
- `npx vitest run test/output.test.ts`: exit 0, `Tests 38 passed (38)`. The tech lead re-ran it on `c8bedfc`.
- Full suite `npx vitest run` on a quiet machine: exit 0, `Tests 487 passed | 1 skipped (488)`.
- Depth: 5000 levels 359 ms, 20000 levels 3875 ms, with a 60 s test timeout.
- `CONTENT_SOURCE=snapshot PUBLIC_SITE_URL=https://digitalhub.com.eg npm run build`: exit 0. The `Script integrity: ...` line is the same as on base.
- `npm run check:csp`: exit 0.
- `npm audit --audit-level=high`: exit 0, no high or critical. The npm audit gate reports 0 new. The Semgrep gate reports 1 known, 0 new.
- `git diff --no-index --stat <base>/website/out website/out`: empty, exit 0, so `out/` is identical to base.
- The tester ran 21 probes: case, undeclared xlink prefix, foreignObject, MathML, template, entities, empty href and depth.
- NOT RUN locally: Playwright e2e (CI e2e job), .NET suites (CI .NET job, no .NET change) and gitleaks (`gitleaks-pr` job).
- CI run ids on the final head: _to be added_.

## Owner decisions

- "Start gap-11d", the owner's request (2026-11-22, via the coordinator).
- "Run it all now", the owner (2026-11-22, via the coordinator), on the overlap with `change/GAP-11b`, which edits the same two files. This overrides D-002's note "GAP-11d waits for GAP-11b" and the CLAUDE.md rule that parallel changes change different files. A merge conflict with GAP-11b is accepted. Whichever lands second rebases and reruns the full test plan.

## Definition of Done

- [x] Requirement and acceptance criteria are stated and met (criteria that only a deploy can prove are named as such)
- [x] Code follows the engineering standards (layout, naming, size, error handling, no prohibited patterns)
- [x] No new prohibited constructs in touched code (untyped values, data access outside its layer, config reads outside the config module, direct network calls outside the API client)
- [x] Every new or changed route has a guard and, when it carries a record id, a record scope (no route changed)
- [x] Tests exist for the behaviour changed; changed-line coverage meets the gate; every security fix has a regression test
- [ ] PR checks are green on the final head (run IDs quoted). Open until CI runs.
- [x] Independent code review was run and its findings are fixed or explicitly accepted below (plan-reviewer, tester, tech lead)
- [x] Reviewed by someone other than the author, or the approver's review is recorded and the AI governance rules were followed
- [x] Rollback is understood (revert this PR; that also restores D-002 and D-003 to the register)
- [x] Deployment note: nothing deploys before Phase D. The owner squash-merges into rebuild/dotnet-platform, and CI, Security and Workflow lint re-run after the merge.

## Review findings accepted

Plan-review Minors, all handled at gate 1: (1) the owner decision is quoted here and in `implementation.md`; (2) the reporting window of about four days is deliberate, because it is the same gate and date, and the unchanged `out/` shows nothing new is flagged; (3) the test-7 timeout ceiling is 60 s. The tester raised no findings.

## Governance

- [x] `AGENTS.md` coverage table or phase document updated (not applicable; the change records are in `docs/changes/GAP-11d/`)
- [x] `docs/deferred-items.md` updated for any exception (D-002 and D-003 removed)
- [x] Documentation updated (header comment in `check-output.ts`)

🤖 Generated with [Claude Code](https://claude.com/claude-code)

---

Verdict: APPROVED

## Round 2 (2026-12-02)

Head `fc60fc0` on `change/GAP-11d`, rebased onto `origin/rebuild/dotnet-platform` `6e2857b` after GAP-05 (#82) conflicted in `docs/deferred-items.md`. Owner: "Rebase and retest". Records read: `implementation.md` round 2 (READY FOR TEST), `test-report.md` Round 2 (`Verdict: APPROVED`, no findings).

### Decision

Approved. The rebase changed only the resolution of `docs/deferred-items.md`; the code commits are unchanged in content, and the retest covers the new base, including the build now running the integrity check in blocking mode.

### Verified myself

- `git log origin/rebuild/dotnet-platform..HEAD`: plan `1a08732`, red tests `106fae1` before fix `38fae7f`, then records `b8bed46`, `dd7aa5b`, `fc60fc0`. Every subject starts `GAP-11d:` and carries the `Co-Authored-By` trailer (B-4). Red-first order kept (B-6).
- `git diff --stat origin/rebuild/dotnet-platform...HEAD` (merge base `6e2857b`): only `website/scripts/check-output.ts`, `website/test/output.test.ts`, `docs/deferred-items.md` (34 deletions: D-002, D-003) and `docs/changes/GAP-11d/*`. In scope.
- `npx vitest run test/output.test.ts` on `fc60fc0`, from `website/`: exit 0, `Tests 38 passed (38)`.
- Tester's EADDRINUSE on 4284: the failing file is `test/screenshot-parity-browser.test.ts`, which this change neither touches nor loads; it passed on base when the port was free, and the developer's own `npm test` on the rebased head with the port free gave 492 passed, 1 skipped. Accepted; CI `website` job is the deciding run.
- Base moved again after the retest: `origin/rebuild/dotnet-platform` is now `17a9625` (GAP-REACT-ROUTER, #86), which touches only `studio/package*.json` and `docs/changes/GAP-REACT-ROUTER/*`. Disjoint from this change; `git merge-tree --write-tree HEAD origin/rebuild/dotnet-platform` merges cleanly. No further rebase required for a squash merge; CI on the PR runs against the merge result.

### Open items

- The `test-report.md` Round 2 section and this section are uncommitted in the worktree; commit them before the push.
- CI, Security and Workflow lint on the final head; run ids to be quoted in the PR.
- Owner confirmation to push and open the PR, and the owner's squash merge.
- GAP-11b still overlaps the same two files; whichever lands second rebases and reruns the full plan ("Run it all now").

### Pull request description changes

Replace the "Tests and evidence" bullets in the draft above with these; the rest stands. Also change the `What and why` sentence on `SRI_BLOCKING_FROM` to: "This extends the existing script-integrity gate, so the same `SRI_BLOCKING_FROM = "2026-11-26"` applies; that date has passed, so the check is blocking."

- Rebased onto `rebuild/dotnet-platform` `6e2857b` (GAP-05, #82); the only conflict was `docs/deferred-items.md`, resolved by keeping GAP-05's D-001 and removing D-002 and D-003. Head `fc60fc0`.
- Red, base code with the new tests on the new base: `npx vitest run test/output.test.ts`, exit 1, `Tests 5 failed | 33 passed (38)`; test 7 fails with `RangeError: Maximum call stack size exceeded`.
- `npx vitest run test/output.test.ts`: exit 0, `Tests 38 passed (38)` (tester; re-run by the tech lead on `fc60fc0`).
- Full suite `npm test` with port 4284 free: exit 0, 492 passed, 1 skipped. The tester's run hit EADDRINUSE on 4284 from another local process in `screenshot-parity-browser.test.ts` only, a file this change does not touch; CI decides.
- `CONTENT_SOURCE=snapshot PUBLIC_SITE_URL=https://digitalhub.com.eg npm run build`: exit 0, `Script integrity: every external script carries a sha384 integrity and crossorigin (blocking).`
- `npm run check:csp`: exit 0. `npm audit --audit-level=high`: exit 0, no high or critical.
- `out/` identical to `6e2857b` (`diff -r`, exit 0).
- Depth: 5000 levels 359 ms, 20000 levels 3875 ms, 60 s test timeout. The tester ran 21 probes in round 1.
- NOT RUN locally: Playwright e2e, .NET suites (no .NET change), Semgrep and gitleaks (CI jobs).
- CI run ids on the final head: _to be added_.

Verdict: APPROVED
