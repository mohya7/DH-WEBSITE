# GAP-LOCAL-PORTS: implementation

Branch `change/GAP-LOCAL-PORTS`, worktree `D:\work\DigitalHub\dh-platform-claude-local-ports`, base `77d1654`, plan `879b1da`, gate 1 APPROVED.

## Commits

- `65935eb` GAP-LOCAL-PORTS: Add failing tests for free ports and the audit temp folder (red, tests only)
- `7a52422` GAP-LOCAL-PORTS: Probe free test ports and fall back from RUNNER_TEMP (fix)
- this record, in the commit after `7a52422`

## What changed, by Scope item

- `website/test/free-ports.ts` (new): `DEFAULT_CANDIDATES` (4284-4299) and `findFreePortPair(env, candidates)`. Both `SCREENSHOT_TEST_PORT` and `SCREENSHOT_TEST_CANDIDATE_PORT` set: returned through `portFromEnv`, no probe; equal ports or only one variable throw. Otherwise each candidate is bound on 127.0.0.1 and closed, and the first two that bind are returned. The error names the candidates tried, `No two free ports in <first>-<last>.` (gate 1 condition 1).
- `website/test/free-ports.test.ts` (new): the five tests in plan section 5. Only ephemeral OS ports (`listen(0)` on 127.0.0.1) are bound; "skips a held port" asserts exactly `[Q, R]` (condition 2).
- `website/test/screenshot-parity-browser.test.ts`: `beforeAll` is async and calls `findFreePortPair()`; the two fixture scripts use `__BASELINE_PORT__`, replaced with the probed baseline port when the files are written; `compareSites` gets the probed pair. No literal 4284 or 4285 remains.
- `website/scripts/check-csp.ts`: defaults 4282 and 4283; the header comment drops "Cursor's" and says 4380 and 4381 are retired. Variable names unchanged.
- `.github/security/run-npm-audit.sh` and `run-npm-audit.expected.sh`: the `out_dir` block from plan section 3, with `trap` on the fallback path only. Identical in the fix commit (`diff` prints nothing).
- `.github/security/gate.test.mjs`: `auditFallbackRun` (stub npm and stub gate in a temp tree) and the two tests "falls back to a temp folder when RUNNER_TEMP is unset" and "uses RUNNER_TEMP when set and leaves it in place".

Not touched: workflows, `security.expected.yml`, `website/tools/screenshot-parity/*.mjs`, the out-of-scope port defaults, and every GAP-11b file.

## Deviation in the red-test assertion (reported, not a scope change)

Plan section 5 says the red run records exactly `/audit.json`. On Git Bash it does not: MSYS converts the argument when it calls native `node`, so the gate receives `C:/Program Files/Git/audit.json`. The `notEqual("/audit.json")` assertion from the plan is kept, and one more assertion was added: the folder holding audit.json must not be a filesystem root or the Git install folder. That assertion is what fails red on Git Bash; on Ubuntu the plain `/audit.json` check fails too. No file was written to `C:\Program Files\Git\audit.json` (checked with `ls`, not present).

## Commands run

Red (at `65935eb`, before the fix):

| Command (folder) | Exit | Result |
| --- | --- | --- |
| `node --test --test-name-pattern="run-npm-audit.sh" .github/security/gate.test.mjs` (root, Git Bash) | 1 | "falls back ... RUNNER_TEMP is unset" FAILED: `audit.json was written at a root: C:/Program Files/Git/audit.json`. "uses RUNNER_TEMP when set" passed. |
| `npx vitest run test/free-ports.test.ts` (website) | 1 | `Cannot find module './free-ports'` |
| base `77d1654` browser test, run as a temporary copy `test/zz-red-browser.test.ts` (removed afterwards), with 4284 and 4285 held by another process | 1 | `Error: listen EADDRINUSE: address already in use 127.0.0.1:4284`; 27 failed, 3 passed, 1 skipped |

Ubuntu red run: OPEN. It comes from the Security job on the first commit once the branch is pushed (condition 3).

Green (at `7a52422`):

