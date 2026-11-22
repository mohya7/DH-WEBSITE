# GAP-11d plan approval (gate 1)

Plan: `docs/changes/GAP-11d/plan.md` revision 0. Review: `plan-review.md` round 1, `Verdict: APPROVED`, with three Minors.

## Decision

Approved, with the conditions below.

## Reasons

- **Right change, right time.** It closes D-002 and D-003, which were recorded by GAP-11c-deferred (#80, now on the base at `aca11b0`). It tightens the existing Wave 1 GAP-11 gate and does not add a new one. No Blocker or ISO-ordering rule is affected.
- **Branch overlap.** `change/GAP-11b` (local, unmerged, not on origin) edits the same two files, `website/scripts/check-output.ts` and `website/test/output.test.ts`. That breaks the CLAUDE.md rule "Parallel changes must change different files". The owner chose to depart from it: "Run it all now" (2026-11-22, via the coordinator). The plan keeps the conflict small: it does not rename `scriptElements`, does not touch `hasSha384`, and adds a separate describe block. It also says how to resolve the conflict in either merge order. No other open branch touches these files.
- **Risk is low.** This is a check script only. `out/` must be identical to base, the build date stays unchanged, the register only shrinks, and there are no dependencies, routes or migrations.
- **Owner decisions.** The only one needed is quoted above. None is open.

## Conditions for the developer

1. Write the failing tests first and commit them before the fix. Record the failing run on `3b31f96` in `implementation.md` (tests 1-4 and 7 fail; 5, 6 and 8 pass).
2. Edit only what plan section 4 lists. Existing tests stay unchanged, and `SRI_BLOCKING_FROM` stays `2026-11-26`.
3. Show the `out/` identity between base and change with commands and output. Show that the "Script integrity" log line is unchanged.
4. Commit subjects start `GAP-11d:` and carry the B-4 trailers.
5. Do not merge or rebase onto `change/GAP-11b`. Whichever change lands second resolves the conflict as plan section 10 describes, and then reruns the full test plan.

## Reviewer's Minors

1. **Owner decision not recorded anywhere lasting.** Accepted as a condition: quote "Run it all now", with its date and the fact that it overrides D-002's "GAP-11d waits for GAP-11b", in `implementation.md` and in the PR description.
2. **Reporting window of about four days.** Accepted, and left as it is in the plan. This is the same gate with the same date. The developer adds one sentence to `implementation.md` saying the short window is deliberate and that the out/ identity check and the unchanged log line show nothing new is flagged.
3. **No limit on the test-7 timeout.** Accepted as a condition: the timeout ceiling is 60 s. If parse5 runs past it, stop and report to the architect. Do not raise it further, and do not drop the 20000 level.

Verdict: APPROVED
