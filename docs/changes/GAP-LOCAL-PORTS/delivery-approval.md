# GAP-LOCAL-PORTS: delivery approval (gate 2)

Head `b935c9a` (red `65935eb`, fix `7a52422`, plan `879b1da`), base `77d1654`. Read `plan.md`, `plan-approval.md`, `implementation.md`, `test-report.md` (Round 1, `Verdict: APPROVED`, uncommitted) and the diff.

## Decision

Approved for the owner. The pipeline stops here: no push and no pull request until the owner confirms.

## What I verified myself

- **The diff matches the plan.** `git diff --stat 77d1654...HEAD` touches only the files listed in plan section 4: `free-ports.ts`, `free-ports.test.ts`, `screenshot-parity-browser.test.ts`, `check-csp.ts`, `run-npm-audit.sh` and its `.expected.sh`, `gate.test.mjs`, and the change records. It changes no workflow, no `screenshot-parity/*.mjs` file and no GAP-11b file. I read the code diff:
  - the `trap` is set only on the fallback path, and the `RUNNER_TEMP` path is otherwise byte-identical;
  - the fixtures use `__BASELINE_PORT__`, and no literal 4284 or 4285 is left in them;
  - the error message names the candidates tried, which meets gate 1 condition 1.
- **Test first.** `65935eb` (tests only) comes before `7a52422` (fix). The tester reproduced red at `65935eb`:
  - the audit run gives `C:/Program Files/Git/audit.json`;
  - `free-ports` gives `Cannot find module`;
  - the browser test gives EADDRINUSE on 4284.
- **Re-runs on the head:**
  - `node --test .github/security/gate.test.mjs` (root): exit 0, tests 88, pass 88, fail 0.
  - `cmp run-npm-audit.sh run-npm-audit.expected.sh`: identical.
  - `npx vitest run test/free-ports.test.ts` (website): 5 passed.
- **The tester's evidence is real.** It lists commands, exit codes and counts. Every coverage row has evidence; CI confirmation of the "CI unchanged" row is still open.
- **Commits follow B-4:** each subject starts with `GAP-LOCAL-PORTS:`, is written in the imperative, and has a body and the `Co-Authored-By` trailer.

## Tester findings

1. **One unexplained failure in a combined run (3 failed, details lost; the next two runs passed). Accepted, with conditions.**
   - The likely cause is the race the plan accepts (an outside process holding 4284 and 4285 on and off), but this is not proven.
   - Condition: the CI "Chromium regression tests" step on the pull request must pass and report 30 tests.
   - If it fails, or if the browser test flakes later in CI or locally, open a follow-up that captures the full failure output and treat it as a defect. Do not widen any assertion, as gate 1 condition 2 also requires.
   - Locally, anyone who needs certainty can set `SCREENSHOT_TEST_PORT` and `SCREENSHOT_TEST_CANDIDATE_PORT`.
2. **No `npm run lint` script in `website/`. Accepted.** The plan named a check that does not exist; `npm run typecheck` ran clean. No action is needed.

## Conditions before the push

- Commit `test-report.md` and this file on the change branch (records only).
- Once CI has run, the Ubuntu red run of the new gate test comes from the Security job on `65935eb`, if CI runs per commit. Otherwise the Ubuntu green run on the head, together with the Git Bash red run, is the record. Note this in the pull request.

## Open Definition of Done items

- PR checks green on the final head (CI, Security, Workflow lint), including the Chromium step's count of 30 tests. Run ids are not yet available.
- Changed-line coverage gate: reported by CI.
- Deployment note: the owner pushes and squash-merges, and the suites re-run on `rebuild/dotnet-platform` after the merge.

---

## Draft pull request description

## What and why

GAP-LOCAL-PORTS (owner request, 2 Dec 2026). Three changes make local test runs work without changing CI:
- The screenshot parity browser test hard-coded ports 4284 and 4285, so it failed with EADDRINUSE when another process held them. It now probes the first free pair in 4284-4299, or uses `SCREENSHOT_TEST_PORT` and `SCREENSHOT_TEST_CANDIDATE_PORT`.
- `check:csp` defaulted to 4380 and 4381, outside the agents' 42xx range. The defaults are now 4282 and 4283.
- `run-npm-audit.sh` wrote to `/audit.json` when `RUNNER_TEMP` was unset. It now falls back to a `mktemp -d` folder, removed on exit. `RUNNER_TEMP` is still used whenever it is set.

