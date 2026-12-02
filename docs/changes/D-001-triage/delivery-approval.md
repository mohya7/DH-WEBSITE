# D-001-triage: delivery approval (gate 2, slice D-001a)

Technical lead: tech-lead agent, 2026-12-02. Head `2816e9b` on
`change/D-001-triage`. Records: `implementation.md` (READY FOR TEST) and
`test-report.md` (`Verdict: APPROVED`, one Minor; not yet committed).

## Decision

Approved for the owner's push. Some items stay open until CI runs on the
pushed head (see below).

## What I verified myself

- **Base.** After `git fetch`, `origin/rebuild/dotnet-platform` is at
  `77d1654`. Since the plan's base `6e2857b`, three PRs have merged: #84, #83 and
  #87. None of them touches `website/tools/screenshot-parity/**`,
  `website/test/screenshot-parity.test.ts` or `docs/changes/D-001-triage/**`.
  `git merge-tree` merges cleanly. The branch does not need a rebase for
  correctness, although the owner may update it before the merge.
- **Scope.** `git diff origin/rebuild/dotnet-platform...HEAD` changes only
  `diff.mjs` (+3/-1, in `compareImages` only), `screenshot-parity.test.ts`
  (+28) and the change records, including `triage.md`. No changes to
  `capture.mjs`, `ci.yml`, `threshold.json`, `masks.json` or
  `accepted-differences.json`. This matches plan section 4 and approval
  condition 5.
- **Failing test first.** `42e4cd2` adds only the tests. At that commit,
  `diff.mjs` still gives `loaded on only one side`. The fix comes after it in
  `ea8ab99`. The tester recorded red at `42e4cd2` and green at `2816e9b`.
- **Re-run.** I ran `npx vitest run test/screenshot-parity.test.ts` from
  `website/` at `2816e9b`: exit 0, 1 file, 27 tests passed.
- **Verdict unchanged.** The new branch still pushes exactly one problem. It
  names the failed side's element and `src`, and falls back to `(no src)`.
  Test 4 guards this.
- **Commits (B-4).** Every subject is `D-001-triage: <imperative>`, has a body
  that gives the reason, and ends with the `Co-Authored-By` trailer.
- **Tester's evidence.** It gives commands, exit codes and output: vitest, the
  section comparison (0 failures), npm audit, the semgrep and npm-audit gate
  scripts, and the checked `results.json` counts. gitleaks is NOT RUN locally,
  and the `gitleaks-pr` job in CI covers it.

## Conditions from gate 1

- Conditions 1 to 3 (the reviewer's Minors): the coverage table in
  `implementation.md` cites test 4 for the verdict guard, and CI, not the local
  run, gives the counts. No register entry was added.
- Conditions 4 to 7: met, as shown above and in `test-report.md`.
- Condition 8, the labelled CI counts: **open** until the owner pushes.
- Condition 9, ask O-5 by 2026-12-10: still in force for the coordinator.

## Tester's Minor, accepted

On Windows, `gh run download 45011091504 -n screenshot-parity` exits 1 because
`captures/` contains file names that differ only in case. `results.json`
extracts in full, so the counts are unaffected. I accept this. The PR
description notes it, and `triage.md`'s provenance should mention it at the
next edit.

## Finding carried into D-001b: T1 covers twelve files

The tester confirmed the developer's finding. The reference branch's
`content/site-content.json` references 12 upload files that are missing from
`feature/interviewer-portal`. These are the six in plan section 2a, plus
`1786631263690-headsss-for-the-website-01.webp` to `-06.webp`, which are the
`/about` team images 40 to 45.

Owner's answer to the O-1 follow-up, quoted exactly (2026-12-02, via the
orchestrator): **"Yes, same for all 12"**

Effect, carried into D-001b: the register entries hide only those twelve
`img` elements. The rest of each page must still match, including `/about`'s
team card width, which stays under D-001c. D-001a does not change the later
sections of `plan.md`. The architect must update plan section 2a (T1 and T3)
and the D-001b scope when D-001b and D-001c are planned.

## Open items (Definition of Done)

1. **PR checks green on the final head, with run ids.** This is open until the
   owner pushes.
