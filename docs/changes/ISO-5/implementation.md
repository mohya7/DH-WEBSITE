# ISO-5 implementation

- Developer, 2 December 2026. Branch `change/ISO-5`, worktree
  `D:\work\DigitalHub\dh-platform-claude-iso-5`. Not pushed.
- Plan: `plan.md` round 2. Gate 1: `plan-approval.md`, `Verdict: APPROVED`, conditions C-1 to
  C-8, with the reviewer's Minors R2-1 to R2-3.
- Track G2, isolation (ADR 0001, accepted 19 November 2026: "accepted").
- The plan's closing status line ("DEP-1 is **not met**") is superseded by `plan-approval.md`:
  F4 merged as `4cb1acc` (#83). The plan itself is not edited.

## 1. Commits

| Commit | Subject | Plan step |
|---|---|---|
| `ecbac24` | ISO-5: Plan | Records, before this round |
| `25ac51b` | ISO-5: Add failing tests for the public forms proxy rule and required API settings | c1, red tests and stubs (B-6) |
| `e747dc1` | ISO-5: Proxy /api/v1/public/<word> to the public forms API and test the forms through it | c2, website and Studio |
| `91c2d36` | ISO-5: Require exact AllowedHosts and known proxies for the public forms API | c3, API settings, after F4 |
| `9475bec` | ISO-5: Set PUBLIC_FORMS_API_URL in CI, run the form tests in the studio job, and document the proxy | c4, CI and docs |
| (records commit) | ISO-5: Record the implementation | this file, and one test literal (section 9, note 4) |

The head SHA is given in the reply to the orchestrator.

## 2. Conditions C-1 to C-3

### C-1, the base

- `git fetch origin`; `git rev-parse origin/rebuild/dotnet-platform` gives
  `77d16540a5198b8ae263d9ebedff85d22b2b8962`.
- `git merge-base HEAD origin/rebuild/dotnet-platform` gives the same SHA. The branch was moved
  onto `77d1654` before any edit, and `ecbac24` (the plan files) sits on it. No further rebase
  was needed; the base has not moved.
- `git branch -vv` shows `change/ISO-5` with no upstream (B-2).

### C-2, the overlap, quoted before editing the shared files

`git diff --name-only 266b124 origin/rebuild/dotnet-platform`, leaving out `docs/changes/**`
(the 59 record files of ADM-04-flake, ADM-12e, GAP-05, GAP-11c-deferred, GAP-11d,
GAP-FAST-URI, GAP-REACT-ROUTER and log-forging-f4):

```
.github/workflows/ci.yml
api/src/DigitalHub.Api/Infrastructure/ConsoleLogSink.cs
api/src/DigitalHub.Api/Infrastructure/LogFormat.cs
api/src/DigitalHub.Api/Infrastructure/LogValueEscaper.cs
api/src/DigitalHub.Api/Program.cs
api/src/DigitalHub.PublicApi/Infrastructure/ConsoleLogSink.cs
api/src/DigitalHub.PublicApi/Infrastructure/LogFormat.cs
api/src/DigitalHub.PublicApi/Infrastructure/LogValueEscaper.cs
api/src/DigitalHub.PublicApi/Program.cs
api/tests/DigitalHub.Api.Tests/ConsoleLogSinkTests.cs
api/tests/DigitalHub.Api.Tests/ContentBundleTests.cs
api/tests/DigitalHub.Api.Tests/LogForgingTests.cs
api/tests/DigitalHub.Api.Tests/UserRoleConcurrencyTests.cs
api/tests/DigitalHub.PublicApi.Tests/ConsoleLogSinkTests.cs
api/tests/DigitalHub.PublicApi.Tests/InfrastructureParityTests.cs
api/tests/DigitalHub.PublicApi.Tests/LogValueEscaperTests.cs
api/tests/DigitalHub.PublicApi.Tests/PublicLogForgingTests.cs
api/tools/DigitalHub.ContentImport/ContentBundle.cs
docs/content-bundle.md
docs/deferred-items.md
studio/package-lock.json
studio/package.json
website/package-lock.json
website/scripts/check-output.ts
website/test/output.test.ts
website/test/parity-gates.test.ts
website/tools/section-compare/accepted-differences.json
website/tools/section-compare/compare.html
```

- `gh pr list --state open --json number,files` gives only `60: studio/e2e/redirects.spec.ts`.
  Not an ISO-5 file.
- F4's real file list, from `git show --stat 4cb1acc`: `ConsoleLogSink.cs`, `LogFormat.cs` and
  `LogValueEscaper.cs` in both APIs' `Infrastructure/`, both `Program.cs` files,
  `ConsoleLogSinkTests.cs` in both test projects, `LogForgingTests.cs`,
  `InfrastructureParityTests.cs`, `LogValueEscaperTests.cs`, `PublicLogForgingTests.cs`, and
  the six `docs/changes/log-forging-f4/*` records.
- **Shared with plan 4.1: exactly the three files gate 1 named**, `ci.yml`, `check-output.ts` and
  `PublicApi/Program.cs`. No other.
- Line numbers, confirmed at `77d1654`:
  - `PublicApi/Program.cs`: the `knownProxies` block is lines 49-54, the forwarded-headers block
    56-72, the `Auth` refusal 39-42. The text ISO-5 replaced (lines 49-54) was byte-for-byte the
    plan's.
  - `check-output.ts`: `renderWebConfig` at line 492, inside `main()` (line 473).
  - `ci.yml`: `studio:` at line 222, `section-compare:` at 316, `website-browser:` at 443; the
    website snapshot build's `PUBLIC_SITE_URL` at line 204.

### C-3, the baselines, from CI run 46872395887

`gh run view 46872395887 --json status,conclusion,headSha,event`:
`{"conclusion":"success","event":"push","headSha":"77d16540a5198b8ae263d9ebedff85d22b2b8962","status":"completed"}`
(it was `in_progress` at first; I waited for it, and took nothing until it ended in `success`).
Artifacts were downloaded to the scratchpad (`iso5-base-46872395887`).

| Suite | Baseline on 77d1654 |
|---|---|
| API, admin (`api-tests.trx`) | `total="624" executed="624" passed="624" failed="0"`; sorted test names sha256 `0613d992653d9b9793a7e4d59953614edeaafa2c905f7bb24cbb88e8366df1f7` (624 names) |
| API, public (`public-api-tests.trx`) | `total="153" executed="153" passed="153" failed="0"`; sorted test names sha256 `56fe4bdbd8264e4edf2bbeb71459406e090c325c8afb2f8262e7000f16db2ef7` (153 names) |
| Website Vitest (`vitest-junit.xml`) | `tests="493" failures="0" errors="0"` |
| Website browser | default: expected 4, skipped 25, unexpected 0, flaky 0; consent: expected 28, skipped 1, unexpected 0, flaky 0 |
| Studio end-to-end (`e2e-junit.xml`) | `tests="34" failures="0" skipped="0" errors="0"` |
| API Release build | `Build succeeded.`, `13 Warning(s)`, `0 Error(s)` |

These replace every number in plan 2.6. The hash is over `testName` values from each
`UnitTestResult`, sorted with `LC_ALL=C sort`, piped to `sha256sum`.

**Expected after ISO-5**, for M-a to M-d: e2e `tests="38"` (34 + E-1 to E-4); public API
`total` 153 + 19 = 172 (the D tests run as 19 cases); admin total 624 with the same name hash;
website Vitest 493 + 11 = 504 (W-1, W-2, W-3 x3, S-1 to S-7, less the replaced test).

## 3. C-4 and C-5: databases and the L0 check

- **No agent database write was run.** Nothing in this round reset, migrated, granted or wrote
  `DigitalHubContent_Test`, `DigitalHubContent_E2e` or `DigitalHubContent`.
- **The L0 script.** The script named in the prompt
  (`...\scratchpad\l0.sh`) was not on disk (`No such file or directory`). I wrote
  `C:\Users\alimo\AppData\Local\Temp\claude\5edc2c132a17319a\843d8246-50fc-43f1-840c-04c1bf9c3785\scratchpad\iso5-l0.sh`.
  It checks `tasklist` for `testhost` or `vstest`, and runs one read-only `SELECT` on
  `sys.dm_exec_sessions` filtered by `database_id` for `DigitalHubContent_Test` and
  `DigitalHubContent_E2e`, excluding its own session. It writes nothing. `--wait` re-checks every
  30 s for up to 30 minutes.
- It ran before every local test, build-and-test and browser run below. Every run printed:

  ```
  L0: tasklist | findstr /i "testhost vstest" -> empty
  L0: sys.dm_exec_sessions on DigitalHubContent_Test and DigitalHubContent_E2e -> 0 other sessions
  L0: CLEAR
  ```

  It never had to wait.
- **C-4, the filtered `DeploymentSettingsTests` run.** Before step 15 I read the test project's
  fixtures: `PublicApi.Tests` has no assembly fixture, module initializer or test framework
  attribute (`grep -rn "AssemblyFixture|ICollectionFixture|ModuleInitializer|TestFramework|assembly:"`
  finds nothing); collection fixtures are per class. `DeploymentSettingsTests` uses no
  `PublicApiFactory` and no `[Collection]`; D-5 builds its own `WebApplicationFactory<Program>`
  with a placeholder connection string (`Database=ISO5_NeverOpened`, no password), and its
  requests stop at host filtering or `PublicRouteGate`, before any store. So the run opens no
  database connection.

### An incident to report

While checking that the new Studio scripts parse, I ran
`node -e "import('./e2e/start-public-api.ts')..."` in `studio/`. Importing that script runs it.
I report it here rather than leave it out.

- What it could do: read `ConnectionStrings:PublicForms` from the user-secrets store (the key is
  there; I listed key names only, never values) and spawn `dotnet run --no-build` for the public
  API in Production.
- What happened: no public API ran. Nothing was built into `artifacts/e2e`
  (`ls artifacts` gives `No such file or directory`), so `--no-build` had nothing to run. Right
  after, `netstat -ano` shows nothing on port 5098, there is no `DigitalHub.PublicApi.exe`
  process, and the only `dotnet.exe` processes are the five MSBuild worker nodes my own Release
  build started at 13:47.
- No SQL statement was sent: the public API opens no connection at startup, and the script runs
  no SQL. Nothing was printed.

## 4. What changed, mapped to plan 4.1

### Website and Studio (c2, with c1's stubs)

| File | Change |
|---|---|
| `website/src/iis/web-config.ts` | `WebConfigOptions.publicFormsApi` is required. `publicFormsApiOrigin` checks the value again (absolute http(s), a host, no user, path, query or fragment). The `Public forms API` rule is written first: `^api/v1/public/([a-z]+)$`, `ignoreCase="false"`, `stopProcessing="true"`, `Rewrite` to `<origin>/api/v1/public/{R:1}`, `appendQueryString="true"`. The `api/v1/public` location block: `allowDoubleEscaping="false"`, `maxAllowedContentLength="10616832"` (`publicFormsMaxRequestBytes`), `existingResponse="PassThrough"`, the three `<remove>` lines, and `Cache-Control: no-store`. `redirectCheckPublicFormsApi = "http://127.0.0.1"`. Header comment rewritten |
| `website/src/iis/public-forms-api.ts` (new) | `readPublicFormsApi(env)`: required, checked by `publicFormsApiOrigin`, and refused when it equals the `PUBLIC_SITE_URL` origin. Throws `WebConfigError` |
| `website/scripts/write-web-config.ts` | Reads the setting, passes it on, logs the origin |
| `website/scripts/check-output.ts` | The comparison render (line 492) passes `readPublicFormsApi()` |
| `website/src/content/check-content.ts` | Passes `redirectCheckPublicFormsApi` |
| `website/tools/public-forms-proxy.mjs` and `.d.mts` (new) | As in plan 3.3: the classifier, `outboundRule`, `forwardTarget` (raw path, raw query), `isLoopbackTarget`, and `createPublicFormsProxy` (self-target refused, 502 `text/plain` on refusal, reset or 15 s, hop-by-hop dropped both ways including names in `Connection`, `Host` kept, connection address appended to `X-Forwarded-For`, bodies streamed) |
| `website/tools/serve-built.mjs` | Builds the proxy from `out/web.config` at startup and offers each request to it first |
| `website/test/web-config.test.ts` | W-1, W-2, a `render` helper; the old test at lines 149-154 replaced by W-1 (P-6 note in the test) |
| `website/test/public-forms-api.test.ts` (new) | W-3 |
| `website/test/public-forms-proxy.test.ts` (new) | S-1 to S-7, on ports 4291 to 4295 |
| `website/README.md` | Documents `PUBLIC_FORMS_API_URL`, and the proxy in `serve-built.mjs` |
| `studio/e2e/env.ts` | `e2ePublicApiPort` (5098), `e2eWebsitePort` (5175) and origins; `publicApiProject`, `e2eArtifactsPath`; `publicFormsConnectionString` (rewritten to `_E2e`, `assertSafeCatalog`, exactly one user key naming `dh_public_forms`, refuses `Integrated Security` true/yes/SSPI, `Trusted_Connection`, `Authentication`, in any case or spacing); `readPublicFormsSetting`; `publicApiProcessEnv` (allow-list plus the nine settings of plan 3.4.1, PATH copied once whatever its case); `assertPublicApiEnv` (the final deny check). `readConnectionString` now reads through a small `userSecret` helper, with the same result |
| `studio/e2e/start-api.ts` | Builds `DigitalHub.PublicApi.csproj` after the admin API; new stage "public forms grants" with the two statements of `docs/security-deployment.md`, made idempotent |
| `studio/e2e/start-public-api.ts` (new) | `dotnet run --no-build --no-launch-profile -c Release` with `publicApiProcessEnv(process.env)`, the project folder as content root. No SQL; prints nothing but the stage |
| `studio/e2e/start-website.ts` (new) | Refuses to start unless `website/out/web.config`'s one outbound target is `${e2ePublicApiOrigin}/api/v1/public/{R:1}` (it prints the build command), then runs `serve-built.mjs` with only `WEBSITE_TEST_PORT` (and `SystemRoot` on Windows) |
| `studio/playwright.config.ts` | Two web servers after the admin API: the public API (ready on its port) and the website (ready on its URL) |
| `studio/e2e/website-forms.spec.ts` (new) | E-1 to E-4 |
| `studio/test/e2eForms.test.ts` (new) | H-1 to H-3 |

### API (c3, after F4)

| File | Change |
|---|---|
| `api/src/DigitalHub.PublicApi/Infrastructure/DeploymentSettings.cs` (new) | `KnownProxies(IConfiguration, IHostEnvironment)`. Strict outside `Development` and `Testing`: `AllowedHosts` set, every `;` entry non-blank and without `*`; at least one `ForwardedHeaders:KnownProxies` entry, every entry a written-out IP address (no range, no bare number). Lenient in `Development` and `Testing`, exactly as before. Messages name the key, never the value |
| `api/src/DigitalHub.PublicApi/Program.cs` | Lines 49-54 became the `DeploymentSettings.KnownProxies` call, with a comment. Lines 56-72 unchanged. `using System.Net;` (line 1) is now unused; I left it, to keep the edit to the approved lines |
| `api/src/DigitalHub.PublicApi/appsettings.json` | `ForwardedHeaders` and `AllowedHosts` removed |
| `api/src/DigitalHub.PublicApi/appsettings.Development.json` (new) | `{ "AllowedHosts": "*" }` only. See section 9, note 1 |
| `api/tests/DigitalHub.PublicApi.Tests/PublicApiFactory.cs` | `UseSetting("AllowedHosts", "*")` |
| `api/tests/DigitalHub.PublicApi.Tests/DeploymentSettingsTests.cs` (new) | D-1 to D-7 (19 cases) |
| `api/tests/DigitalHub.PublicApi.Tests/PublicContactTests.cs` | Comment only (R2-3), line 188 |

### CI and docs (c4)

- `.github/workflows/ci.yml`:
  - `website`, "Snapshot build": `PUBLIC_FORMS_API_URL: http://127.0.0.1:5098`.
  - `studio`: `ConnectionStrings__PublicForms` (`dh_public_forms`, the workflow-only
    `CiOnlyForms2026Passw0rd` the `api` job already uses); `cache-dependency-path` adds
    `website/package-lock.json`; the login step is renamed "Create the restricted logins for the
    end-to-end APIs" and also runs `CREATE LOGIN [$FORMS_LOGIN] ...`; new steps "Website
    dependencies for the form tests" (`npm ci`) and "Website snapshot build for the form tests",
    both in `website/`, with `PUBLIC_FORMS_API_URL: http://127.0.0.1:5098`.
  - `website-browser` job env: `PUBLIC_FORMS_API_URL: http://127.0.0.1:5098`.
  - No action, pin, runner or `continue-on-error` change.
- `docs/security-deployment.md`: new section "Public forms API: the website proxy and its required
  settings", covering every point in plan 4.1; the old two paragraphs at lines 200-207 now point
  to it.

### Not changed (plan 4.2)

`api/src/DigitalHub.Api/**`, `DigitalHub.Forms`, migrations, `studio/src/**`,
`studio/public/web.config`, `packages/`, `.github/security/`, the existing browser specs and
`expected.json`, `accepted-differences.json`. `git diff --name-only ecbac24..HEAD` lists only the
files in the tables above.

## 5. Red first (c1, `25ac51b`)

Every new module existed as a stub throwing `not implemented (ISO-5)` (`public-forms-api.ts`,
`public-forms-proxy.mjs`, the new `env.ts` functions, `DeploymentSettings.KnownProxies`); the new
`env.ts` port constants were empty strings; `WebConfigOptions` took an optional, ignored
`publicFormsApi`. Both typechecks passed on c1 (`npm run typecheck` exit 0, `npx tsc -b` exit 0).

**Website** — `npx vitest run test/web-config.test.ts test/public-forms-api.test.ts test/public-forms-proxy.test.ts`,
exit 1, `Tests 12 failed | 11 passed (23)` (the 11 are the existing `web.config` tests):

| Test | Red reason |
|---|---|
| W-1 proxies /api/v1/public/* ... and nothing else | `expected [] to deeply equal [ Array(1) ]`: no outbound target, the option is ignored |
| W-2 the public forms path passes the API's answers through ... | `expected -1 to be greater than -1`: no location block |
| W-3 is refused when unset ... | `expected error to be instance of WebConfigError` (the stub's plain `Error`) |
| W-3 accepts an absolute http(s) origin ... | `Error: not implemented (ISO-5)` |
| W-3 is checked again by the web.config renderer | `expected function to throw an error, but it didn't` |
| S-1, S-2, S-3, S-4, S-5, S-7 | `Error: not implemented (ISO-5)` |
| S-6 refuses at startup a target that is the server itself | `expected [Function] to throw error matching /itself/ but got 'not implemented (ISO-5)'` |

**Studio** — `npx vitest run test/e2eForms.test.ts`. On the first red run the H-1 refusal test
passed, because the stub refuses everything. I added one line to it before committing c1, so it
first shows that the good value is accepted; that is what makes the refusals mean something.
The committed run: exit 1, `Tests 6 failed (6)`:

| Test | Red reason |
|---|---|
| H-1 is rewritten to DigitalHubContent_E2e ... | `Error: not implemented (ISO-5)` |
| H-1 refuses Windows or directory sign-in ... | `Error: not implemented (ISO-5)` (the accept line) |
| H-2 keeps only the allow-listed variables ... | `Error: not implemented (ISO-5)` |
| H-2 refuses an environment that carries an Auth setting ... | `Error: not implemented (ISO-5)` |
| H-3 are four different ports by default | `expected [ '5099', '5174', '', '' ] to deeply equal [ '5099', '5174', '5098', '5175' ]` |
| H-3 follow DH_E2E_PUBLIC_API_PORT ... | `expected '' to be 'http://127.0.0.1:4298'` |

**API** — R2-2 is met locally: Application Control allowed the Release test binaries.
`dotnet build DigitalHub.slnx -c Release`: `Build succeeded.`, `13 Warning(s)`, `0 Error(s)`, exit 0.
`dotnet test tests/DigitalHub.PublicApi.Tests/DigitalHub.PublicApi.Tests.csproj -c Release --no-build --filter "FullyQualifiedName~DeploymentSettingsTests"`,
exit 1: `Failed!  - Failed: 18, Passed: 1, Skipped: 0, Total: 19`. Per case (from the `.trx`):

| Test | Outcome on c1 | Reason |
|---|---|---|
| D1 Production without AllowedHosts | Failed | `Expected: typeof(System.InvalidOperationException) Actual: typeof(System.NotImplementedException)` |
| D2 x6 (`*`, empty, spaces, `forms.test.invalid;*`, `*.test.invalid`, `forms.test.invalid;;`) | Failed | same |
| D3 Production without KnownProxies | Failed | same |
| D4 x3 (`not-an-ip`, empty, `127.0.0.1/8`) | Failed | same |
| D5 Production does not start with a wildcard AllowedHosts | Failed | `Assert.ThrowsAny() Failure: No exception was thrown`: the API still starts with `*` |
| D5 Production starts with both settings and answers only its host | **Passed** | Expected: host filtering already works when `AllowedHosts` is given; this half is the positive control. Its red companion is the wildcard case above |
| D6 strict x3 (`Staging`, `Prod`, unset) | Failed | `NotImplementedException` |
| D6 Development and Testing x2 | Failed | `System.NotImplementedException : not implemented (ISO-5)` |
| D7 committed settings | Failed | `Assert.DoesNotContain() Failure ... Collection: [···, "Apply", "Email", "ForwardedHeaders", "Security", "AllowedHosts"]` |

The E tests have no red run, as plan 5.3 states: on c1 the harness cannot start.

## 6. Green, and the checks of plan 5.2

Every run below was preceded by the L0 check (section 3).

**Website** (in `website/`):

| # | Command | Exit | Result |
|---|---|---|---|
| 1 | `npm ci` | 0 | `found 0 vulnerabilities` |
| 2 | `npm run typecheck` | 1, then 0 | First run on c2 failed: `test/web-config.test.ts(21,49): error TS2741: Property 'publicFormsApi' is missing ...` and three more in the `render` helper, now that the option is required. Fixed in the helper's type only (`Partial<WebConfigOptions>`); no assertion changed. Then exit 0 |
| 3 | `npx vitest run test/web-config.test.ts test/public-forms-api.test.ts test/public-forms-proxy.test.ts` | 0 | `Test Files 3 passed (3)`, `Tests 23 passed (23)`; every W and S test listed as passed |
| 4 | `npx vitest run` | see below | See below |
| 5 | `npm run design:check` | 0 | `All 25 files match: 24 identical, 1 ported with the recorded change.` |
| 6 | `CONTENT_SOURCE=snapshot PUBLIC_SITE_URL=https://digitalhub.com.eg npm run build`, `PUBLIC_FORMS_API_URL` unset | 1 | Stops at `webconfig`: `PUBLIC_FORMS_API_URL is not set. Set PUBLIC_FORMS_API_URL to the public forms API origin, for example http://127.0.0.1:5098.` |
| 7 | `CONTENT_SOURCE=snapshot PUBLIC_SITE_URL=https://digitalhub.com.eg PUBLIC_FORMS_API_URL=http://127.0.0.1:4298 npm run build` | 0 | `web.config: /api/v1/public/<word> is proxied to the public forms API at http://127.0.0.1:4298, and nothing else is.`; `check-output`: `web.config: 0 redirect(s), report-only content security policy, custom 404 and 500.` |
| 8 | `grep -n 'Public forms API\|api/v1/public\|maxAllowedContentLength\|allowDoubleEscaping' out/web.config` | 0 | Lines 20-22: the rule, `<match url="^api/v1/public/([a-z]+)$" ignoreCase="false" />`, `<action type="Rewrite" url="http://127.0.0.1:4298/api/v1/public/{R:1}" appendQueryString="true" />`; line 76 `<location path="api/v1/public">`; 79 `allowDoubleEscaping="false"`; 80 `maxAllowedContentLength="10616832"` |
| 9 | `WEBSITE_TEST_PORT=4277 npx playwright test` on the default build (step 7), then on a consent build (`SNAPSHOT_SETTINGS_FIXTURE=consent`, same settings), JSON reports; then `BROWSER_TESTS_BLOCKING_FROM=2026-11-18 node tools/browser-suite/check-report.mjs tools/browser-suite/expected.json default=... consent=...` | 0, 0, 0 | Default `4 passed`, `25 skipped`; consent `28 passed`, `1 skipped`; check: `browser suite: 29 tests; default 4 passed, 25 skipped as expected; consent 28 passed, 1 skipped as expected; 0 failures`. Stats: default expected 4, skipped 25, unexpected 0, flaky 0; consent 28, 1, 0, 0. **Equal to the baseline.** Chromium was already installed locally |
| 10 | `npm audit --audit-level=high` | 0 | `found 0 vulnerabilities` |

**Step 4, the full website Vitest.** Run twice, exit 1 both times, and both times **only** `test/screenshot-parity-browser.test.ts`
failed. That file is unchanged by ISO-5 and is "LOCAL ONLY" (it needs Chromium; CI skips it).

- Run 1 (on c2): `Test Files 1 failed | 26 passed (27)`, `Tests 7 failed | 496 passed | 1 skipped (504)`.
- Run 2 (at head): `Tests 20 failed | 483 passed | 1 skipped (504)`, with
  `Error: listen EADDRINUSE: address already in use 127.0.0.1:4284`. Port 4284 is held by
  PID 37584, a `node.exe` started at 14:09 running Vitest from
  `D:/work/DigitalHub/dh-platform-claude-local-ports-test/website`: another agent's worktree,
  running the same suite at the same time. I did not start it and did not stop it.
- The same file run alone (`npx vitest run test/screenshot-parity-browser.test.ts`), exit 0:
  `Tests 30 passed | 1 skipped (31)`.
- Every other file passed in both runs. The total, 504, is the baseline 493 plus the 11 new
  website tests. In CI this file is skipped, so M-c expects `tests="504"` with `failures="0"`.

**Studio** (in `studio/`):

| # | Command | Exit | Result |
|---|---|---|---|
| 11 | `npm ci`; `npx tsc -b` | 0; 0 | `found 0 vulnerabilities`; no output |
| 12 | `npx vitest run test/e2eForms.test.ts` | 0 | `Tests 6 passed (6)` (H-1 x2, H-2 x2, H-3 x2) |
| 12 | `npm test` | 0 | `Test Files 17 passed (17)`, `Tests 124 passed (124)` |
| 13 | `npm audit --audit-level=high` | 0 | `found 0 vulnerabilities` |
| — | `npx playwright test --list e2e/website-forms.spec.ts` (loads the config, starts nothing) | 0 | `Total: 4 tests in 1 file`: `ISO-5 contact`, `ISO-5 apply`, `ISO-5 routing`, `ISO-5 hosts` |

**API** (in `api/`, on c3):

| # | Command | Exit | Result |
|---|---|---|---|
| 14 | `dotnet build DigitalHub.slnx -c Release` | 0 | `Build succeeded.`, `13 Warning(s)`, `0 Error(s)`. Equal to the baseline (13) |
| 15 | `dotnet test tests/DigitalHub.PublicApi.Tests/DigitalHub.PublicApi.Tests.csproj -c Release --no-build --filter "FullyQualifiedName~DeploymentSettingsTests"` | 0 | `Passed!  - Failed: 0, Passed: 19, Skipped: 0, Total: 19`; every case in the table of section 5 passed, D5 both halves included |
| 16 | The full API suites | — | **NOT RUN.** They need `DigitalHubContent_Test`, and C-4 forbids agent database writes. Covered by the CI `api` job (M-b) |

**Not run locally:**

- **End-to-end** (`npx playwright test` in `studio/`): **NOT RUN.** It resets, migrates and grants
  `DigitalHubContent_E2e` and needs the `dh_public_forms` server login and its user there (C-4).
  For the orchestrator, only on the owner's words: no other session on `_E2e`; the elevated
  account creates the `dh_public_forms` login on the local server (it holds a secret, so the
  owner); `ConnectionStrings:PublicForms` is already in the API's user-secrets; build the website
  with `PUBLIC_FORMS_API_URL=http://127.0.0.1:<DH_E2E_PUBLIC_API_PORT>`; set the `DH_E2E_*` ports
  to 42xx; then `npx playwright test` in `studio/`. Covered in CI by the `studio` job (M-a).
- **actionlint**: NOT RUN, not installed locally (`command -v actionlint` finds nothing).
  Covered by the Workflow lint workflow (M-e).
- **gitleaks**: NOT RUN, not installed locally. Covered by the Security workflow (M-e).
- **Semgrep**: NOT RUN. `semgrep 1.180.0` is installed, but the CI command pulls its rule packs
  from the registry. Covered by the Security workflow's `semgrep` job (M-e).

## 7. Migrations

None. No migration file changed, and the model snapshot is unchanged. The `dh_public_forms` user
and its role membership in `_E2e` are the harness's environment step (`start-api.ts`, stage
"public forms grants"), after the existing `AddPublicFormsRole` migration; they were not run
locally (section 6).

## 8. Reviewer's Minors (C-6)

- **R2-1.** E-4 sends with `node:http` to `127.0.0.1:<e2ePublicApiPort>/x` with an explicit
  `Host` header: `Host: localhost` must get 400; `Host: 127.0.0.1` must get 404 with code
  `not_found`. The connection never depends on how `localhost` resolves.
- **R2-2.** The red run of the D tests was taken locally on c1 (section 5), and the green run on
  c3 (section 6, step 15). Application Control did not block them. No orchestrator control run
  is needed.
- **R2-3.**
  - The name stays `DeploymentSettings.KnownProxies`. The one startup call checks both
    `AllowedHosts` and `ForwardedHeaders:KnownProxies`; this is stated in its XML doc comment and
    in the comment above the call in `Program.cs`.
  - `PublicContactTests.cs:188` now reads "The Testing and Development behaviour:
    `ForwardedHeaders:KnownProxies` is empty, ...". Only the comment changed.

## 9. Notes for the tester

1. **`appsettings.Development.json` is matched by `.gitignore`** (`.gitignore:37:appsettings.*.json`,
   from `git check-ignore -v`). The plan names this new file, and D-7 requires it, so I added it
   with `git add -f`. It holds only `"AllowedHosts": "*"`, no secret. `.gitignore` is unchanged.
   Without the file in git, CI's D-7 would fail; the API would still default to `*` in
   Development.
2. **`IsPlainAddress`.** In strict mode only, a proxy entry must be written as a dotted or colon
   address with no `/` and no surrounding spaces, because `IPAddress.TryParse` also accepts a bare
   number such as `10`. This is stricter than "a valid IP address", in the fail-closed direction.
   Development and Testing keep the old `TryParse`-only behaviour (D-6).
3. **The full website Vitest run.** Only the unchanged, local-only screenshot-parity browser file failed, from a port clash with another worktree's concurrent run; alone it passes. See step 4 in section 6.
4. **One test literal changed after c1.** S-7's `Proxy-Authorization` value was `Basic` plus a
   base64 of a user and password; it is now `Basic aXNvNQ==` (base64 of `iso5`), so no scanner
   reads it as a credential. Only the literal changed; it is in the records commit. After it, `npx vitest run test/public-forms-proxy.test.ts` (L0 clear first): exit 0, `Tests 7 passed (7)`.
5. **`check-content.ts`** passes the placeholder `http://127.0.0.1`. The ADM-02 API test
   (`ApiAcceptedContentTests`) runs that check; it keeps only redirect errors, so the placeholder
   is never served.
6. **Line endings.** Some edits were written with LF into files that are CRLF in the working
   copy; git normalises them (`LF will be replaced by CRLF` warnings). The committed blobs are LF,
   as before.
7. The website `out/` left in the worktree is the consent build from step 9. It is ignored.

## 10. Coverage table

| Item | Source | Status | Evidence |
|---|---|---|---|
| The generated `web.config` has exactly one proxy rule, `/api/v1/public/<word>` to the public API | Refinement plan line 216; ADR 0001 point 6; owner's request | Done | W-1 red on `25ac51b`, green on `e747dc1`; S-1; build step 7 and the `grep` of step 8 |
| Nothing else is proxied; no route to the admin API; no encoded path escapes the prefix | ADR 0001 point 6; review F-1 | Done locally; E-3 Pending CI (M-a) | W-1 (16 non-matching raw paths), S-2, S-3; E-3 written, run in CI |
| The contact browser test passes against the public API | Refinement plan line 216 | Pending CI, M-a | E-1 `ISO-5 contact` listed by `playwright test --list`; not run locally (C-4) |
| The apply browser test passes against the public API | Refinement plan line 216 | Pending CI, M-a | E-2 `ISO-5 apply` listed; not run locally (C-4) |
| The website e2e form tests run through the generated rule | Owner's request; refinement plan line 270 | Pending CI, M-a | `start-website.ts` refuses any other target; `serve-built.mjs` uses `out/web.config`'s rule; S-1 to S-7 green |
| `AllowedHosts` and `KnownProxies` required outside Development and Testing, with no default and no `*`; values at deploy | O-1, "Set them in ISO-5"; ISO-2 hand-off items 1 and 2 | Done | D-1 to D-7: 18 of 19 red on `25ac51b`, 19 of 19 green on `91c2d36`; `docs/security-deployment.md` must-set section |
| The `dh_public_forms` user and membership in `_E2e`, and the login on the e2e server | ISO-3 hand-off | Done in code; Pending CI, M-a | `start-api.ts` "public forms grants"; `ci.yml` login step. Not run locally (C-4) |
| The e2e public API runs as `dh_public_forms`, in Production, with no `Auth` or other connection string | ISO-3 hand-off; ADR 0001 point 1; review F-6 | Done | H-1, H-2 red on `25ac51b`, green on `e747dc1` |
| The API's own 413 page is shown up to 10 MiB; double escaping is refused | `docs/security-deployment.md`; review F-1, F-2 | Done (IIS behaviour is ISO-6's residual) | W-2 (`5308416 < 10616832 <= 10616832`, `CvFile.cs` constants read) |
| The proxy model's failure modes are handled | Review F-7 | Done | S-4 to S-7 |
| G2 checklist; ISO-4 not merged before ISO-5 | `docs/changes/README.md` | Done | No ISO-4 branch or pull request (gate 1); route and permission suites Pending CI, M-b |
| Existing suites equal the post-F4 baselines | 5.0; review F-4 | Partly done; rest Pending CI | Website browser stats equal (step 9); API build warnings equal (13); full API suites and e2e Pending CI (M-a, M-b) |
| DEP-1: F4 merged before gate 1; rebased; overlap re-checked | ISO-2 `delivery-approval.md`; O-2, "Run F4 fix now" | Done | `4cb1acc` on the base; section 2 |

Round 1 status was READY FOR TEST at `22c1817`. Test round 1 (`test-report.md`) returned
`Verdict: CHANGES NEEDED`. Round 2 follows.

## 11. Rework, round 2 (test round 1 findings)

- `606b1a3` ISO-5: Add test report, round 1 (the tester's file, committed unchanged).
- `8222eb7` red tests; `d42d2ba` the fix. Files: `DeploymentSettingsTests.cs`,
  `DeploymentSettings.cs` and `docs/security-deployment.md`, all in plan 4.1. No file
  outside the plan's list was needed.
- The L0 check printed `L0: CLEAR` before each build and test run. No database write.

### F-1, Major: other any-host forms in `AllowedHosts`

- **Framework rule checked.** ASP.NET Core's `HostFilteringMiddleware` normalises each
  `AllowedHosts` entry with `HostString.ToUriComponent()` and treats `*`, `[::]` and `0.0.0.0`
  as top-level wildcards that allow any host. Entries starting `*.` are subdomain wildcards.
  Every form containing `*` was already refused.
- **Fix.** `CheckAllowedHosts` now also refuses an entry whose normalised form is `*`, `[::]` or
  `0.0.0.0`, and any entry whose host, with brackets removed, parses as `IPAddress.Any` or
  `IPAddress.IPv6Any` (so `::` and `[0:0:0:0:0:0:0:0]` too). An entry that cannot be
  normalised is refused (fail closed). The message names the key and the forms, never the
  value.
- **Tests.** D-2 gains `0.0.0.0`, `[::]`, `forms.test.invalid;[::]`,
  `forms.test.invalid;0.0.0.0`, `::`, `[0:0:0:0:0:0:0:0]`. D-5's "does not start" case is now a
  theory over `*`, `0.0.0.0`, `[::]` and `forms.test.invalid;[::]`, through the real host, as
  the tester reproduced it.
- **Docs.** `docs/security-deployment.md` names `0.0.0.0`, `[::]` and other unspecified
  addresses as refused, and why.

### F-2, Minor: non-canonical proxy addresses

- **Fix.** In strict mode an entry must equal `address.ToString()` of its parsed address
  (`IsCanonical` replaces `IsPlainAddress`). That refuses `127.1`, `0x7f.0.0.1`, `010.0.0.1`
  (read by .NET as `8.0.0.1`), a bare number, an uncompressed or upper-case IPv6, a range and
  surrounding spaces. Development and Testing are unchanged (D-6).
- **Tests.** D-4 gains `127.1`, `0x7f.0.0.1`, `010.0.0.1`, `10`, `0:0:0:0:0:0:0:1`,
  `::FFFF:127.0.0.1`. A new theory, D-4 "accepts a canonical address", checks `127.0.0.1`,
  `10.0.0.5`, `::1` and `2001:db8::1` still start. The harness's `127.0.0.1` is canonical.
- **Docs.** The deploy notes give the canonical forms and the refused ones.

### F-3, Minor: spaces around an `AllowedHosts` entry

- **Fix.** An entry that differs from its trimmed form is refused at startup, like the
  proxy entries.
- **Tests.** D-2 gains ` forms.test.invalid`, `forms.test.invalid ` and
  `forms.test.invalid; other.test.invalid`.

### Red and green

| Run | Command | Exit | Result |
|---|---|---|---|
| Build | `dotnet build DigitalHub.slnx -c Release` (before and after the fix) | 0, 0 | `13 Warning(s)`, `0 Error(s)` both times; equal to the baseline |
| Red, on `8222eb7` | `dotnet test tests/DigitalHub.PublicApi.Tests/DigitalHub.PublicApi.Tests.csproj -c Release --no-build --filter "FullyQualifiedName~DeploymentSettingsTests"` | 1 | `Failed: 17, Passed: 24, Total: 41`. Failed: D-2 `0.0.0.0`, `[::]`, `forms.test.invalid;[::]`, `forms.test.invalid;0.0.0.0`, `::`, `[0:0:0:0:0:0:0:0]`, ` forms.test.invalid`, `forms.test.invalid `, `forms.test.invalid; other.test.invalid`; D-4 `127.1`, `0x7f.0.0.1`, `010.0.0.1`, `0:0:0:0:0:0:0:1`, `::FFFF:127.0.0.1`; D-5 `0.0.0.0`, `[::]`, `forms.test.invalid;[::]`. Every new negative row was red except D-4 `10`, which the old check already refused (kept as a regression row). The four canonical-address rows passed, as positive controls must |
| Green, on `d42d2ba` | same | 0 | `Passed!  - Failed: 0, Passed: 41, Skipped: 0, Total: 41` |

The public API's CI total moves from the expected 172 to **194** (153 + 41 D cases). The
admin total and name hash are unchanged. The full API suites are still NOT RUN locally (C-4);
the CI `api` job covers them (M-b). Website and Studio are unchanged in this round.

### Observations, recorded and not changed

- **O-a.** `readPublicFormsApi` refuses only the exact `PUBLIC_SITE_URL` origin, not a `www.`
  variant or the other scheme. A wrong value breaks the forms and leaks nothing; the Phase D
  deploy checklist (ISO-6) sets the real value.
- **O-b.** In the test proxy, a client `Connection: host` makes the proxy drop `Host`, and a
  raw `#` after `?` is forwarded in the query. Test-tool fidelity only; the target stays
  fixed and loopback.
- **O-c.** `website/browser-tests/consent.spec.ts:6` documents a build command without
  `PUBLIC_FORMS_API_URL`. That file is out of scope (plan 4.2); left for a later change.

### Coverage row updated

| Item | Source | Status | Evidence |
|---|---|---|---|
| `AllowedHosts` and `KnownProxies` required outside Development and Testing, with no default and no `*` or other any-host form; canonical proxy addresses; values at deploy | O-1, "Set them in ISO-5"; test round 1 F-1 to F-3 | Done | D tests 17 red on `8222eb7`, 41 of 41 green on `d42d2ba`; deploy notes updated |

Status: READY FOR TEST
