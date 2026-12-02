# D-001-triage: implementation (slice D-001a)

Developer: developer agent, 2026-12-02. Branch `change/D-001-triage`, base
`ff0ea47` (plan). Gate 1: `plan-approval.md`, `Verdict: APPROVED`, D-001a only.
Not pushed. The owner confirms the push, then the labelled CI run follows.

## What changed (plan section 4)

| File | Change |
| --- | --- |
| `website/tools/screenshot-parity/diff.mjs` | `compareImages`: when `aspect` is null on one side, the problem reads `image N (<element of the failed side>) did not load on the old\|new page: <src>`, or `(no src)` when the src is empty. It is still one problem, so the verdict does not change. |
| `website/test/screenshot-parity.test.ts` | Tests 1-4 in `describe("screenshot parity: images")`. |
| `docs/changes/D-001-triage/triage.md` | All 131 non-matching captures of run 45011091504, grouped T1-T6, with the artifact id and expiry, both run ids, the commands used, and the local-run finding. |
| `website/tools/screenshot-parity/diff.d.mts` | Not changed: no type changed. |

The extraction script was not committed (condition 5). `triage.md` describes it.
No register, mask, threshold, workflow, `capture.mjs` or site change.

## Commits

| SHA | Subject |
| --- | --- |
| `42e4cd2` | Add failing tests for naming the side of a one-sided image (red, tests 1-4) |
| `ea8ab99` | Name the side and url of an image that loaded on one side only (fix) |
| `8c550b9` | Record the triage of the 131 non-matching captures |
| (this commit) | Implementation record and the `/about` finding in `triage.md` |

## Conditions from plan-approval.md

1. Section 10's stale text: the local run is not expected to give CI's counts.
   The labelled CI run gives the counts (section 5). The empty-src case is test 3,
   not an added case. `plan.md` was not edited.
2. The coverage row "Verdict unchanged for a one-sided image" cites test 4.
3. No register entry was added. The entries belong to D-001b under O-1 (a).
4. Tests 1-3 were committed on their own (`42e4cd2`) and failed before
   `ea8ab99`. Test 4, the guard, went in the same commit and passed.
5. Scope was kept (table above).
6. `triage.md`: 131 rows, T1 31, T2 22, T3 9, T4 43, T5 20, T6 6. Artifact
   14751977020, expiry 2027-02-20T10:10:10Z, runs 45011091504 and 44538086421.
7. Ports 4292/4293. The reference was a `git archive origin/feature/interviewer-portal`
   export in the scratch directory, made read-only (`attrib +R`). DH-WEBSITE-main
   was not changed. No .NET build was involved. See the deviation note under the
   section comparison.
8. Labelled CI run: **PENDING**. It runs after the owner confirms the push.
   Expected: 85 / 125 / 4 / 2 / 18.
9. O-5 by 2026-12-10: the coordinator owns this. Recorded here.

## Commands (from `website/` unless stated)

