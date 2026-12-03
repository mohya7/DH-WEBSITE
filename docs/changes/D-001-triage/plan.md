# D-001-triage: Triage the screenshot differences so the comparison can block by 14 Dec

Status: **Revised after plan review round 1.** D-001a waits on no owner
decision. O-1, O-2 and O-3 are answered (section 9); O-4 and O-5 stay open.

Architect: architect agent, 2026-12-02. Worktree
`D:\work\DigitalHub\dh-platform-claude-d001`, branch `change/D-001-triage`, cut
from `origin/rebuild/dotnet-platform` at `6e2857b` (GAP-05, #82).

## 1. Item

- **Closes (over the whole split):** the follow-up work of D-001
  (`docs/deferred-items.md`, lines 21-41): "triage the 126 differing captures of
  run 44538086421 into fixes or approved register entries, then make the step
  block." Expiry 2026-12-14. Follow-up owner "The /change pipeline"; "the owner
  approves each acceptance".
- **Track:** G1, Wave 1 (gates). Source item GAP-05.
- **Done when** (refinement plan, line 155, GAP-05): "`continue-on-error` is gone
  from the section comparison, which reports 0 failures; the screenshot step
  blocks or has a D-NNN entry". Register row (line 69): "Both comparisons block,
  or the screenshot one has a recorded exception; 0 unaccepted differences".
- **This plan's slice (D-001a)** closes none of that by itself. It records the
  triage and makes the report say which side of a one-sided image failed and
  why, which slices 2 to 6 depend on.

Owner's request (via the orchestrator): "Yes, run the triage".

## 2. Current state

Files read: `docs/changes/README.md`, `docs/deferred-items.md`,
`docs/changes/GAP-05/*` (plan, review, approvals, implementation, test report),
`website/tools/screenshot-parity/{diff,capture,measure,compare}.mjs`,
`accepted-differences.json`, `masks.json`, `threshold.json`,
`.github/workflows/ci.yml` lines 317-440, `website/test/screenshot-parity.test.ts`.
`AGENTS.md`, `ENGINEERING_STANDARDS.md`, `docs/PROJECT_PROFILE.md` and the
refinement plan exist and were consulted for the track and the Done-when text.

**The gate.** `.github/workflows/ci.yml:423-433`, step "Compare screenshots",
`continue-on-error: true`, runs `npm run compare:screenshots`
(`node tools/screenshot-parity/compare.mjs`) over chromium, firefox, webkit at
1440, 768, 390. `threshold.json`: `maxDifferentPixels: 0`, `pixelmatchThreshold:
0`. The register (`accepted-differences.json`) now holds five entries
(footer-company-column-links, footer-main-email, footer-copyright-build-year,
article-footer-service-labels, contact-section-email), all text-level, all from
the marketing-lead section register. D-001's justification line ("no approved
entries") is out of date since GAP-05; slice 6 corrects it.

**The tool's limits that matter for triage** (`diff.mjs`):
- "A whole capture can never be accepted" (register description).
- Selectors may only end on `HIDEABLE_TAGS` (a, span, p, li, ..., img, svg,
  h1-h6) and never on a container (`diff.mjs` ~line 125-130). So a difference that
  changes the page height (a "size" mismatch) **cannot be accepted through the
  register at all**: it must be fixed, or the tool's rules changed by the owner.
- `compareImages` (`diff.mjs:80-107`) reports "image N (...) loaded on only one
  side" when `aspect` is null on exactly one side. `capture.mjs:409-415`
  resolves an image `error` as loaded, so a 404 image ends with
  `naturalWidth 0`, `aspect null`. The message does not say which side or which
  URL.

**The run.** `gh run view 45011091504 --log --job 137173559700`, step "Compare
screenshots" (labelled run on PR #82, 2026-11-22), and the `screenshot-parity`
artifact (`results.json`, 188 MB with captures). 26 page pairs x 9 = 234 captures:

| Status | Count |
| --- | --- |
| match | 85 |
| differs | 125 |
| error | 4 |
| unstable | 2 |
| absent-accepted | 18 (the two removed blogs) |

Log tail: `Report: .../reports/screenshot-parity/report.html` then
`##[error]Process completed with exit code 1.` (swallowed by continue-on-error).

Non-matching captures by page (from `results.json`):

| Page (new) | differs | error/unstable |
| --- | --- | --- |
| `/` | 8 (all size) | 1 error (chromium 1440, size, 64 problems, old page never stable) |
| `/about` | 9 | |
| `/blogs` | | 1 error (chromium 1440: old page never gave two identical captures) |
| `/careers` | 8 (size) | 1 unstable (chromium 390) |
| `/careers/apply` | 9 (size) | |
| `/contact` | 9 (size) | |
| `/news` | 9 (size) | |
| `/partners` | 8 | 1 unstable (chromium 390) |
| `/partners/{efinance,huawei,microsoft,nexthink,vodafone}` | 45 | |
| `/services/ai-automation` | 5 | |
| `/services/data-analytics` | 4 | |
| `/services/enterprise-software` | 6 | 1 error (chromium 390, both pages never stable) |
| `/services/outsourcing` | 5 | 1 error (chromium 390, both pages never stable) |

## 2a. Triage: the 131 non-matching captures by cause

Each group names its evidence and its disposition. "Fix" = a slice changes the
new site; "Owner" = only an owner answer can close it; "Tool" = the comparison
itself, never loosened silently.

**T1. Broken images on the reference side (Owner + Tool). About 50 captures,
including all 31 "differs (0 pixels)".** The old branch references upload files
that are not committed on `feature/interviewer-portal`. Read-only check
(`git cat-file -e feature/interviewer-portal:<path>` for every `<img src>`):

```
index.html MISSING assets/uploads/1786631216764-logos-for-website-02.webp
index.html MISSING assets/uploads/partner-efinance-logo-unified.webp
index.html MISSING assets/uploads/partner-microsoft-logo-unified.webp
index.html MISSING assets/uploads/partner-nexthink-logo-unified.webp
index.html MISSING assets/uploads/partner-vodafone-logo-unified.webp
partners/huawei.html MISSING assets/uploads/1786631216764-logos-for-website-02.webp
partners/huawei.html MISSING assets/uploads/partner-efinance-logo-unified.webp
partners/huawei.html MISSING assets/uploads/partner-microsoft-logo-unified.webp
partners/huawei.html MISSING assets/uploads/partner-nexthink-logo-unified.webp
services/enterprise-software.html MISSING assets/uploads/1786889009024-9449bae08994d066b8c890a06db1fa3e.webp
```

`git show feature/interviewer-portal:assets/uploads/partner-microsoft-logo-unified.webp`
answers "exists on disk, but not in 'feature/interviewer-portal'": the files live
only in the old working copy, untracked. CI checks the branch out, so the old
side 404s and the new side (media pipeline webp) loads. Example,
`/partners` chromium 1440: `differentPixels: 0`, problems "image 2..6 (img)
loaded on only one side". The pixels agree (images are flattened), only the
image check fails. Not a regression of the new site. Pages: `/partners` and the
five partner pages (all widths, chromium and firefox), `/` (`img.plogo-img`),
`/services/enterprise-software` (5 captures).

**T2. Partner detail hero at 390 (Fix candidate). 10 captures + webkit
variants.** chromium 390: efinance 16,065, huawei 85,596, microsoft 89,915,
nexthink 86,020, vodafone 81,891 px; firefox 390: 16,017 / 86,483 / 91,160 /
87,569 / 83,357. Problem e.g. huawei: "image 2 (img) box 111.3,525.2
300.0x120.0 is 51.4,536.8 287.2x120.0 on the new page". The diff image
(`chromium-390-partners-huawei-html-diff.png`) shows the whole hero band (back
link, tag, title, intro, logo panel) shifted; the rest of the page matches. Part
of this is caused by T1 (the old hero logo is a 404 with a broken-image box), so
T2 is re-measured after T1 is settled before anything is fixed. webkit 1440
(112-412 px, also `/partners` 224) and webkit 768 (600 px each) are the same
hero, smaller.

**T3. `/about` team carousel card width (Fix candidate). 9 captures.** chromium
1440 44,163 px; firefox 1440 43,000; chromium 768 35,024; firefox 768 34,119;
webkit 1440 13,313; webkit 768 5,137; 390: 3,126 / 2,683 / 2,582. Problem e.g.
"image 41 (img) box 436.0,3675.5 330.8x403.2 is 427.2,3675.5 322.0x403.2 on the
new page" for images 40-45 (team cards, `assets/team/*.webp`, all committed on
the old branch). Cards are 8.8 px narrower on the new page: a styling difference
in the team carousel (`website/design/css/about-page.css` or its component), a
likely real regression of the locked design.