## Scope and boundaries

- In scope: `website/test/free-ports.ts` (new), `website/test/free-ports.test.ts` (new), `website/test/screenshot-parity-browser.test.ts`, `website/scripts/check-csp.ts`, `.github/security/run-npm-audit.sh` with its golden copy `run-npm-audit.expected.sh`, `.github/security/gate.test.mjs`, and `docs/changes/GAP-LOCAL-PORTS/*`.
- Out of scope:
  - no workflow, `security.expected.yml` or `website/tools/screenshot-parity/*.mjs` change;
  - the 4177, 4390 and 4190 defaults stay as they are, because CI depends on them (follow-up: move the remaining defaults into 42xx);
  - no GAP-11b file is touched.

## Security impact

The change edits a pinned security script, and the golden copy changes in the same commit. In CI, `RUNNER_TEMP` is always set, so the path is byte-identical and the `trap` does not apply. The probe binds only 127.0.0.1. No routes, policies, data, secrets or dependencies change.

## Tests and evidence

- Red at `65935eb`, on Git Bash:
  - gate test: `audit.json was written at a root: C:/Program Files/Git/audit.json` (exit 1);
  - `free-ports.test.ts`: `Cannot find module './free-ports'` (exit 1);
  - base browser test with 4284 held: `EADDRINUSE 127.0.0.1:4284` (exit 1).
- Green at `b935c9a`:
  - `node --test .github/security/gate.test.mjs`: 88/88 (exit 0);
  - website `npm test`: 497 passed, 1 skipped (exit 0);
  - browser test alone: 30 passed, 1 skipped, including with 4284 and 4285 held (probe chose 4286/4287) and with the variables set to 4290/4291;
  - `npm run typecheck`: clean;
  - `npm run check:csp`: served on 127.0.0.1:4282 (exit 0);
  - `run-npm-audit.sh` with `RUNNER_TEMP` unset, for website and studio: exit 0, with no `/audit.json` and no temp folder left behind;
  - script and golden copy are identical at every commit.
- NOT RUN locally:
  - end-to-end and API tests: the local harness is broken, and CI covers them;
  - Semgrep and gitleaks: the Security job covers them;
  - the Ubuntu runs of the gate tests: the Security job covers them.
- CI run ids: _to be added_. The Chromium regression step must report 30 tests.

## Owner decisions

- "yes start the ports change" (2 Dec 2026, in the coordinator thread).
- "Yes, one more round" (allowing the third plan review round).

## Definition of Done

- [x] Requirement and acceptance criteria are stated and met
- [x] Code follows the engineering standards
- [x] No new prohibited constructs in touched code
- [x] Every new or changed route has a guard and record scope (no routes changed)
- [x] Tests exist for the changed behaviour; changed-line coverage _(CI)_; the security-script fix has a regression test
- [ ] PR checks are green on the final head (run ids: _to be added_)
- [x] Independent review run: plan-reviewer (3 rounds), tester, tech lead gates 1 and 2
- [x] The approver's review is recorded, and the AI governance rules were followed
- [x] Rollback: revert this PR
- [ ] Deployment note: the owner squash-merges into rebuild/dotnet-platform; CI, Security and Workflow lint re-run after the merge

## Review findings accepted

- Tester finding 1: one combined local run failed (3 tests) while an outside process held 4284/4285 on and off, and the details were lost. Two later runs passed. The likely cause is the probe race the plan accepts. Accepted on condition that the CI Chromium step passes; a follow-up is opened if it flakes.
- Tester finding 2: the plan named `npm run lint`, which does not exist in `website/`; typecheck ran instead.
- Plan-review Round 3 Minor 2: the exact `[Q, R]` assertion is kept.

## Governance

- [x] Change records in `docs/changes/GAP-LOCAL-PORTS/`
- [x] `docs/deferred-items.md`: not updated; it is a GAP-11b file, and this change has no exception
- [x] Documentation updated (`check-csp.ts` header)

🤖 Generated with [Claude Code](https://claude.com/claude-code)

Verdict: APPROVED