| Command | Exit | Relevant output |
| --- | --- | --- |
| `npm ci` | 0 | |
| `npx vitest run test/screenshot-parity.test.ts -t "screenshot parity: images"` (before the fix) | 1 | `× names the old side ...`, `× names the new side ...`, `× names the element ...`: "expected 'image 1 (img.card) loaded on only one…' to match /did not load on the old page/"; `Tests 3 failed \| 4 passed` (test 4 and the 3 existing tests) |
| `npm test` (full vitest, before the fix) | 1 | 29 failed: the 3 red tests and 26 in `screenshot-parity-browser.test.ts` with `listen EADDRINUSE 127.0.0.1:4284`. That port is held by PID 4520, which this agent did not start and did not stop. The test hard-codes the port. |
| `npx vitest run --exclude test/screenshot-parity-browser.test.ts` (after the fix) | 0 | `Test Files 24 passed (24)`, `Tests 458 passed (458)` |
| `npx tsc --noEmit` | 0 | |
| `npm run lint` | 1 | `Missing script: "lint"`. The website has no lint script, so this is NOT RUN, and no CI job runs it either. |
| `npm run build` | 1 | Needs `CONTENT_SOURCE` and `PUBLIC_SITE_URL`. Rerun as in CI: |
| `CONTENT_SOURCE=snapshot PUBLIC_SITE_URL=https://digitalhub.com.eg npm run build` | 0 | `Build output checks passed.` |
| `npm run compare:sections` (default old root) | 0 | `104/119 sections match; 15 accepted; 0 failures`. **Deviation:** the tool's default old root is the DH-WEBSITE-main checkout, so this first run read that checkout (it reads files only and changed nothing). I then reran it against a scratch clone: |
| `git clone --depth 1 --branch feature/interviewer-portal <origin> <scratch>/refgit` (HEAD `eb05f06`); `SECTION_COMPARE_OLD=<scratch>/refgit npm run compare:sections` | 0 | `104/119 sections match; 15 accepted; 0 failures (including chrome).` (A plain export fails: the tool needs a git checkout on that branch.) |
| `SCREENSHOT_PORT=4292 SCREENSHOT_CANDIDATE_PORT=4293 SCREENSHOT_OLD_ROOT=<scratch>/ref npm run compare:screenshots` | 1 | `Could not launch webkit`: WebKit is not installed locally. Installing it would be a download, so I did not install it. |
| same, with `SCREENSHOT_BROWSERS=chromium` | 1 (non-matching captures, as expected) | 27 match, 39 differs, 5 error, 1 unstable, 6 absent-accepted (local Windows counts are not comparable with CI's). Every one-sided image now reads `did not load on the old page: http://127.0.0.1:4292/assets/uploads/...` (12 distinct files, listed in `triage.md`). No image failed on the new side. |
| `gh api .../artifacts/14751977020 --jq .expires_at` (repo root) | 0 | `2027-02-20T10:10:10Z`, `expired=false` |
| `gh run download 45011091504 -n screenshot-parity -D <scratch>/art` | 0 | `results.json`: error 4, differs 125, absent-accepted 18, match 85, unstable 2 |

NOT RUN:
- `screenshot-parity-browser.test.ts`: port 4284 is held by a process this
  agent did not start. CI covers it in the website job's `npm test`. The tester
  should run it when the port is free. The guard tests do not match on the
  changed message: I checked with grep, and "only one side" now appears in no
  tool or test.
- firefox and webkit locally: CI job "Screenshot parity" covers them.
- The labelled CI run (condition 8): pending the owner's push confirmation.

## Finding for the architect (does not block D-001a)

The new message showed that `/about` also has six old-side 404s
(`assets/uploads/...headsss-for-the-website-0[1-6].webp`). Plan section 2a
assumed `assets/team/*.webp`. T1 is therefore 12 missing files, while O-1 was
asked for six. This affects the scope of D-001b and D-001c, and perhaps the O-1
question. Details are in `triage.md`.

## Migrations

None.

## Coverage table

| Item | Source | Status | Evidence |
| --- | --- | --- | --- |
| Triage of all 131 non-matching captures recorded by cause | D-001 follow-up work | Done | `triage.md`, 131 rows, T1-T6 counts; `8c550b9` and this commit |
| One-sided image names side and URL (tests 1-2) | plan section 3 | Done | red in `42e4cd2`, green after `ea8ab99`; local run messages |
| Verdict unchanged for a one-sided image (test 4) | P-6 | Done | test 4 passes before and after; `problems.length === 1` |
| Labelled CI run on the PR gives 85/125/4/2/18, as run 45011091504 | P-6 | Pending | Runs after the owner confirms the push |
| Empty-src message (test 3) | plan section 5 | Done | test 3: exactly `image 1 (div.hero) did not load on the old page: (no src)` |
| Register hiding an img clears the one-sided problem | O-1 | Moved to D-001b | |
| Section comparison still 0 failures | GAP-05 Done when | Done | `104/119 ... 0 failures` against the scratch clone `eb05f06` |
| Owner questions O-1 to O-5 put to the owner | D-001 | Partly done | O-1 to O-3 answered (plan section 9); O-4 and O-5 open, coordinator's job; new T1 finding to be raised |
| Screenshot step blocks or D-001 renewed | GAP-05 Done when | Moved to D-001f | |

Status: READY FOR TEST