**T4. Page-height mismatches (Fix or Owner; cannot be registered). 43
captures.** Measured heights (old vs new):
- `/contact` all 9: chromium 1440 1326 vs 1321 (5 px).
- `/news` all 9: chromium 1440 2217 vs 2211 (6 px).
- `/careers` 8 + 1 unstable: chromium 1440 2183 vs 2130 (footer logo moved 53.6 px).
- `/careers/apply` all 9: chromium 390 3139 vs 3015; "section#apply.careers-apply
  box 376.0x1169.7 is 376.0x1046.4". This is the apply form the owner accepted in
  GAP-05 (O-11 = (a) "accept the current form"). It cannot be registered: the
  difference is a section's height, and the register refuses containers and size
  changes.
- `/` 8 + 1 error: size mismatch plus T1 logos and `img.trust-item__logo` boxes
  2 px higher.

**T5. Services pages, small pixel counts (Fix candidate or Owner). 20
captures.** chromium 1440: ai-automation 26, enterprise-software 13, outsourcing
26, data-analytics 7,531; chromium 390: 11, 11; webkit 328-1,015 px; enterprise
software chromium 768 11,007, webkit 768 8,114, firefox 768/390 ~2,780;
outsourcing chromium 768 7,489. No image problems except T1 on
enterprise-software. Cause not yet known (text wrapping or one block); the 11-26
px cases look like a single glyph or border. Each needs its diff read in slice 4.

