# D-001-triage: plan approval (gate 1, slice D-001a)

Technical lead: tech-lead agent, 2026-12-02. Plan: `plan.md` as revised after
review round 1. Review: `plan-review.md`, Round 2, `Verdict: APPROVED`, with
three Minors. Base: `6e2857b` on `change/D-001-triage`.

## Decision

Approved for D-001a only. The slices after it (D-001b to D-001f) each need
their own plan, review and gate 1.

## Reasons

- **Right change, right time.** D-001 expires on 2026-12-14. GAP-05 (#82)
  merged the section comparison block and recorded the screenshot exception,
  so the next step in Wave 1 (G1, gates) is the triage. D-001a waits on no owner
  decision and unblocks every later slice. It changes no gate's blocking
  behaviour.
- **I checked the evidence myself.** `diff.mjs:101-102` gives the
  `loaded on only one side` message with no side or URL. `scores` already
  carries `oldSrc` and `newSrc`, so the fix needs no change to
  `capture.mjs`. `describe("screenshot parity: images"` is at
  `website/test/screenshot-parity.test.ts:190`. Tests 1 to 3 should fail before
  the fix.
- **No conflict with open branches.** The open PRs are #83 (`api/**` logging),
  #84 (`UserRoleConcurrencyTests.cs`), #85 (`website/package-lock.json`, GAP-FAST-URI
  records) and #60 (`studio/e2e/redirects.spec.ts`). None of them touches
  `website/tools/screenshot-parity/**`, `website/test/screenshot-parity.test.ts`
  or `docs/changes/D-001-triage/**`.
- **Risk is low.** The change is a message string and a docs record, with no
  threshold, mask, register or workflow change (P-6). Rollback is a revert.
  The labelled CI run proves that the verdicts are unchanged.
- **Owner decisions.** D-001a needs none. O-1, O-2 and O-3 are quoted
  verbatim and assigned to D-001b, D-001e2 and D-001e. O-4 and O-5 are listed
  as open and block only later slices.

## Schedule before 2026-12-14

The schedule can be met, but there is little slack. D-001b, D-001c and D-001e
already have their owner answers, and D-001c can run in parallel with D-001b.
D-001d depends on D-001b (re-measure) and may need O-4. D-001e2 is a gate-rule
change with its own canary, and its review is likely to take more than one
round. D-001f depends on all the others. With two merge slots and three PRs
already open (#83, #84, #85), each slice will wait for the owner to merge.
O-5 must go to the owner on 2026-12-10 at the latest, as the plan says, and
that date is a condition below.

## Conditions for the developer

1. **Fix Minor 1 (section 10) as you work.** The local run does not have to
   give the same counts as CI. The labelled CI run gives the counts (section 5
   governs). The empty-src case is test 3, not an added case. Record this in
   `implementation.md`. Do not edit `plan.md`.
2. **Fix Minor 2 (section 11).** The row "Verdict unchanged for a one-sided
   image" is proven by test 4, not test 3. Cite test 4 in the coverage table of
   `implementation.md`.
3. **Note Minor 3 (section 3).** The rejection "Add register entries now" holds
   for D-001a because the entries belong to D-001b under O-1 (a). It is no
   longer true that no owner answer exists. Do not add any register entry in
   this slice.
4. **Commit the failing tests first.** Commit tests 1 to 3 on their own, and
   show that they fail, before the commit that changes `diff.mjs`. Test 4 is a
   guard and may go in either commit.
5. **Keep to the scope.** Change only `diff.mjs`, `screenshot-parity.test.ts`
   and `docs/changes/D-001-triage/triage.md`, plus `diff.d.mts` only if a type
   changes. Do not commit the extraction script. Record the command in
   `triage.md`.
6. **`triage.md` lists all 131 non-matching captures**, each assigned to a group
   from T1 to T6. Record the artifact id 14751977020, its expiry and both run ids.
7. **Use ports 4292 and 4293 for the local run, and keep the reference export
   read-only.** Never open or change DH-WEBSITE-main. Run the tests in Release
   wherever a .NET build is involved.
8. **The labelled CI run must show 85 / 125 / 4 / 2 / 18.** If it shows any
   other counts, stop and report them before changing anything. This is a
   Definition of Done item for gate 2.
9. **Ask O-5 by 2026-12-10** if a labelled run still shows unaccepted
   differences then. The coordinator owns this, and it is recorded here so it
   is not missed.

## Reviewer Minors accepted

Round 2 Minors 1, 2 and 3 are stale text that does not change the design. I
accept leaving them in `plan.md`. Conditions 1 to 3 above handle them in the
developer's records.

Verdict: APPROVED
