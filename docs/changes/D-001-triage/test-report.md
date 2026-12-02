# D-001-triage: test report (slice D-001a)

Tester: tester agent, 2026-12-02. I did not build this change.

## Round 1

Commit tested: `2816e9b` (head of `change/D-001-triage`), on a detached worktree
`D:\work\DigitalHub\dh-platform-claude-d001-test` (removed afterwards). Red-test
commit: `42e4cd2`. Reference: a scratch `git clone --depth 1 --branch
feature/interviewer-portal` of origin (HEAD `eb05f06`). DH-WEBSITE-main was not
opened. No database, no .NET build and no server were used. Commands run from
`website/` unless stated.

### Red first

| Command | Commit | Exit | Output |
| --- | --- | --- | --- |
| `npm ci` | `42e4cd2` | 0 | |
| `npx vitest run test/screenshot-parity.test.ts -t "screenshot parity: images"` | `42e4cd2` | 1 | `× names the old side and its url when only the old image failed`, `× names the new side ...`, `× names the element when the failed image has no src`; `AssertionError: expected 'image 1 (img.card) loaded on only one…' to match /did not load on the old page: http:\…/`; `Tests 3 failed \| 4 passed \| 20 skipped (27)` (test 4, the guard, passes) |
| `npx vitest run test/screenshot-parity.test.ts` | `2816e9b` | 0 | `Tests 27 passed (27)` |

The tests fail for the reason the plan gives: the old message has no side or URL.
`git diff ff0ea47 2816e9b --stat` shows only `diff.mjs` (+3/-1),
`screenshot-parity.test.ts` and the two docs, as condition 5 requires.

### Test plan

| Command | Exit | Output |
| --- | --- | --- |
| `npx vitest run --exclude test/screenshot-parity-browser.test.ts` | 0 | `Test Files 24 passed (24)`, `Tests 458 passed (458)` |
| `npm run typecheck` | 0 | |
| `CONTENT_SOURCE=snapshot PUBLIC_SITE_URL=https://digitalhub.com.eg npm run build` | 0 | `Build output checks passed.` |
| `npm run design:check` | 0 | `All 25 files match: 24 identical, 1 ported with the recorded change.` |
| `SECTION_COMPARE_OLD=<scratch>/refgit npm run compare:sections` | 0 | `104/119 sections match; 15 accepted; 0 failures (including chrome).` |
| `grep -rn "only one side" tools test` | 1 | no match: no guard or tool still depends on the old text |

NOT RUN:
- `test/screenshot-parity-browser.test.ts`: port 4284 is LISTENING, PID 19112,
  not started by me (`netstat -ano`). Not stopped. CI job "website" (`npm test`)
  covers it.
- `npm run compare:screenshots` locally: the developer's chromium run is
  recorded; WebKit is not installed here. CI job "Screenshot parity" covers it,
  in the labelled run pending the owner's push (condition 8).
- `api/`, `studio/`: not touched by this change.

### Verdict unchanged

Test 4 passes at `42e4cd2` and `2816e9b`. In `diff.mjs` the branch still pushes
exactly one problem per one-sided image (`else if (!before.aspect !==
!after.aspect)`); only the string changed. The report escapes problem text
(`report.mjs:42`, `esc(problem)`), so a URL in the message cannot inject HTML.
The final proof (85/125/4/2/18 on the labelled run) is pending.

### Triage totals against the artifact

`gh run download 45011091504 -n screenshot-parity -D <scratch>/art`: exit 1 on
Windows, `error extracting "captures/chromium-1440-about-us-html-new.png": file
exists` (case-insensitive file system), but `results.json` was extracted whole
(234 results). A scratch script (not committed) applying the group rule as
written in `triage.md`:

- statuses: `match 85, differs 125, error 4, unstable 2, absent-accepted 18`
- groups: `T1 31, T2 22, T3 9, T4 43, T5 20, T6 6` = 131
- captures outside T1 with a one-sided image: 47

All match `triage.md`. Artifact id 14751977020 and both run ids are recorded.

### The `/about` finding

In the scratch clone, `assets/uploads/` does not exist, and
`content/site-content.json` references 12 distinct `assets/uploads/` files: the
six in plan section 2a plus `1786631263690-headsss-for-the-website-01.webp` to
`...-06.webp`. In the CI `results.json`, the one-sided images on `/about` are
images 40 to 45. `assets/team/*.webp` exists but is not what the old page
loads. The developer's finding is confirmed: 12 missing reference files, not
six. Plan section 2a (T3 text) and O-1 need the architect's update before
D-001b/D-001c.

### Security

| Check | Exit | Output |
| --- | --- | --- |
| `npm audit --audit-level=high` | 0 | `1 moderate severity vulnerability` (below the level) |
| `RUNNER_TEMP=<scratch> sh ../.github/security/run-npm-audit.sh website` | 0 | `website: 0 finding(s) at the gate's level; 0 known, 0 new.` |
| `RUNNER_TEMP=<scratch> sh .github/security/run-semgrep.sh` (repo root) | 0 | `semgrep: 1 finding(s) at the gate's level; 1 known, 0 new.` |
| gitleaks | NOT RUN | not installed; `security.yml` job `gitleaks-pr` covers it |
| secrets in the diff (`git diff ff0ea47 2816e9b \| grep -iE "password\|secret\|token\|apikey\|connectionstring\|BEGIN .*KEY"`) | no match | |

There are no routes, logins or permissions in this change, so the role matrix,
host checks, body cap and error shape do not apply. The new message prints the
src of a local capture server (127.0.0.1), not a secret.

### Beyond the plan

- `src` empty or undefined: `failed.src || "(no src)"` covers both; test 3
  covers the empty case.
- Element: the message names the element of the failed side, not `after`;
  test 3 (`div.hero` on the old side) proves it.
- Both sides failed: there is still no problem (unchanged behaviour, not in
  scope).

## Findings

None at Blocker or Major.

- **Minor (record).** `implementation.md` gives `gh run download 45011091504 -n
  screenshot-parity -D <scratch>/art` exit 0. On this Windows machine it exits 1
  with a case-collision in `captures/`. `results.json` still extracts in full,
  so the counts are unaffected. Expected: note the exit and the reason, or
  download on a case-sensitive file system. Steps: run the command into an
  empty folder on Windows.
- **For the architect, not a delivery defect:** the 12-file T1 scope above
  (plan section 2a and O-1 name six).

## Coverage rows verified

| Item | Status | Evidence |
| --- | --- | --- |
| Triage of all 131 non-matching captures | Verified | script counts against `results.json` match `triage.md` |
| One-sided image names side and URL (tests 1-2) | Verified | red at `42e4cd2`, green at `2816e9b` |
| Empty-src message (test 3) | Verified | red then green |
| Verdict unchanged (test 4) | Verified locally | passes before and after; labelled CI run pending |
| Labelled CI run 85/125/4/2/18 | Pending | after the owner's push |
| Section comparison 0 failures | Verified | `104/119 ... 0 failures` against `eb05f06` |

Verdict: APPROVED