**Register check for T1 (review round 1).** Code reading: `capture.mjs:495-508`
collects an image only when `shown(img)`, which is false for an element with
`visibility: hidden`; the register hides its nodes that way (`capture.mjs:207`).
So an entry ending on the `img` removes that image from both sides' lists, and
`compareImages` never sees it: the one-sided problem clears, and the pairing by
document order stays aligned because the same image goes on both sides. No
tool change is expected for O-1 (a). This is a reading, not a run: D-001b
proves it first with a failing browser test in
`website/test/screenshot-parity-browser.test.ts` (an `img` with a 404 src on
the old side, loaded on the new side, an entry hiding it: verdict `match`). If
that test shows otherwise, D-001b adds the tool change, still within (a), and
says so; the answer is not changed.

**T6. Instability (Tool). 6 captures.** `/blogs` chromium 1440 and `/` chromium
1440: "the old page never gave two identical captures"; enterprise-software and
outsourcing chromium 390: both sides never stable; `/careers`, `/partners`
chromium 390: unstable. A capture that never settles is reported, never
tolerated. Investigate after T1 (broken images can shift layout late).

Nothing found is "rendering noise" that a tolerance would cure, and no
tolerance change is proposed anywhere in this split.

## 3. Design

**The split (B-8), in landing order, all before 2026-12-14:**

