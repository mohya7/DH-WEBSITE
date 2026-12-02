# GAP-11b implementation: give the Tabler Icons stylesheet an integrity hash

## Round 1

Branch `change/GAP-11b`, rebased onto `origin/rebuild/dotnet-platform` at `266b124` (ISO-3) before the red-test commit, as plan-approval condition 5 asks. The plan commit is now `63531fe`.

| Commit | Subject |
| --- | --- |
| `2d9db20` | GAP-11b: Add failing tests for the Tabler stylesheet integrity (red, on its own, B-6) |
| `2ed241a` | GAP-11b: Give the Tabler Icons stylesheet an integrity hash (fix) |
| (this record) | GAP-11b: Record the implementation |

## What changed, by Scope item

- `website/src/design/sets.ts`
  - `TABLER_ICONS_INTEGRITY = "sha384-mY6asDzXlnHeimHHXw8cavPeArhEcAfnCibDFiaDPex3Fudo+edh/hnT7siZz8bg"`.
  - `SRI_EXEMPT_STYLESHEETS: readonly string[] = [POPPINS]`, placed in `sets.ts` next to the URLs (the plan's preferred place).
  - The stylesheet variant of `HeadItem` gains `integrity?: string`.
  - One shared `tablerIcons` head item, used in `fonts` and in the `case-study` set, so the two cannot drift.
  - The header comment now covers the stylesheet hash, the font-file residual risk, and the exact-URL Poppins exemption.
- `website/src/design/DesignHeadItems.tsx`: the stylesheet `<link>` gets `integrity={item.integrity}` and `crossOrigin={item.integrity ? "anonymous" : undefined}`, the same rule as the scripts in `Design.tsx`. `Design.tsx` is unchanged.
- `website/scripts/check-output.ts`
  - `scriptElements` is generalised into `elements(html, tagName)`; `scriptElements` is now `elements(html, "script")`, so the script gate is unchanged.
  - A shared `hasSha384` helper carries the token rule; `checkScriptIntegrity` uses it with the same behaviour.
  - New `checkStylesheetIntegrity(file, html)`: every `link` whose `rel` contains the token `stylesheet` (split on ASCII whitespace, case-insensitive), with an external `href` by `isExternalSrc`, needs a full sha384 token and a `crossorigin` attribute, unless `new URL(href, OWN_BASE).href` equals an entry of `SRI_EXEMPT_STYLESHEETS` exactly.
  - `STYLESHEET_SRI_BLOCKING_FROM`, its own constant: `"2026-11-30"` in round 1, `"2026-12-10"` in round 2, `"2026-12-11"` from round 3. `SRI_BLOCKING_FROM` stays `"2026-11-26"`.
  - `main()` prints a `Stylesheet integrity:` line and adds failures to `report.problems`.
  - Header bullet added.
- `website/test/design.test.ts`, `website/test/output.test.ts`: the new describes (below). No existing test changed.

Not built, as the plan says (possible later items): external `preload as=style`, external `modulepreload`, and `@import` inside CSS. None exist on the site today.

### Blocking date (plan-approval condition 1)

`STYLESHEET_SRI_BLOCKING_FROM = "2026-11-30"`. Reason: the expected merge date is 2026-11-23 (tester and gate 2 today or tomorrow, then the owner's push and squash-merge), plus the seven reporting days the G1 rule gives a new gate. If the merge happens after 2026-11-23, the date must move so that it is still seven days after the actual merge; the tech lead checks this at gate 2, and the owner should be told the date when asked to confirm the push.

### The hash, derived again by two routes (2026-11-22, scratchpad)

```
cdn: sha384-mY6asDzXlnHeimHHXw8cavPeArhEcAfnCibDFiaDPex3Fudo+edh/hnT7siZz8bg   (curl jsDelivr, openssl)
npm: sha384-mY6asDzXlnHeimHHXw8cavPeArhEcAfnCibDFiaDPex3Fudo+edh/hnT7siZz8bg   (registry tarball package/tabler-icons.min.css, node crypto)
cmp cdn.css package/tabler-icons.min.css: IDENTICAL
```

Both match the plan's value.

## Tests

Red run, before the fix (`npx vitest run test/design.test.ts test/output.test.ts`, exit 1): `Tests 9 failed | 53 passed (62)`. The 8 new tests failed as expected:
- `expected undefined to deeply equal [ Array(1) ]` (no `SRI_EXEMPT_STYLESHEETS`);
- `expected undefined to be 'sha384-mY6asDzXlnHeimHHXw8cavPeArhEcA…'` (no `TABLER_ICONS_INTEGRITY`);
- the Tabler `<link>` `to contain 'integrity="sha384-mY6a…'`;
- the five output.test.ts cases, each returning `["checkStylesheetIntegrity is not exported"]`.

The ninth was the existing `ported design files > match origin/feature/interviewer-portal…`, `Test timed out in 5000ms` under load (another agent's vitest run was active on this machine). It passes when run alone (see Commands). It is not touched by this change.

Failure reported before fixing it: after the fix, one new test still failed: `parses links as a browser does`, `<link rel="stylesheet" href="\cdn.example/x.css">: expected [] to deeply equal [ Array(1) ]`. Cause: my red-test commit was written through a shell heredoc that collapsed `\\\\` to `\\`, so the test asked for a single backslash (`\cdn.example`, which a browser resolves as a same-origin path) to be rejected. The plan's case is the double backslash (`\\cdn.example`, protocol-relative). I corrected the test to the plan's case and added the single-backslash case as accepted, matching GAP-11c's script test. That correction is in `2ed241a` and named in its body. The gate was not loosened: the test now asks for more than before.

Routes for the conditional tests (plan-approval condition 3):
- **Test 3** used the planned route: `renderToString` of `DesignHeadItems` with `designSets.home.head` inside an `html`/`head`/`body` shell. React 19 hoists the `precedence` links into `<head>` and keeps both attributes. The test asserts the Tabler link has `integrity="sha384-mY6a…"` and `crossorigin="anonymous"`, and the Poppins and local `css/tv.css` links have neither. It passes. The built pages confirm it independently: `out/index.html` holds `<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@2.44.0/tabler-icons.min.css" integrity="sha384-mY6asDzXlnHeimHHXw8cavPeArhEcAfnCibDFiaDPex3Fudo+edh/hnT7siZz8bg" crossorigin="anonymous" data-precedence="design"/>`.
- **Test 10**: `output.test.ts` has no fixture built from the real snapshot pages, so I used the plan's fallback route: the real build's printed line, `Stylesheet integrity: every external stylesheet carries a sha384 integrity and crossorigin, apart from the exact exempt URLs (warning only until 2026-11-30).`, with no warnings, plus the `out/` diff below.

## Commands (run in `website/` unless stated)

| Command | Exit | Key output |
| --- | --- | --- |
| `git rebase origin/rebuild/dotnet-platform` | 0 | `Successfully rebased`; base `266b124` |
| `npm ci` | 0 | only the existing `allow-scripts` notice for esbuild |
| `npx vitest run test/design.test.ts test/output.test.ts` (red) | 1 | `Tests 9 failed \| 53 passed (62)` (above) |
| same, after the fix and the test correction | 0 | `test/output.test.ts`: `Tests 35 passed (35)`; design.test.ts: see the alone run below |
| `npm test` (first run, with another agent's vitest running on this machine) | 1 | `Tests 27 failed \| 460 passed \| 1 skipped (488)`. 26 are `test/screenshot-parity-browser.test.ts` with `Error: listen EADDRINUSE: address already in use 127.0.0.1:4284`. Port 4284 was held by PID 40748, `node … dh-platform-claude-gap-05-test\website\node_modules\vitest\dist\workers\forks.js`: another agent's tester run, not mine, so I did not stop it. The 27th is the design.test.ts 5 s timeout above. |
| `npx vitest run test/design.test.ts test/screenshot-parity-browser.test.ts` (once 4284 was free) | 0 | `Tests 57 passed \| 1 skipped (58)` |
| `npm run typecheck` | 0 | |
| `CONTENT_SOURCE=snapshot PUBLIC_SITE_URL=https://digitalhub.com.eg npm run build` | 0 | `Script integrity: every external script carries a sha384 integrity and crossorigin (warning only until 2026-11-26).` `Stylesheet integrity: every external stylesheet carries a sha384 integrity and crossorigin, apart from the exact exempt URLs (warning only until 2026-11-30).` `Build output checks passed.` |
| `npm run design:check` | 0 | `Loading order: all 10 design sets match the 29 old pages they come from.` `All 25 files match: 24 identical, 1 ported with the recorded change.` |
| `npm run check:csp` | 0 | One report-only `style-src-elem blocked inline` line on `/careers/apply`. The base build gives the same single line (counted: 1 and 1). No integrity or stylesheet violation. The script uses its own fixed ports (4380). |
| `npm audit --audit-level=high` | 0 | `1 moderate severity vulnerability` (`node_modules/fast-uri`, already known); no high |
| Base build: detached worktree `D:\work\DigitalHub\dh-platform-claude-gap-11b-base` at `266b124`, `npm ci`, same build env | 0 | `Build output checks passed.` |
| `out/` diff, base against change | 0 | Same file list. 28 files differ. For every one, removing exactly ` integrity="sha384-mY6asDzXlnHeimHHXw8cavPeArhEcAfnCibDFiaDPex3Fudo+edh/hnT7siZz8bg" crossorigin="anonymous"` makes it byte-identical to the base (`changed=28 other=0`). `out/design/d1ebe4132f8cfa8e/` is the same folder in both. |
| `WEBSITE_TEST_PORT=4231 npx playwright test` (`test:browser`) | 0 | `4 passed`, `25 skipped` (consent and container-gated specs, which skip by design with no container id, as in GAP-11) |
| By hand: `out/` served on 4247, Playwright Chromium on `/` and `/cases/ministry-planning` | 0 | Tabler CSS `200`, `woff2` `200`; the stylesheet's `cssRules` are readable (4910 rules, so it was fetched in CORS mode and passed SRI); an `i.ti-*` element computes `font-family: tabler-icons`; the tabler font face is `loaded`. Integrity or digest console errors: none. One unrelated `404 /undefined` request from a ported design script; the pages are byte-identical to the base apart from the two attributes, so it already exists. My first try used 4232, which was held by a headless Edge from a `dh-csp-*` profile; I moved to 4247 rather than stop it. I stopped my own 4247 server afterwards. |
| `SECTION_COMPARE_PORT=4212 npm run compare:sections` | 1 | `104/119 sections match; 14 accepted; 1 failures (including chrome).` `differs: /careers/apply.html #section`: the apply-form markup difference already recorded in GAP-11, not touched here. |
| `SCREENSHOT_BROWSERS=chromium,firefox SCREENSHOT_PORT=4213 SCREENSHOT_CANDIDATE_PORT=4214 npm run compare:screenshots`, and the same on the base worktree (4216, 4217) | 1 and 1 | Both runs: 156 captures (WebKit not installed, not downloaded). Change: 41 not matching; base: 37. 151 of 156 rows have the same status. The 5 that differ: chromium 1440 `/services/ai-automation` (26 px), chromium 768 `/services/ai-automation` (7542 px), chromium 768 `/services/outsourcing` (7490 px), chromium 390 `/services/data-analytics` (11 px) differ only in the change run, and chromium 390 `/careers/index` is `unstable` instead of `differs`. The same magnitudes occur in the base run on sibling service pages (chromium 1440 `/services/data-analytics` 7537 px, `/services/outsourcing` 26 px, in both runs), and GAP-11 recorded the same services rows flipping between runs at about 7,500 px. Since the HTML differs only by the two attributes and the Tabler CSS and font load in Chromium (row above), I read this as run-to-run noise, not the change. I did not review the report by eye; the tester should look at those four rows in `website/tools/screenshot-parity/output/report.html`. |
| API and e2e tests | NOT RUN | No API, Studio or .NET file touched, so no Release build either. The local e2e harness is broken (brief). Covered by the CI `api` and `e2e` jobs on the pull request. |

## Migrations

None.

## Owner decisions (P-7)

- **O-1: closed.** Relayed by the orchestrator session on 2026-11-22. The owner was asked whether the stylesheet check may exempt exactly one URL, the Poppins Google Fonts CSS, with any other Google Fonts URL still flagged. The owner chose "Accept (Recommended)": "Exempt only that exact Poppins URL, listed by name in the code; anything else is flagged". Note for gate 2: plan-approval condition 4 says context from the orchestrator does not count, and this answer reached me through the orchestrator session, not from the owner directly. The tech lead decides at gate 2 whether that relay is enough. The code follows the answer either way: `SRI_EXEMPT_STYLESHEETS = [POPPINS]`, compared by exact normalised URL.

## Residual risk (unchanged from the plan)

The font files the stylesheet loads by `url()` are not under SRI; CSP `font-src` limits them to `https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@2.44.0/`. Self-hosting is out of scope (design locked).

## Round 2 (2026-12-02)

The coordinator sent the change back for another developer round: the tester stalled and wrote no report, so there are no test-report findings. Two changes were asked for.

1. **Rebase.** `change/GAP-11b` rebased onto `origin/rebuild/dotnet-platform` at `6e2857b` (GAP-05, #82) with no conflicts. New SHAs: plan `7606820`, red tests `bf2c601`, fix `7d1200c`, round-1 record `5b0ae73`.
2. **Blocking date.** `STYLESHEET_SRI_BLOCKING_FROM` was `"2026-11-30"`, which has passed, so the new gate would have failed builds from its first day. The G1 rule requires a new gate to report for seven days first. It is now `"2026-12-10"`. Reason: the expected merge date is 2026-12-03, plus the seven reporting days. Test 9's lower bound moves from `"2026-11-29"` to `"2026-12-10"`, so the test still ties the constant to this date. If the merge slips past 2026-12-03, the date must move again; gate 2 checks this, and the owner should be told the date when asked to confirm the push. `SRI_BLOCKING_FROM` stays `"2026-11-26"`. That date has passed, so the script gate is now blocking: the build prints `(blocking)` and passes, because every external script carries its hash.

### Round 2 commands (in `website/`)

| Command | Exit | Key output |
| --- | --- | --- |
| `git rebase origin/rebuild/dotnet-platform` | 0 | `Successfully rebased`, 4 commits on `6e2857b` |
| `npm ci` | 0 | |
| `npm run typecheck` | 0 | |
| `npm test` | 1 | `Tests 21 failed \| 471 passed \| 1 skipped (493)`. Failure reported before acting on it. Three causes, none in this change: (a) `screenshot-parity-browser.test.ts`: `EADDRINUSE 127.0.0.1:4284`. The port was held by other agents' vitest workers (`dh-platform-claude-d001\website\…orks.js` among them); I stopped none of them. (b) `design.test.ts` design-sources test: `Test timed out in 5000ms` under that load. (c) `no-hiring-system.test.ts` found `/api/careers` in `website/artifacts/section-compare/*` and `website/artifacts/section-comparison.json`. Those are git-ignored files left by my own round-1 `compare:sections` run, so I deleted `website/artifacts/`. No code or test was changed for any of these. |
| `npx vitest run test/design.test.ts test/no-hiring-system.test.ts test/screenshot-parity-browser.test.ts test/output.test.ts` | 1 | `Tests 27 failed \| 67 passed \| 1 skipped (95)`. All 27 are `screenshot-parity-browser.test.ts` with `EADDRINUSE 4284`: the port was taken again between the free check and the start. The design, no-hiring and output tests all passed. |
| `screenshot-parity-browser.test.ts`, retried four more times, the last on its own | 1 each time | Every try failed on `EADDRINUSE 127.0.0.1:4284`. The test fixes its baseline port at 4284 (`baselinePort: 4284`). On the last try the holder was PID 3600, `node ... dh-platform-claude-test\website\...\vitest\dist\workers\forks.js`: another agent's run, which I did not stop. One try collided with my own background loop, which I then left to finish alone. **Not passed in round 2.** This change does not touch that test or the code it covers. It passed in round 1 (`57 passed, 1 skipped` together with design.test.ts). The tester must run it while nothing else holds 4284. The test is named "local only", so I do not expect CI to cover it. |
| `CONTENT_SOURCE=snapshot PUBLIC_SITE_URL=https://digitalhub.com.eg npm run build` | 0 | `Script integrity: … (blocking).` `Stylesheet integrity: every external stylesheet carries a sha384 integrity and crossorigin, apart from the exact exempt URLs (warning only until 2026-12-10).` `Build output checks passed.` |
| `npm run design:check` | 0 | `All 25 files match: 24 identical, 1 ported with the recorded change.` |
| `npm run check:csp` (first run) | 1 | Output not captured (piped to null). Failure reported, not fixed. |
| `npm run check:csp` (two reruns) | 0 on the run whose exit was captured | `Loaded 28 pages`, `The document header matched out/web.config`; the same single report-only `style-src-elem blocked inline` line on `/careers/apply` as in round 1 and on the base. No integrity or stylesheet violation. The script exits 1 only when it throws (a server or browser problem, for example a port in use), not on a report-only violation. I believe the first run hit such a fault, but its message was not captured; the tester should run it again. |
| `npm audit --audit-level=high` | 0 | `1 moderate severity vulnerability`, fast-uri, already known |
| `WEBSITE_TEST_PORT=4233 npx playwright test` | 0 | `4 passed`, `25 skipped` (consent and container-gated, by design) |
| `out/` diff against a base build of `6e2857b` (temporary detached worktree, removed afterwards) | 0 | Same file list; `changed=28 other=0`. Every difference is exactly the two Tabler attributes. |
| Section and screenshot parity | NOT RUN in round 2 | Round 1 results stand. This round changes one date constant in the build check and touches no rendered output; the `out/` diff above shows the pages are the same as on the new base apart from the two attributes. |

## Round 3 (2026-12-02)

The owner resumed the change on 2026-12-02 ("Yes, resume GAP-11b", relayed by the coordinator). Since round 2, #85 (GAP-FAST-URI), #83, #84 and #87 (GAP-11d) have merged. GAP-11d changes `website/scripts/check-output.ts`: it adds SVG script handling and replaces the recursive walk with an explicit stack.

1. **Rebase onto `77d1654`.** There were two conflicts.
   - **`website/test/output.test.ts`** (red-test commit): GAP-11d's describe and mine were both added at the end of the file. I kept both, each closed in full. My first attempt nested my describe inside GAP-11d's, so I aborted that rebase and redid it, before anything was committed on top.
   - **`website/scripts/check-output.ts`** (fix commit):
     - GAP-11d's `ParsedNode`, `SVG_NS`, `XLINK_NS`, `ScriptElement` and its stack-based `scriptElements` are kept byte for byte, and `checkScriptIntegrity` keeps GAP-11d's SVG branch.
     - My round-1 generic `elements(html, tag)` is dropped. In its place is a new `linkElements(html)` that walks the same way: an explicit stack, document order, template content included. It takes HTML-namespace `<link>` only.
     - `hasSha384` stays shared. In `checkScriptIntegrity` it replaces the same inline token test, with the same behaviour.
     - GAP-11d's tests all pass unchanged (`test/output.test.ts` in the 70/70 below).
   - The commits were replayed as they were. The date in the fix commit stays `"2026-11-30"`, and the later commits move it.
   - New SHAs:

     | Commit | SHA |
     | --- | --- |
     | Plan | `869c3a5` |
     | Red tests | `1646792` |
     | Fix | `8febac1` |
     | Round-1 record | `b0b3019` |
     | Round-2 date | `bb56cd8` |
     | Round-2 record | `20464c1` |
     | Round-2 retries | `7fde476` |
2. **Blocking date: `"2026-12-11"`** (`cf8ee8f`).
   - The merge cannot come before about 2026-12-04, and the G1 rule gives a new gate seven days of warnings after its merge. That gives 2026-12-11; nothing in my reasoning points later.
   - Test 9's lower bound is now `>= "2026-12-11"`.
   - If the merge comes after 2026-12-04, the date must move again. Gate 2 checks it, and the owner should be told the date when asked to confirm the push.
   - `SRI_BLOCKING_FROM` stays `"2026-11-26"`, so the script gate blocks, and it passes.

### Round 3 commands (in `website/`)

| Command | Exit | Key output |
| --- | --- | --- |
| `git fetch`; `git rebase origin/rebuild/dotnet-platform` | 0 after resolution | the two conflicts above |
| `npm ci` | 0 | |
| `npm run typecheck` | 0 | |
| `npx vitest run test/output.test.ts test/design.test.ts` | 0 | `Tests 70 passed (70)`: GAP-11, 11c, 11d and 11b checks |
| `npm test` | 0 | `Tests 500 passed \| 1 skipped (501)`. `screenshot-parity-browser.test.ts` passed this time: port 4284 was free. |
| `CONTENT_SOURCE=snapshot PUBLIC_SITE_URL=https://digitalhub.com.eg npm run build` | 0 | `Script integrity: … (blocking).` `Stylesheet integrity: every external stylesheet carries a sha384 integrity and crossorigin, apart from the exact exempt URLs (warning only until 2026-12-11).` `Build output checks passed.` This build ran while `npm test` was running, and both passed. |
| `npm run design:check` | 0 | `All 25 files match: 24 identical, 1 ported with the recorded change.` |
| `npm run check:csp` | 0 | `Loaded 28 pages`; the same single report-only `style-src-elem blocked inline` line on `/careers/apply` as before |
| `npm audit --audit-level=high` | 0 | `found 0 vulnerabilities` (#85 moved fast-uri to 3.1.9) |
| `WEBSITE_TEST_PORT=4234 npx playwright test` | 0 | `4 passed`, `25 skipped` (consent and container-gated, by design) |
| `out/` diff against a base build of `77d1654` (temporary detached worktree `dh-platform-claude-gap-11b-base`, removed afterwards) | 0 | Same file list; `changed=28 other=0`. Only the two Tabler attributes differ. |
| Section and screenshot parity | NOT RUN in round 3 | Round-1 results stand: the rendered pages match the new base except for the two attributes (the `out/` diff above). |

I did not touch the stale tester checkouts `-test` and `-tbase`, and I stopped no process.

## Coverage table

| Item | Source | Status | Evidence |
| --- | --- | --- | --- |
| Tabler stylesheet carries sha384 integrity, derived twice independently and matching | owner request; brief | Done | CDN/openssl and npm tarball/node both give `sha384-mY6a…z8bg`, files byte-identical; test 2 passes |
| Tabler link renders `crossorigin="anonymous"` | brief | Done | test 3 (renderToString) passes; `out/index.html` link quoted above |
| Font files' SRI and CORS position recorded | brief | Done | Residual risk section; Chromium check: woff2 200, font face loaded |
| `check-output.ts` checks external `<link rel=stylesheet>` with parse5 | brief; GAP-11c | Done | `checkStylesheetIntegrity`; tests 5, 6, 8 pass |
| Google Fonts exemption is the exact POPPINS URL only | brief; O-1 | Done | test 7 (Roboto, `http:`, `/css`, evil host all rejected; exact Poppins with `&amp;` accepted); test 1 asserts `[POPPINS]` |
| New gate has its own `STYLESHEET_SRI_BLOCKING_FROM` (merge + 7 days) | G1 rule; condition 1 | Done | `2026-12-11` (round 3: earliest merge about 2026-12-04, plus 7); test 9 asserts `>= "2026-12-11"`; build prints `warning only until 2026-12-11` |
| `SRI_BLOCKING_FROM` stays 2026-11-26; GAP-11/11c tests unchanged and green | GAP-11c | Done | test 9 asserts it; output.test.ts 35/35; `Script integrity` line unchanged |
| Failing tests shown first | brief | Done | `2d9db20`, red run quoted; test correction reported above |
| `npm test`, typecheck, build (snapshot, digitalhub.com.eg), design:check, check:csp pass | brief; condition 2 | Done (round 3: full `npm test` 500 passed, 1 skipped) | Commands table. `npm test`'s 27 failures were port 4284 held by another agent and a load timeout; both files pass alone (57 passed, 1 skipped) |
| Browser suite passes | brief | Done | 4 passed, 25 skipped by design, port 4231 |
| `npm audit --audit-level=high` passes (fast-uri moderate known) | brief | Done | exit 0, 1 moderate (fast-uri) |
| Built `out/` identical to base apart from the new attributes | brief (design locked) | Done | against `266b124` (round 1), `6e2857b` (round 2) and `77d1654` (round 3): each `changed=28 other=0`, same file list |
| Section and screenshot parity with feature/interviewer-portal | brief; CLAUDE.md | Done, with differences that already existed | sections 104/119, one known apply-form difference; screenshots 156 captures, 41 not matching against 37 on the base in the same session; the 5 changed rows are the known services-page noise (Commands table); WebKit not run; tester to check the four services rows by eye |
| API/e2e evidence from CI | brief | Moved to CI | `api` and `e2e` jobs on the pull request; not run locally |
| O-1 answered in the owner's words | P-7 | Done, relayed | Owner's words quoted above, relayed by the orchestrator session, 2026-11-22; gate 2 judges the relay |

Status: READY FOR TEST
