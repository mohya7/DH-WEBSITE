# GAP-LOCAL-PORTS: test report

## Round 1

Commit tested: `b935c9a` (red `65935eb`, fix `7a52422`, base `77d1654`). The checkout was a detached worktree at `D:\work\DigitalHub\dh-platform-claude-local-ports-test`, removed afterwards. Shell: Git Bash on Windows 11.

### Port state during the run (developer note 1)

An outside process, not started by me and left running, held 127.0.0.1:4284 and 4285 on and off. It was PID 18448 at the start, PID 43876 later. Between those times the probe found both ports free and returned `[4284, 4285]`. So I saw both behaviours: on the base the browser test failed with EADDRINUSE while the ports were held, and at times when they were free the probe chose 4284/4285, the same as CI would. Because the outside holder came and went, I did not start my own listener on 4284. This matches the developer's 4286/4287 result in principle: the probe skips every held port.

### Red on the red commit, green on the head

| Command | Commit | Exit | Output |
| --- | --- | --- | --- |
| `node --test --test-name-pattern="RUNNER_TEMP" .github/security/gate.test.mjs` (root) | 65935eb | 1 | `audit.json was written at a root: C:/Program Files/Git/audit.json` |
| `npx vitest run test/free-ports.test.ts` (website) | 65935eb | 1 | `Cannot find module './free-ports'` |
| `npx vitest run test/screenshot-parity-browser.test.ts` (website), 4284/4285 held by the outside process | 65935eb (browser test identical to base) | 1 | `Error: listen EADDRINUSE: address already in use 127.0.0.1:4284`; 10 failed, 20 passed, 1 skipped (31) |
| `node --test .github/security/gate.test.mjs` (root) | b935c9a | 0 | tests 88, pass 88, fail 0 |
| `npx vitest run test/screenshot-parity-browser.test.ts` (website), no variables | b935c9a | 0 | 30 passed, 1 skipped (31) |
| `npm test` (website), no variables | b935c9a | 0 | 26 files; 497 passed, 1 skipped (498) |
| `SCREENSHOT_TEST_PORT=4290 SCREENSHOT_TEST_CANDIDATE_PORT=4291 npx vitest run test/screenshot-parity-browser.test.ts` | b935c9a | 0 | 30 passed, 1 skipped (31) |
| `npx vitest run test/free-ports.test.ts test/screenshot-parity-browser.test.ts` (first run on head) | b935c9a | 1 | 3 failed, 32 passed, 1 skipped (36). See finding 1 |

Developer note 2 (the stronger red assertion): it is a real red on the base. On Git Bash, MSYS rewrites `/audit.json` to `C:/Program Files/Git/audit.json`, and the added "not a root or the Git folder" assertion fails as shown above. On Ubuntu the path stays `/audit.json`, so the plan's `notEqual("/audit.json")` fails first, and the extra assertion adds nothing there and does no harm. The `[\/]Git$` part is specific to Windows. A mktemp folder never ends in `Git`, so the assertion cannot give a false positive. The Ubuntu red run is still open, and the Security job on the pull request covers it.

### Test plan and other checks (head b935c9a)

| Command | Exit | Output |
| --- | --- | --- |
| `npm run typecheck` (website) | 0 | clean |
| `npm run lint` (website) | 1 | `Missing script: "lint"`. The plan names a script that does not exist; the developer already recorded this |
| `CONTENT_SOURCE=snapshot PUBLIC_SITE_URL=https://digitalhub.com.eg npm run build` (website) (note 3) | 0 | built |
| `npm run check:csp` (website), no variables | 0 | pages served on `http://127.0.0.1:4282/...`. Report-only style-src messages are printed, which is existing behaviour |
| `npx tsx -e` call of `findFreePortPair()` | 0 | `probed [4284, 4285]` (free at that moment); variables give `[4290, 4291]`; `SCREENSHOT_TEST_PORT=abc` gives "must be a port from 1024 to 65535" |
| `env -u RUNNER_TEMP bash ../.github/security/run-npm-audit.sh studio` | 0 | `found 0 vulnerabilities`; `studio: 0 finding(s) ... 0 new` |
| `env -u RUNNER_TEMP bash ../.github/security/run-npm-audit.sh website` | 0 | `found 0 vulnerabilities`; `website: 0 finding(s) ... 0 new` |
| `ls -d $TMPDIR/tmp.*` before and after both audit runs | - | 2 before, 2 after: no temp folder left behind |
| `ls "/c/Program Files/Git/audit.json" /audit.json` | 2 | neither exists |
| `cmp` of run-npm-audit.sh against run-npm-audit.expected.sh at 65935eb, 7a52422 and b935c9a | 0 | identical at every commit |
| `git diff --name-only 77d1654 b935c9a`, filtered for GAP-11b files, workflows and `screenshot-parity/*.mjs` | - | none changed |
| `grep check-browser-test-report .github/workflows/ci.yml` (note 4) | - | line 421 still expects `30`. Locally the browser suite runs 30 passed and 1 skipped, the same as the base's 31 |

NOT RUN:
- `dotnet test`, studio `npm test`, `npm run build` and `npm run test:e2e`, and `design:check`/`compare:sections`: there is no API, Studio or design change. CI jobs on the pull request cover them, and the local e2e harness is broken.
- Semgrep and gitleaks: not run locally. The `security.yml` Semgrep and gitleaks jobs cover them on the pull request.
- Route role matrix, host checks, body size and RFC 7807 error shape: not applicable, because no route changed.
- The Ubuntu red and green runs of the new gate tests, and the 30-test Chromium step: the Security and CI jobs on the pull request.

Security: no secret appears in the diff or the output. The fallback folder comes from `mktemp -d`, and the `trap` is set only on that path. The "uses RUNNER_TEMP" test proves `RUNNER_TEMP` survives. The probe binds only 127.0.0.1.

### Findings

1. **Minor: one unexplained red run of the browser test on the head.** Steps: in `website/` on b935c9a, while an outside process held 4284/4285 on and off, run `npx vitest run test/free-ports.test.ts test/screenshot-parity-browser.test.ts`. Expected: everything passes. Actual: 3 failed, 32 passed, 1 skipped. The failure details were filtered out of my output, so I cannot name the cause. Two later runs passed: the browser test alone, and the full `npm test`. The probable cause is the race the plan accepts: the outside process took a probed port after the probe released it. Worth confirming in CI, where nothing else holds the ports.
2. **Minor: the plan names `npm run lint` for `website/`, which has no such script.** This is a plan defect, already recorded in implementation.md, and it has no effect on the change.

### Coverage rows verified

| Item | Status | Evidence |
| --- | --- | --- |
| `npm test` passes with 4284 held; ports probed in 42xx; environment override | Verified | Base EADDRINUSE on 4284. Head: `npm test` 497 passed; browser test 30 passed; override 4290/4291, 30 passed |
| check:csp defaults 4282/4283, configurable | Verified | served on 127.0.0.1:4282; the diff shows `port("CSP_CHECK_PORT", 4282)` and 4283 |
| 4380/4381 retired, and the comment says so | Verified | diff of the check-csp.ts header |
| free-ports.test.ts binds nothing in 4284-4299 | Verified | code review: only `listen(0)`, and `[]` candidates for the variable tests |
| run-npm-audit.sh falls back to mktemp and removes it | Verified | gate tests, and the local runs for studio and website |
| CI behaviour unchanged | Verified locally; CI open | RUNNER_TEMP test green; golden copy identical; no workflow changed; 30-test check unchanged |
| No GAP-11b file touched | Verified | diff of file names |

Verdict: APPROVED