| Command (folder) | Exit | Result |
| --- | --- | --- |
| `node --test .github/security/gate.test.mjs` (root) | 0 | tests 88, pass 88, fail 0 |
| `diff .github/security/run-npm-audit.sh .github/security/run-npm-audit.expected.sh` (root) | 0 | no output |
| `npx vitest run test/free-ports.test.ts` (website) | 0 | 5 passed |
| `npx vitest run test/screenshot-parity-browser.test.ts` (website), no port variables, 4284 and 4285 held | 0 | 30 passed, 1 skipped |
| `npm test` (website), no port variables, 4284 and 4285 held | 0 | 497 passed, 1 skipped (498) |
| `SCREENSHOT_TEST_PORT=4290 SCREENSHOT_TEST_CANDIDATE_PORT=4291 npx vitest run test/screenshot-parity-browser.test.ts` (website) | 0 | 30 passed, 1 skipped |
| temporary probe test printing `findFreePortPair()` (removed before commit) | 0 | `probed pair [4286,4287]`; with the variables, `[4290,4291]` |
| `npm run typecheck` (website) | 0 | clean |
| `CONTENT_SOURCE=snapshot PUBLIC_SITE_URL=https://digitalhub.com.eg npm run build` (website) | 0 | built |
| `npm run check:csp` (website), no CSP variables | 0 | pages served at `http://127.0.0.1:4282/...` |
| `env -u RUNNER_TEMP bash ../.github/security/run-npm-audit.sh website` (website) | 0 | `website: 0 finding(s) ...`; no `/audit.json`, no `/tmp/tmp.*` left |
| `env -u RUNNER_TEMP bash ../.github/security/run-npm-audit.sh studio` (studio) | 0 | `studio: 0 finding(s) ...`; no `/audit.json`, no `/tmp/tmp.*` left |
| `npm ci` (website) | 0 | installed from the lockfile; lockfile unchanged |

Notes for the tester:

- Ports 4284 and 4285 were held during the whole run by a process this agent did not start (PID 24028, later 25512). It was left alone. My own listener on 4284 therefore could not bind (EADDRINUSE) and never ran. Because both ports were held, the probed pair was 4286/4287, not the 4285/4286 that plan section 5 expected for 4284 alone.
- A first `npm run build` without `CONTENT_SOURCE` and `PUBLIC_SITE_URL` failed (exit 1) on missing configuration; the second run used the values ci.yml sets.

NOT RUN:

- `npm run lint` (website): no `lint` script exists in `website/package.json`. Covered by nothing extra; `typecheck` ran.
- CI, Security and Workflow lint, the "Chromium regression tests" 30-test check, the Ubuntu runs of the new gate tests, end-to-end and API tests: run on the pull request in CI (the local end-to-end harness is broken).

## Migrations

None.

## Track checklist (G1, Waves 1 to 3)

No new gate, so no `*_BLOCKING_FROM` date or canary. Action pins unchanged. The golden copy changed in the same commit as the script. Baselines untouched.

## Coverage table

| Item | Source | Status | Evidence |
| --- | --- | --- | --- |
| `npm test` passes with 4284 held; the browser test ports are probed in 42xx and can be set by the environment | Owner request (1); plan-review R1 finding 1 | Done | Base test: EADDRINUSE on 4284, 27 failed. After `7a52422`, with 4284 and 4285 held: `npm test` 497 passed; browser test 30 passed on probed 4286/4287; override 4290/4291, 30 passed |
| check:csp has 42xx defaults (4282, 4283), outside the probe range, and stays configurable | Owner request (2) | Done | `check-csp.ts` lines 31-32; check:csp served at `127.0.0.1:4282`, exit 0; variable names unchanged |
| check:csp's old defaults 4380 and 4381 are retired, and the comment says so | Plan-review R1 finding 5 | Done | `check-csp.ts` header comment, `7a52422` |
| free-ports.test.ts binds nothing in 4284-4299 | Plan-review R2 | Done | All binds are `listen(0)`; the variable tests pass `[]` as candidates; 5 passed |
| run-npm-audit.sh falls back to a mktemp folder when RUNNER_TEMP is unset, and removes it | Owner request (3); plan-review R1 finding 3 | Done | Red at `65935eb` (`C:/Program Files/Git/audit.json`), green at `7a52422`; folder-removed assertion; local website and studio runs left no `/tmp/tmp.*` |
| CI behaviour is unchanged (RUNNER_TEMP path byte-identical, 4284 and 4285 on a free runner) | Owner request (3), coordinator | Done locally; CI open | "uses RUNNER_TEMP when set" test passes red and green; probe tries 4284 first; no workflow changed. CI confirmation on the pull request |
| Survey of non-42xx ports and the scope decision | Coordinator | Done | Plan section 2 table; no out-of-scope default changed (`git diff --name-only 77d1654 HEAD`) |
| No GAP-11b file is touched | Coordinator | Done | `git diff --name-only 77d1654 HEAD` lists none of them |

Status: READY FOR TEST
