# GAP-11b test report

## Round 1 (tester round on developer round 3)

Commit tested: `4cbd8b0` (change/GAP-11b), detached worktree `D:\work\DigitalHub\dh-platform-claude-gap-11b-t3`. Base: `77d1654` (GAP-11d #87), detached worktree `D:\work\DigitalHub\dh-platform-claude-gap-11b-tb3`. Both `npm ci`, exit 0. Date 2026-12-02. Both worktrees removed afterwards.

### Checks

| Check | Command | Exit | Relevant output |
| --- | --- | --- | --- |
| Hash recomputed | `curl -sS https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@2.44.0/tabler-icons.min.css`, then `openssl dgst -sha384 -binary \| openssl base64 -A` | 0 | `sha384-mY6asDzXlnHeimHHXw8cavPeArhEcAfnCibDFiaDPex3Fudo+edh/hnT7siZz8bg` (201318 bytes), the same as `TABLER_ICONS_INTEGRITY` |
| Red test was red | at `1646792` (differs from `77d1654` only in `test/design.test.ts` and `test/output.test.ts`): `npx vitest run test/design.test.ts test/output.test.ts` | 1 | `Tests 8 failed \| 62 passed (70)`. Exactly the 8 new tests fail, for the reasons the plan gives: `SRI_EXEMPT_STYLESHEETS` and `TABLER_ICONS_INTEGRITY` are undefined, the Tabler link has no `integrity=`, and the `checkStylesheetIntegrity` cases fail because it is not exported. The GAP-11d tests pass. |
| GAP-11d behaviour unchanged | `git diff 77d1654 4cbd8b0 -- website/scripts/check-output.ts`, read in full | n/a | `ParsedNode`, `SVG_NS`, `scriptElements` and the SVG branch of `checkScriptIntegrity` are untouched. The only change in the script path is that the inline sha384 token test moved into `hasSha384`, with the same regex and split. The new `linkElements` uses the same explicit stack. The GAP-11d tests pass at head (in the full `npm test` below). |
| npm test | `npm test` | 1 | `Tests 5 failed \| 495 passed \| 1 skipped (501)`. All 5 failures are in `screenshot-parity-browser.test.ts`, with `EADDRINUSE 127.0.0.1:4284`. Run again on its own: `4 failed \| 26 passed`, again EADDRINUSE. The same file run on the base hit the same error (`27 failed`). The port was held by PID 25512, `...dh-platform-claude-iso-5\website\node_modules\vitest\dist\workers\forks.js`. That is another agent's run, so I did not stop it. **Environment blocker:** this file did not run to green in this round. Every other file passed. |
| typecheck | `npm run typecheck` | 0 | |
| build | `CONTENT_SOURCE=snapshot PUBLIC_SITE_URL=https://digitalhub.com.eg npm run build` | 0 | `Script integrity: ... (blocking).` `Stylesheet integrity: every external stylesheet carries a sha384 integrity and crossorigin, apart from the exact exempt URLs (warning only until 2026-12-11).` `Build output checks passed.` |
| design:check | `npm run design:check` | 0 | `all 10 design sets match the 29 old pages`; `All 25 files match: 24 identical, 1 ported with the recorded change.` |
| check:csp | `npm run check:csp` | 0 | Every page shows `0 violation(s)` except `/careers/apply 1 violation(s)`, the known inline style. No integrity or stylesheet violation. |
| Browser suite | `WEBSITE_TEST_PORT=4261 npx playwright test` | 0 | `4 passed`, `25 skipped` (consent and container-gated tests, which skip by design) |
| npm audit | `npm audit --audit-level=high` | 0 | `found 0 vulnerabilities` |
| Audit gate script | in `website/`: `RUNNER_TEMP=<scratch> sh ../.github/security/run-npm-audit.sh website` | 0 | `website: 0 finding(s) at the gate's level; 0 known, 0 new.` |
| Semgrep | `RUNNER_TEMP=<scratch> sh .github/security/run-semgrep.sh` | 0 | `1 finding(s) at the gate's level; 1 known, 0 new` (the known one at `AuditRollbackTests.cs:78`) |
| gitleaks | | NOT RUN | Not installed. Covered by the `security.yml` gitleaks job. A manual grep of the diff found no secrets. |
| out/ against the base | Base build at `77d1654`, same environment (exit 0). File lists compared, then each changed file compared with `cmp` after removing exactly ` integrity="sha384-mY6a...8bg" crossorigin="anonymous"` | 0 | Same file list; `changed=28 other=0` |
| Section parity | `SECTION_COMPARE_PORT=4262 npm run compare:sections`, change and base | 0 / 0 | Both: `104/119 sections match; 15 accepted; 0 failures (including chrome).` |
| Screenshot parity | `SCREENSHOT_BROWSERS=chromium SCREENSHOT_PORT=4263 SCREENSHOT_CANDIDATE_PORT=4264 npm run compare:screenshots`; the base on 4265/4266 | 1 / 1 | 78 captures each. Change: 46 match, 20 differ, 4 error, 2 unstable, 6 absent. Base: 46 match, 22 differ, 3 error, 1 unstable, 6 absent. Both have 32 rows not matching. The 7 rows that differ between the runs flip both ways: 768 `/about-us` differs only on the base, 768 `/services/ai-automation` differs only on the change, and 390 `/index` is error on the change but differs on the base. I read this as noise between runs, since the HTML differs only by the two attributes. Firefox not run. |
| The exemption is exact | `tsx` probe that calls `checkStylesheetIntegrity` | 0 | Flagged: a `#x` fragment, `&x=1`, weight `900`, `http:`, `/CSS2`, `%3B`, `family=Roboto`, `fonts.googleapis.com.evil.com`, `user@` userinfo, the host with its slash missing. Exempt: the exact URL, and forms that resolve to it (`&amp;`, upper-case scheme or host, `:443`, protocol-relative, `./` and `x/../`, surrounding whitespace, `https:\\`). A browser loads the same resource for each exempt form, so this is acceptable. Also flagged: `alternate stylesheet`, a link inside `<template>`, and sha384 without `crossorigin`. Not flagged: `<svg><link>`, which browsers do not load, and `preload as=style`, which the plan puts out of scope. |
| Blocking date | the same probe, `integrityOutcome(["p"], d, STYLESHEET_SRI_BLOCKING_FROM)` | 0 | The constant is `2026-12-11`. `2026-12-02` gives `warn` with exit 0, `2026-12-10` gives `warn`, `2026-12-11` gives `fail`. `SRI_BLOCKING_FROM` is unchanged at `2026-11-26`. |
| API, Studio and e2e | | NOT RUN | No api or studio file changed, and the local e2e harness is broken. The CI `api` and `e2e` jobs cover them. |

### Security review of the check

- No routes, logins, data or secrets are involved, so the role-matrix, host and body checks do not apply.
- Links are parsed with parse5, as a browser parses them. The rel is matched by token and is case-insensitive. Attributes are taken first-wins, as the HTML parser does. Template content is walked.
- The exemption compares URLs after normalising them through `new URL`, as a browser does. A list entry that is not a valid URL would make `isExemptStylesheet` throw. The only entry is the fixed `POPPINS` constant, so this cannot happen today.
- Residual risk, as in the plan: the Tabler font files loaded through `url()` are not under SRI; only CSP `font-src` pins them. If the merge comes after 2026-12-04, the 2026-12-11 date must move; that is for gate 2.

### Findings

No Blocker or Major findings.

- Minor (the environment, not this change): `screenshot-parity-browser.test.ts` could not run, because another agent's vitest (iso-5) held the fixed port 4284. Steps: run `npm test` while another worktree's vitest is running. Expected: the test passes. Actual: EADDRINUSE. The test runs only locally, so CI does not cover it. It needs one run while 4284 is free.

### Coverage rows verified

- The Tabler hash, recomputed from the CDN.
- `integrity` and `crossorigin` on the Tabler link only (the `out/` diff and the design tests).
- The shared `tablerIcons` item, used in fonts and in case-study.
- `checkStylesheetIntegrity`: rel tokens, external href, sha384 plus crossorigin, and the exact exemption.
- The separate blocking date, with warnings only before it.
- The GAP-11d script gate, unchanged.
- The build, design, CSP, browser and parity checks above.

Verdict: APPROVED