| Slice | Change | Closes | Waits on |
| --- | --- | --- | --- |
| D-001a (this plan) | Triage record + the report names the side and URL of a one-sided image | diagnostics for T1-T6 | nothing |
| D-001b | Register entries hiding only the six missing reference images on their pages (T1), proven by a browser test first | ~50 captures | O-1 answered (a) |
| D-001c | `/about` team carousel width (T3) | 9 | nothing (fix to the locked design) |
| D-001d | Partner hero (T2) and services (T5), re-measured after D-001b | ~35 | O-4 for any that are not fixed |
| D-001e | Fix the height regressions on `/contact`, `/news`, `/careers` and `/` against the locked design (T4) | 34 | O-3 answered: fix them |
| D-001e2 | Teach the tool a scoped acceptance for the height of `section#apply` on `/careers/apply` only, quoting O-11; a canary proves any other page or section with a height change still fails | 9 | O-2 answered: teach the tool |
| D-001f | Instability (T6); remove `continue-on-error` from "Compare screenshots"; close D-001 | the gate | all above, or O-5 |

D-001c can run in parallel with D-001b (different files). If by 2026-12-10 a
labelled run still has unaccepted differences, the pipeline asks O-5 rather than
loosen anything.

**D-001a design.** Two parts, one topic (making the triage evidence exact):

1. `docs/changes/D-001-triage/triage.md`: the table of section 2a, one row per
   non-matching capture (browser, width, page, status, pixels or old/new
   height, problems, group T1-T6), generated once from `results.json` of run
   45011091504 and committed as a record. It states: the artifact
   (`screenshot-parity`, id 14751977020) expires 2027-02-20T10:10:10Z
   (`gh api repos/{owner}/{repo}/actions/artifacts/14751977020 --jq .expires_at`);
   the commands used, `gh run download 45011091504 -n screenshot-parity -D
   <scratch>` and a `node -e` script that prints, for each entry of
   `results.json` `.results` whose status is not `match` or `absent-accepted`:
   browser, width, new, status, `sizeMismatch ? imageHeight vs otherHeight :
   differentPixels`, and `problems`; and that D-001 cites run 44538086421
   (2026-11-19, 126 differing) while this triage uses the later labelled run
   45011091504 (2026-11-22, PR #82, 125 differing, after the GAP-05 register
   entries). D-001f's closing note names the run it closes on.
2. `diff.mjs` `compareImages`: when `aspect` is null on one side, say which side
   and the URL: `image N (element) did not load on the old page: <oldSrc>` or
   `... on the new page: <newSrc>`, with `(no src)` when the src is empty. The verdict is unchanged (still a problem).
   `capture.mjs` already stores `src`; no capture change.

**Rejected:**
- Raise `maxDifferentPixels` or `pixelmatchThreshold`: loosens the gate (P-6), and
  no group is noise.
- Mask the partner logos in `masks.json`: masks are for content that cannot
  settle, not for broken references; it would also hide real logo regressions.
- Add register entries now: every acceptance is the owner's (D-001); none is
  answered yet.
- Treat a 404 image as "not loaded" in `capture.mjs` and skip it: hides a missing
  image on the new side too.
- Copy the missing upload files into the CI old-site checkout from the local
  working copy: the reference is the branch, read-only; that is O-1's call.

## 4. Scope

D-001a changes:
- `website/tools/screenshot-parity/diff.mjs`: the one-sided message in
  `compareImages` names the side and src.
- `website/tools/screenshot-parity/diff.d.mts`: only if the type of a result
  changes (it should not).
- `website/test/screenshot-parity.test.ts`: the new tests (section 5).
- `docs/changes/D-001-triage/triage.md`: the full capture list.

Out of scope: `ci.yml` (D-001f), `threshold.json`, `masks.json`,
`accepted-differences.json`, `capture.mjs`, `measure.mjs`, any site CSS or
component, `docs/deferred-items.md` (D-001f). Files of open PRs #83
(`api/**/Log*`, `ConsoleLogSink*`, `Program.cs`) and #84
(`UserRoleConcurrencyTests.cs`) are not touched.

