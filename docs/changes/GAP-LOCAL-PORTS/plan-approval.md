# GAP-LOCAL-PORTS: plan approval (gate 1)

Reviewed `plan.md` (after revision round 2) and `plan-review.md` (Round 3: `Verdict: APPROVED`, two Minors). Base `77d1654`, which is the tip of `origin/rebuild/dotnet-platform`.

## Decision

Approved, with the conditions below.

## Reasons

- **Right change.** It does what the owner asked on 2 Dec 2026 ("yes start the ports change"): the browser test finds a free pair of ports in 42xx and can still be set from the environment, check:csp moves to 4282 and 4283, and run-npm-audit.sh falls back to a mktemp folder. It is one topic (B-8). The survey of other ports is reasoned, and the 4177, 4390 and 4190 defaults are deferred because CI depends on them.
- **Execution order.** This is a test-and-tooling G1 item outside the register, requested by the owner. It does not jump ahead of any Blocker in a way that matters, and it takes no migration. ISO and Wave ordering are unaffected.
- **CI is unchanged.** On a free runner the probe returns 4284 and 4285. The `RUNNER_TEMP` path is byte-identical, and the `trap` exists only on the fallback path. No workflow file and no `security.expected.yml` change. The golden copy `run-npm-audit.expected.sh` changes in the same commit.
- **Conflicts.** I diffed every remote and local branch not merged into the base against `77d1654` for the five existing files in scope. The only branches that differ are old or already squash-merged ones (GAP-01, GAP-07, semgrep-*, phase-c/*, phase-d/*, phase-e/*). They differ only because they are behind the base, and none of them is in flight. The in-flight branches (GAP-11b, ISO-5, ADM-12e, GAP-RR-UPGRADE, D-001-triage, GAP-11c-deferred) touch none of these files. The plan touches no GAP-11b file.
- **Risk** is low. The change is test-only apart from one pinned security script whose CI path does not change.
- **Owner decisions.** None are needed. The ports stay in the owner's 42xx range, and the owner allowed the third review round ("Yes, one more round").

## Conditions for the developer

1. **Minor 1 (accepted, fix it).** The error message names the candidates that were actually tried (for example `No two free ports in <first>-<last>` or the list), not a fixed `4284-4299`. The test keeps `/No two free ports/`.
2. **Minor 2 (accepted as written).** Keep the "skips a held port" assertion exact (`[Q, R]`). If it ever flakes, report it; do not widen the assertion.
3. **Test first.** Commit the failing tests (free-ports.test.ts and the RUNNER_TEMP-unset test in gate.test.mjs) before the fix. Record the red run on Git Bash in `implementation.md`. The Ubuntu red run comes from the Security job once CI runs; until then, list it as open.
4. `run-npm-audit.sh` and `run-npm-audit.expected.sh` stay byte-identical in every commit that touches them (`diff` prints nothing).
5. Do not touch GAP-11b's files, any workflow, `website/tools/screenshot-parity/*.mjs`, or the out-of-scope port defaults.
6. Use ports in 42xx only (apart from the helper tests' ephemeral `listen(0)` ports on 127.0.0.1). Stop only the processes you started, including the 4284 listener used in the proof. Remove any temporary `console.info` before you commit.
7. Commit subjects and trailers follow B-4. Do not push and do not open a pull request; the pipeline stops for the owner after gate 2.

Verdict: APPROVED
