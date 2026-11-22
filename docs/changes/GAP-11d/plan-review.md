# GAP-11d plan review

## Round 1

Reviewed `docs/changes/GAP-11d/plan.md` revision 0 against HEAD `3b31f96`.

### Findings

1. **Minor — section 9 (owner decisions).** The owner's "Run it all now" overrides the CLAUDE.md rule "Parallel changes must change different files". The plan quotes it and dates it (2026-11-22, via the coordinator), but it is not recorded anywhere lasting, and the D-002 text says "GAP-11d waits for GAP-11b", which this decision overrides. To fix: quote the owner's decision in `implementation.md` and in the PR description, so that the departure from D-002's sequencing can be traced.
2. **Minor — section 5, track checklist.** The SVG case is a new kind of problem, and it reports for only about four days before `SRI_BLOCKING_FROM` (2026-11-26), not the usual seven. The plan's argument holds (same gate, and the build shows no new problems today). To fix: add one sentence saying the short reporting window was accepted on purpose, and that the out/ identity check plus the unchanged "Script integrity" log line prove nothing new is flagged.
3. **Minor — section 5, test 7.** "If parse5 is slow, raise this test's timeout" has no limit. To fix: name the timeout ceiling (for example 60 s). If parse5 runs past it, the developer reports back to the architect rather than raising the timeout further.

### Checked and sound

- Fit: D-002 and D-003 exist in `docs/deferred-items.md` (lines 21, 38). The follow-up text and the GAP-11 "Done when" are quoted correctly.
- Current state: `SRI_BLOCKING_FROM` is on line 332. `ParsedNode` has no namespace fields. The recursive `walk` matches lines 337-351. `checkScriptIntegrity` reads only `src`. All verified.
- Design: the stack order (push `content`, then children in reverse) keeps today's visit order, children first and then template content. Choosing `href` over `xlink:href` by namespace correctly handles parse5's rewrite of the attribute name. Flagging an SVG script even when it carries integrity is correct, because SVG script does not implement SRI. The rejected alternatives are real ones.
- Scope: one topic, the existing script-integrity gate. The files exist. The plan deliberately avoids `hasSha384` and the rename, which GAP-11b owns. The owner accepted the overlap.
- Testability: tests 1-4 and 7 fail on base (D-002 and D-003 evidence from the GAP-11c test report). Tests 5, 6 and 8 guard against regressions. There are canary fixtures. The commands are exact, and the out/ identity check is specified.
- Quality gates: no date moved, no baseline loosened, and the register only loses entries.
- Security: no routes, secrets, dependencies or migrations.
- Rollback and risks: specific, including what happens to the conflict depending on which change merges first.

Verdict: APPROVED