## 5. Test plan

Failing first, in `website/test/screenshot-parity.test.ts`, inside
`describe("screenshot parity: images")` (line 190):

1. `names the old side and its url when only the old image failed`: old image
   `aspect: null, src: "http://127.0.0.1:4392/assets/uploads/x.webp"`, new
   image loaded with the same box; expects exactly one problem matching
   `/did not load on the old page: http:\/\/127\.0\.0\.1:4392\/assets\/uploads\/x\.webp/`.
   Fails today: the message is "loaded on only one side".
2. `names the new side and its url when only the new image failed`: mirror.
3. `names the element when the failed image has no src`: old image
   `aspect: null, src: ""`, element `div.hero`, new loaded, same box; expects
   exactly `image 1 (div.hero) did not load on the old page: (no src)`. Fails
   today.

Regression guard (passes before and after; not failing-first):
4. `a one-sided image is still a problem`: `problems.length === 1` in cases 1-3,
   so the change cannot weaken the verdict.

Afterwards, from `website/`:
- `npm test` (vitest, includes screenshot-parity and guard tests)
- `npx tsc --noEmit`
- `npm run lint`
- `npm run build` then `npm run compare:sections` (must stay 0 failures)
- `npm run compare:screenshots` locally on ports 4292/4293
  (`SCREENSHOT_PORT=4292 SCREENSHOT_CANDIDATE_PORT=4293`), old root a read-only
  export (`git archive feature/interviewer-portal`) of the reference into the
  scratch directory. Local Windows counts are not expected to equal CI's (zero
  tolerance; fonts differ from ubuntu). The local run only shows that the T1
  images now read `did not load on the old page: .../assets/uploads/...`.
- Proof that verdicts are unchanged: the PR is labelled `screenshots`, and the CI
  job "Screenshot parity" must report 85 match, 125 differs, 4 error, 2
  unstable, 18 absent-accepted, as run 45011091504 did. Any other count is
  reported to the coordinator before anything else is changed.

Track checklist (G1, Waves 1-3): one gate per PR (this PR changes no gate's
blocking); no canary weakened (the guard tests in
`screenshot-parity-guard.test.ts` and the browser register tests stay green);
actions stay SHA-pinned (no workflow change); baselines only shrink (no register,
mask or threshold change).

## 6. Security impact

None. A message string in a CI-only tool and a docs record. No route, policy,
login, secret or dependency. URLs printed are the local 127.0.0.1 servers.

## 7. Migrations

None.

## 8. Rollback

Revert the pull request.

## 9. Owner decisions needed

None for D-001a. The later slices are **BLOCKED ON OWNER** on these, grouped
for batch answers:

Answered 2026-12-02, via the orchestrator (verbatim; they govern later slices,
not D-001a):

- **O-1:** "(a) Register entries (Recommended)": register entries hiding only
  those six images; the rest of each page must still match. Applied in D-001b.
  Section 2a records why no tool change is expected and what D-001b does if its
  first test shows one is needed (still within (a)).
- **O-2:** "Teach the tool (Recommended)": a scoped acceptance for that one
  section's height, quoting O-11; every other page must still match exactly.
  Applied in D-001e2.
- **O-3:** "None intended, fix them": `/contact`, `/news`, `/careers` and home
  height differences are regressions to fix against the locked design. Applied
  in D-001e.

The questions as they were asked:

- **O-1 (batch T1, about 50 captures).** The reference branch
  `feature/interviewer-portal` references six upload files it does not contain
  (listed in section 2a; e.g. `assets/uploads/partner-microsoft-logo-unified.webp`),
  so on CI they 404 on the old side while the new site shows the logos. Pages:
  `/partners`, the five partner pages, `/`, `/services/enterprise-software`, all
  three browsers and widths. Which do you choose: (a) register entries hiding
  only those `img` elements on those pages (the pixels already match; only the
  image check differs), (b) you commit the six files to
  `feature/interviewer-portal` yourself (agents may not change that branch), or
  (c) something else?
