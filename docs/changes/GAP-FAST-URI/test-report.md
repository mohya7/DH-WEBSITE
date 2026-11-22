# Test report: GAP-FAST-URI

## Round 1

Commit tested: cb7c648 (detached worktree `dh-platform-claude-fast-uri-test`), red b217222, base 3b31f96 (detached worktree `dh-platform-claude-fast-uri-tbase`). Both worktrees removed afterwards. website/, `CONTENT_SOURCE=snapshot`, `PUBLIC_SITE_URL=https://digitalhub.com.eg`.

| Check | Command | Exit | Output |
| --- | --- | --- | --- |
| Red on base | `npm ci; npm audit --json` (3b31f96) | 1 | GHSA-333x-w4r6-6crp, GHSA-w74x-v6f9-j3xg, GHSA-wjr9-j795-jxcr, GHSA-xhq7-xmqj-769h |
| Scope | `git diff 3b31f96 --stat` | 0 | only `website/package-lock.json` (3+/3-) and `docs/changes/GAP-FAST-URI/*` |
| Lockfile hunk | `git diff 3b31f96 -- website/package-lock.json` | 0 | one hunk, fast-uri version/resolved/integrity; integrity `sha512-hS/0Wt3Ya043...yRXgNziVyJQ==` as planned |
| 1 | `npm ci` | 0 | |
| 2 | `npm ls fast-uri` | 0 | `ajv@8.20.0 -> fast-uri@3.1.9`, one copy |
| 4 | `npm audit --audit-level=high` | 0 | `found 0 vulnerabilities`; `npm audit \| grep -c fast-uri` = 0 |
| Studio | `npm audit --audit-level=high` in studio/ | 0 | `found 0 vulnerabilities` |
| 5 | `npm run typecheck` | 0 | |
| 6 | `npm test` | 1 | 17 failed / 462 passed / 1 skipped. 16 in `test/screenshot-parity-browser.test.ts` (EADDRINUSE 127.0.0.1:4284), 1 `test/design.test.ts` timeout 5000ms |
| 6a | `npx vitest run test/design.test.ts` (head, alone) | 0 | 24 passed |
| 6b | `npx vitest run test/screenshot-parity-browser.test.ts` on base 3b31f96 | 1 | 28 failed / 2 passed, `EADDRINUSE 127.0.0.1:4284` (same cause) |
| 7 | `npm run design:check` | 0 | All 25 files match |
| 8 | `npm run build` | 0 | `Build output checks passed.` |
| 9 | `npm run check:csp` | 0 | report-only inline-style notes, as on base |
| 10 | `WEBSITE_TEST_PORT=4210 npm run test:browser` | 0 | 4 passed, 25 skipped (WebKit not installed, not downloaded) |
| 11 | base `npm run build`; `diff -rq base/out head/out` | 0 / 0 | no output: byte-identical |
| 12 | `SECTION_COMPARE_PORT=4231 ... npm run compare:sections` (head) | 1 | same pre-existing failing section as base; `cmp` with developer's `sections-change/result.json` exit 0 (developer showed change == base) |

Port 4284: held by PID 43048 (LISTENING), not started by this pipeline; not stopped. The parity file fails identically on base, so the failure is environmental and unrelated (out/ is byte-identical). Covered by the CI workflow's website test job.

NOT RUN:
- `dotnet test`, Studio `npm test`/build/`test:e2e`: no API or Studio change; covered by CI (`ci.yml`) API and e2e jobs. Local e2e harness broken per owner.
- Screenshot parity: CI with the "screenshots" label.
- Route/role/host/body-size checks: no route changed.
- Semgrep/gitleaks: gitleaks not installed; semgrep not run as no code changed (lockfile only). Covered by `security.yml` semgrep and gitleaks jobs.
- Secrets: diff inspected, contains only registry URL and integrity hash; none found.

### Findings

None Blocker or Major.

- Minor (observation, pre-existing): `test/screenshot-parity-browser.test.ts` hard-codes port 4284 and `check:csp` uses 4380, so `npm test` cannot pass locally while a foreign process holds 4284. Steps: run `npm test` with 4284 bound. Expected: configurable port or skip. Actual: EADDRINUSE. Same on base; not introduced by this change.
- Minor (pre-existing flake): `design.test.ts` times out at 5000ms under full-suite load; passes alone.

### Coverage rows verified

Red audit on base; fast-uri 3.1.9 with lockfile diff limited to the entry; the four GHSA ids cleared; audit high 0 (website and Studio); typecheck; npm test (all except the environmental 4284 file, CI-pending); design:check; build; check:csp; browser suite (Chromium); out/ byte-identical; section comparison equals base. CI-pending: screenshot parity, API/e2e.

Verdict: APPROVED