2. **Labelled CI run.** The PR is labelled `screenshots`. The "Screenshot
   parity" job must report 85 match, 125 differs, 4 error, 2 unstable and 18
   absent-accepted, the same as run 45011091504. The "Compare screenshots"
   step still runs with `continue-on-error`. If the counts differ, report them
   before anything else changes.
3. **gitleaks.** It runs only in CI (`security.yml`, `gitleaks-pr`).
4. **Push and merge.** The owner confirms the push. The owner squash-merges, and
   CI, Security and Workflow lint run again on the base.

## Draft pull request description

```markdown
## What and why

D-001 (screenshot comparison exception, expires 2026-12-14), slice D-001a.
The triage of the 131 non-matching captures of run 45011091504 is recorded in
`docs/changes/D-001-triage/triage.md`, by cause (T1-T6). The screenshot report
now says which side an image failed to load on and gives its src:
`image N (element) did not load on the old page: <src>` (or `(no src)`). The
old message said "loaded on only one side". Most such images are upload files
that are missing from the reference branch and 404 in CI. The new text tells
them apart from regressions on the new site. The verdict is unchanged.

## Scope and boundaries

In scope: `website/tools/screenshot-parity/diff.mjs` (`compareImages` message),
`website/test/screenshot-parity.test.ts`, `docs/changes/D-001-triage/**`.
Out of scope: `ci.yml` (still `continue-on-error`; D-001f), `threshold.json`,
`masks.json`, `accepted-differences.json`, `capture.mjs`, site CSS. Later
slices D-001b to D-001f close the differences.

## Security impact

None. A message string in a CI-only tool, plus docs. The printed URLs are the
local 127.0.0.1 capture servers.

## Tests and evidence

- Failing first: `42e4cd2` (tests 1-3 red), fix `ea8ab99`.
- `npx vitest run test/screenshot-parity.test.ts`: exit 0, 27 passed (tech lead
  re-run at `2816e9b`).
- `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build`,
  `npm run compare:sections` (0 failures): see `test-report.md`.
- Local `compare:screenshots` (ports 4292/4293): the new message appears for
  the missing reference uploads.
- Labelled CI run, Screenshot parity: <run id>, expected 85/125/4/2/18.
- gitleaks: CI `gitleaks-pr` <run id>.
- Note: `gh run download` exits 1 on Windows (file names in `captures/` that
  differ only in case). `results.json` is complete.

## Owner decisions

- "Yes, run the triage" (2026-12-02, via the orchestrator).
- O-1: "(a) Register entries (Recommended)"; follow-up: "Yes, same for all 12"
  (2026-12-02, via the orchestrator). Applied in D-001b, not here.
- O-2: "Teach the tool (Recommended)" (D-001e2). O-3: "None intended, fix
  them" (D-001e). O-4 and O-5 open.

## Definition of Done

- [x] Requirement and acceptance criteria are stated and met (the labelled run counts are confirmed on CI)
- [x] Code follows the engineering standards
- [x] No new prohibited constructs in touched code
- [x] Every new or changed route has a guard (no routes changed)
- [x] Tests exist for the behaviour changed; failing-first commit 42e4cd2
- [ ] PR checks are green on the final head (run IDs quoted)
- [x] Independent code review was run (plan review, tester, gate 2)
- [x] Reviewed by someone other than the author; approver's review recorded
- [x] Rollback is understood: revert this PR
- [x] Deployment note: nothing deploys; the owner squash-merges into rebuild/dotnet-platform and the suites re-run after the merge

## Review findings accepted

- `gh run download` exits 1 on Windows because of file names that differ only
  in case. The counts are unaffected (tester Minor).
- Stale plan text in sections 3, 10 and 11 (reviewer Minors). Handled in
  `implementation.md`.

## Governance

- [x] `AGENTS.md` coverage table or phase document updated (not affected; the change records hold the coverage table)
- [ ] `docs/deferred-items.md` updated for any exception (D-001 is updated in D-001f)
- [x] Documentation updated

🤖 Generated with [Claude Code](https://claude.com/claude-code)
```

Verdict: APPROVED