- **O-2 (T4, 9 captures).** `/careers/apply` is taller on the old page
  (chromium 390: 3139 vs 3015 px; section#apply 1169.7 vs 1046.4 px tall), the
  form you accepted in O-11. The register cannot accept a height change. Do you
  approve changing the screenshot tool so that an owner-approved entry may cover
  `section#apply` on `/careers/apply` only, or should the comparison exclude
  `/careers/apply` as a recorded exception with an expiry?
- **O-3 (T4, 34 captures).** Small height differences: `/contact` 1326 vs 1321
  (5 px), `/news` 2217 vs 2211 (6 px), `/careers` 2183 vs 2130 (53 px), `/` (all
  but one capture). The pipeline will fix these to match the reference unless
  you say a specific one is intended. Is any of them intended?
Still open:

- **O-4 (T2/T5, after D-001b and D-001c).** Any partner-hero or services
  difference that remains and is a content change rather than a styling one will
  be put to you page by page with its numbers. No question yet.
- **O-5 (fallback).** If on 2026-12-10 a labelled run still shows unaccepted
  differences: renew D-001 with a new expiry, or let the step block and the
  labelled PRs fail until fixed?

## 10. Risks

- The new message changes text the report or tests match on: the guard and
  browser tests are run, and the local run must give identical counts.
- `oldSrc`/`newSrc` may be empty for CSS background images (`capture.mjs:530`):
  the message falls back to the element; test 1 uses an `img`, the developer adds
  a case with an empty src.
- The triage may be wrong about T2 being partly T1: D-001d re-measures before
  fixing.
- Time: six slices in twelve days. O-5 is the safety valve, asked in time.

## 11. Coverage table

| Item | Source | Status | Evidence |
| --- | --- | --- | --- |
| Triage of all 131 non-matching captures recorded by cause | D-001 follow-up work | Planned | |
| One-sided image names side and URL (tests 1-2) | this plan, section 3 | Planned | |
| Verdict unchanged for a one-sided image (test 3) | P-6 | Planned | |
| Labelled CI run on the PR gives 85/125/4/2/18, as run 45011091504 | P-6 | Planned | |
| Empty-src message (test 3) | this plan, section 5 | Planned | |
| Register hiding an img clears the one-sided problem | O-1 | Moved to D-001b | |
| Section comparison still 0 failures | GAP-05 Done when | Planned | |
| Owner questions O-1 to O-5 put to the owner | D-001 "owner approves each acceptance" | Planned | |
| Screenshot step blocks or D-001 renewed | GAP-05 Done when | Moved to D-001f | |

## 12. Revision log

- Round 0, 2026-12-02: first plan.
- Round 1, 2026-12-02 (`plan-review.md`, CHANGES NEEDED):
  - Major, local vs CI counts: dropped the local-count expectation; the labelled
    CI run is the proof of unchanged verdicts; the local run only shows the new
    messages (section 5).
  - Minor, describe block: tests go in `describe("screenshot parity: images")`, line 190.
  - Minor, empty src: test 3 named with its exact expected message.
  - Minor, guard test: now test 4, labelled a regression guard, not failing-first.
  - Minor, triage.md provenance: artifact expiry 2027-02-20 and the commands
    used are recorded (section 3).
  - Minor, run ids: triage.md notes 45011091504 vs D-001's 44538086421; D-001f
    names the run it closes on.
  - Minor, register vs one-sided image: checked by reading `capture.mjs:495-508`
    (hidden images are not collected); finding in section 2a; D-001b proves it
    with a failing test first.
  - Owner answers O-1, O-2, O-3 recorded verbatim (section 9); split updated
    (D-001b, D-001e, new D-001e2). O-4 and O-5 stay open.
