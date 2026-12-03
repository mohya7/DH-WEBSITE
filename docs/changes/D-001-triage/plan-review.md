# D-001-triage: plan review

## Round 1

Reviewer: plan-reviewer agent, 2026-12-02. Plan reviewed: `plan.md`, Round 0.
Base checked: `6e2857b` in `D:\work\DigitalHub\dh-platform-claude-d001`.

### Findings

**1. Major. Section 5 (Test plan) and section 11 (row "Local and CI counts equal
run 45011091504").** The plan expects a local Windows run of
`npm run compare:screenshots` to give "the same 85/125/4/2/18 counts as run
45011091504". That run was on `ubuntu-24.04` (`ci.yml`, job "Screenshot parity",
`runs-on: ubuntu-24.04`). With `maxDifferentPixels: 0` and
`pixelmatchThreshold: 0`, font rasterisation and installed fonts differ between
Windows and Ubuntu, so the local counts will almost certainly not match. As
written, the criterion cannot pass, or the developer will be tempted to explain
away a mismatch. What would satisfy me: make the CI labelled run on the PR the
proof of "verdicts unchanged" (same counts, per status, as 45011091504, with any
change explained by capture). Use the local run only to show that the new
messages appear for the T1 URLs (`did not load on the old page: .../assets/uploads/...`),
and do not compare its counts.

**2. Minor. Section 5, location of the tests.** There is no "`compareImages`
describe block". The tests for `compareImages` are in
`describe("screenshot parity: images", ...)` in `website/test/screenshot-parity.test.ts`,
at line 190. Name that block.

**3. Minor. Section 10, the empty-src case.** The risk says "the developer adds
a case with an empty src", but section 5 does not name that test or say what
message it expects. P-4 asks for tests to be named precisely. What would satisfy
me: a named test 4, for example `names the side without a url when the src is empty`,
with the exact expected text. One way to write it is
`image N (element) did not load on the old page`, with no trailing colon.

**4. Minor. Section 5, test 3.** Test 3 (`problems.length === 1`) already passes
today, because the current code pushes exactly one problem for a one-sided
image in the same box. That is fine for a guard test, but the plan should say it
is a regression guard and not part of the failing-first set. Tests 1 and 2 do
fail today: the current text is `loaded on only one side` (`diff.mjs:102`).

**5. Minor. Section 3, `triage.md` reproducibility.** The record is "generated once
from `results.json`" of an artifact that will expire (188 MB). Record the
artifact's retention date and the exact command or script used to extract the
rows. Do not commit the script into the tool tree. Then a later slice can tell
whether the rows match the run.

**6. Minor. Section 1 and section 9, the run that D-001 names.** D-001 names run
44538086421 (126 differing captures). The plan triages run 45011091504
(125 differing, plus 4 errors and 2 unstable). That is the better choice
because it is newer and includes GAP-05's register. Still, D-001f's closing
note should say that the triage was done on the later run, so the deferred
item's follow-up text is visibly satisfied.

**7. Minor. Section 9, O-1 option (a).** The question says that register
entries hiding the `img` would settle T1. The plan does not show that hiding an
element through the register also removes it from the `compareImages` pairing.
If it does not, the "loaded on only one side" problem stays, and option (a)
would not close the captures. Check this before putting O-1 to the owner, and
say in the question what (a) actually achieves.

### Checked and sound

- Done-when text: the refinement plan lines 69 and 155 are quoted word for word.
  The plan says plainly that D-001a closes none of them on its own, and the gate
  is moved to D-001f.
- Current state: `diff.mjs:80-107` `compareImages` and its one-sided message,
  `capture.mjs` stores `src` (lines 512 and 531), and `HIDEABLE_TAGS` excludes
  containers. The CI step, ports 4392/4393 and the three browsers match
  `ci.yml`. The register has five entries, so D-001's "no approved entries" is
  out of date, as the plan says.
- Scope (B-8): one topic, a diagnostic message plus a triage record. No
  workflow, threshold, mask, register, capture or CSS change. No files of
  PRs #83 or #84 are touched.
- Quality gates (P-6): no tolerance change, no mask, no register entry, and the
  verdict is unchanged. The rejected alternatives are real ones, and each is
  rejected for the right reason.
- Owner decisions: O-1 to O-5 are listed as BLOCKED ON OWNER for the later
  slices and are not assumed. O-1(b) correctly leaves changes to
  `feature/interviewer-portal` to the owner. O-5 is the fallback before the
  2026-12-14 expiry. D-001a needs no owner decision.
- Security: none. There is no route, secret, dependency or migration, and the
  printed URLs are local servers.
- Rollback: reverting the PR is sufficient for a message string and a docs
  record.
- Split: the landing order and dependencies hold together, and D-001c is
  parallel-safe with D-001b.

Round 1 verdict: CHANGES NEEDED.

## Round 2

Reviewer: plan-reviewer agent, 2026-12-02. Plan reviewed: `plan.md` after the
round-1 revision. The revision log covers every round-1 finding.

### Round-1 findings

- Major 1 (local vs CI counts): resolved. The labelled CI run is now the proof
  that verdicts are unchanged (85/125/4/2/18), and a different count is
  reported before any further change. The local run only shows the new
  messages.
- Minor 2 (describe block): resolved. The tests go in
  `describe("screenshot parity: images")` at line 190.
- Minor 3 (empty src): resolved. Test 3 is named and its exact expected text
  ends in `(no src)`.
- Minor 4 (guard test): resolved. Test 4 is labelled a regression guard.
- Minor 5 (provenance): resolved. `triage.md` records the artifact id, its
  expiry (2027-02-20) and the commands used.
- Minor 6 (run ids): resolved.
- Minor 7 (register vs a one-sided image): resolved as analysis, and D-001b
  proves it with a failing test first. I checked the reasoning against the
  code. `capture.mjs:506-508` skips any image that `shown()` rejects, and
  `shown()` (lines 495-499) rejects `visibility: hidden`. So an image the
  register hides is not paired by `compareImages`.

### New findings

**1. Minor. Section 10 (Risks) is stale.** It still says "the local run must
give identical counts" and "the developer adds a case with an empty src". Both
contradict the revised section 5. Align the risks with section 5: the labelled
CI run gives the counts, and test 3 covers the empty src.

**2. Minor. Section 11 (Coverage table) cites the wrong test numbers.** The row
"Verdict unchanged for a one-sided image (test 3)" should cite test 4. The row
"One-sided image names side and URL (tests 1-2)" is correct.

**3. Minor. Section 3 (Rejected) is stale.** "Add register entries now: ... none
is answered yet" is no longer true now that O-1 has been answered. The
rejection still holds for D-001a, because the entries belong to D-001b. Reword
it to say that.

### Owner answers

O-1, O-2 and O-3 are recorded verbatim, with the date and the channel, and each
is applied in a named slice (D-001b, D-001e2, D-001e). None of them is applied
in D-001a. O-2's "teach the tool" changes a gate's rules. D-001e2 already plans
a canary showing that any other page or section with a height change still
fails, which P-6 requires; that slice's own review must hold it to this. O-4 and
O-5 stay open, and the plan says so.

### Checked and sound in this round

- The scope of D-001a is unchanged: `diff.mjs`, its tests, and `triage.md`. No
  gate, register, mask, threshold or workflow changes.
- The failing-first tests 1 to 3 fail today against `diff.mjs:102`.
- The split now has seven slices. Each has a distinct file set, and it still
  lands before 2026-12-14, with O-5 as the fallback.

Verdict: APPROVED
