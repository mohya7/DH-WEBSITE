# ISO-5 test report

- Tester (Claude Code), on a detached checkout. I did not build this change.
- Track: G2, isolation (ADR 0001, accepted 19 November 2026: "accepted").
- Records read: `docs/changes/README.md`, `AGENTS.md`, `ENGINEERING_STANDARDS.md`, and
  `plan.md` (round 2), `plan-review.md`, `plan-approval.md` (C-1 to C-8) and
  `implementation.md` in this folder.

## Round 1

- **Commit tested:** `22c18178d4a9248348218564e17139da70420537` (head of `change/ISO-5`), on
  base `77d1654` (CI run 46872395887, `success`, the baseline run).
- **Red commit:** `25ac51b9bf608985dd99552e56c2bc6f563c517e`.
- **Checkouts:** `git -C D:\work\DigitalHub\dh-platform worktree add --detach
  D:\work\DigitalHub\dh-platform-claude-iso-5-test 22c18178...` and a second, for the red run,
  `...-claude-iso-5-red` at `25ac51b`. Both were removed at the end. Nothing was committed or
  pushed, and no source, test, lockfile or workflow was edited.
- **Databases:** none written. No reset, migration, grant or insert on any database. The only
  SQL statement sent was the L0 script's read-only `SELECT` on `sys.dm_exec_sessions`.
- **Ports:** 4277, 4284 and 4285 (Vitest's own), 4290, 4296, 4297 and 4298. Every process I started
  was stopped (see "Process note").

### L0 stopping check

Script: `...\scratchpad\iso5-l0.sh` (read it first: `tasklist | grep -i testhost|vstest`, and
one `SELECT ... FROM sys.dm_exec_sessions WHERE database_id IN (DB_ID('..._Test'),
DB_ID('..._E2e'))`; it writes nothing).

- At the start: `L0: CLEAR`.
- Before the D-test red run it was **not clear**:
  ```
  L0: test processes running:
  testhost.exe                 23516 Console ...
  L0: SQL sessions on the test databases:
  DigitalHubContent_Test 3
  ```
  PID 23516 was another agent's run
  (`D:\work\DigitalHub\dh-platform-claude-adm-04-stall\api\tests\DigitalHub.Api.Tests\...\testhost.exe`,
  started 14:15). I did not touch it. I waited with `iso5-l0.sh --wait`. It ended `L0: CLEAR`,
  exit 0, at 14:16:56, and then I ran the D tests.
- **My own lapse, reported:** the full website Vitest run (check 4 below) started on a line
  whose L0 output showed `DigitalHubContent_Test 3`, because that command did not stop on a
  dirty check. The website Vitest suite opens no database and no test host, so it could not
  disturb those sessions. From then on, every run was gated on `L0: CLEAR`, and every later
  check printed it.
- Idle MSBuild worker nodes (five `dotnet.exe ... MSBuild.dll /nodemode:1`, started 13:47, the
  developer's) were present throughout. They are not test hosts, and I left them alone.

### 1. The red tests were red (at `25ac51b`), and green at the head

| Suite | Command | Exit | Result |
|---|---|---|---|
| Website W, S | `npx vitest run test/web-config.test.ts test/public-forms-api.test.ts test/public-forms-proxy.test.ts` | 1 | `Tests  12 failed \| 11 passed (23)`. W-1 `expected [] to deeply equal [ Array(1) ]`; W-2 `expected -1 to be greater than -1`; W-3 `expected error to be instance of WebConfigError`, `not implemented (ISO-5)`, `expected function to throw an error, but it didn't`; S-1 to S-5 and S-7 `Error: not implemented (ISO-5)`; S-6 `expected [Function] to throw error matching /itself/ but got 'not implemented (ISO-5)'`. Matches `implementation.md` section 5 |
| Studio H | `npx vitest run test/e2eForms.test.ts` | 1 | `Tests  6 failed (6)`. H-1 and H-2 `not implemented (ISO-5)`; H-3 `expected [ '5099', '5174', '', '' ] to deeply equal [ '5099', '5174', '5098', '5175' ]` and `expected '' to be 'http://127.0.0.1:4298'`. Matches |
| API D | `dotnet build DigitalHub.slnx -c Release` then `dotnet test tests/DigitalHub.PublicApi.Tests/DigitalHub.PublicApi.Tests.csproj -c Release --no-build --filter "FullyQualifiedName~DeploymentSettingsTests"` | 0; 1 | Build: `13 Warning(s)`, `0 Error(s)`. Test: `Failed!  - Failed: 18, Passed: 1, Skipped: 0, Total: 19`. All of D1 to D4, D6 and D7 failed, as did D5 "does not start with a wildcard". The one pass is D5's positive control, as the record says |

Each red failure is the test's own assertion, or the stub's `not implemented (ISO-5)` the plan
(F-8) allows. Between red and head, the only test changes are `Partial<WebConfigOptions>` in
`render`'s type and the S-7 literal (`git diff 25ac51b..HEAD -- website/test studio/test
api/tests/.../DeploymentSettingsTests.cs`). No assertion was weakened.

Before the D runs, I read the test project (C-4). `grep -rn "AssemblyFixture|ModuleInitializer|TestFramework|assembly:|Collection("`
shows only the `[Collection("PublicFormsSql")]` classes. `DeploymentSettingsTests` has none,
and its factory uses `Database=ISO5_NeverOpened` and never reaches a store.

**Green at the head:** website W and S `Tests  23 passed (23)`, exit 0; Studio H
`Tests  6 passed (6)`; API D `Passed!  - Failed: 0, Passed: 19, Skipped: 0, Total: 19`, exit 0.

### 2. The test plan (plan 5.2), at the head

| # | Command (in) | Exit | Relevant output |
|---|---|---|---|
| 1 | `npm ci` (website, studio) | 0, 0 | — |
| 2 | `npm run typecheck` (website) | 0 | — |
| 3 | the three website files | 0 | `Tests  23 passed (23)` |
| 4 | `npx vitest run` with the JUnit reporter (website) | 1 | `<testsuites ... tests="504" failures="22" errors="0">`. The only failing suite is `test/screenshot-parity-browser.test.ts` (31 tests, 22 failures), with `EADDRINUSE` 66 times. Port 4284 was held by PID 3924, another agent's Vitest (`D:/work/DigitalHub/dh-platform-claude-local-ports-test/website`, started 14:13). Every other file passed. 504 = baseline 493 + 11, as the record expects |
| 4b | `npx vitest run test/screenshot-parity-browser.test.ts` (website), once 4284 was free | 0 | `Test Files  1 passed (1)`, `Tests  30 passed \| 1 skipped (31)`. The failure in check 4 was the port clash only |
| 5 | `npm run design:check` | 0 | `All 25 files match: 24 identical, 1 ported with the recorded change.` |
| 6 | `env -u PUBLIC_FORMS_API_URL CONTENT_SOURCE=snapshot PUBLIC_SITE_URL=https://digitalhub.com.eg npm run build` | 1 | `PUBLIC_FORMS_API_URL is not set. Set PUBLIC_FORMS_API_URL to the public forms API origin, for example http://127.0.0.1:5098.` |
| 7 | `CONTENT_SOURCE=snapshot PUBLIC_SITE_URL=https://digitalhub.com.eg PUBLIC_FORMS_API_URL=http://127.0.0.1:4298 npm run build` | 0 | `web.config: /api/v1/public/<word> is proxied to the public forms API at http://127.0.0.1:4298, and nothing else is.`; check-output `web.config: 0 redirect(s), report-only content security policy, custom 404 and 500.` |
| 8 | `grep -n 'Public forms API\|api/v1/public\|maxAllowedContentLength\|allowDoubleEscaping\|type="Proxy"\|url="http' out/web.config` | 0 | 20 `<rule name="Public forms API" stopProcessing="true">`; 21 `<match url="^api/v1/public/([a-z]+)$" ignoreCase="false" />`; 22 `<action type="Rewrite" url="http://127.0.0.1:4298/api/v1/public/{R:1}" appendQueryString="true" />`; 76 `<location path="api/v1/public">`; 79 `allowDoubleEscaping="false"`; 80 `maxAllowedContentLength="10616832"`. `grep -c 'url="http'` = **1**. No `type="Proxy"`. The other actions are `{R:1}.html`, a 404 `CustomResponse` and the outbound CSP header rule. The forms rule is first |
| 9 | `WEBSITE_TEST_PORT=4277 npx playwright test --reporter=list,json` on the default build, then on a `SNAPSHOT_SETTINGS_FIXTURE=consent` build; `BROWSER_TESTS_BLOCKING_FROM=2026-11-18 node tools/browser-suite/check-report.mjs tools/browser-suite/expected.json default=... consent=...` | 0, 0, 0 | Default `4 passed`, `25 skipped`; consent `28 passed`, `1 skipped`; `browser suite: 29 tests; default 4 passed, 25 skipped as expected; consent 28 passed, 1 skipped as expected; 0 failures`. **Equal to the 46872395887 baseline** |
| — | `SECTION_COMPARE_PORT=4290 npm run compare:sections` (website, consent build) | 0 | `104/119 sections match; 15 accepted; 0 failures (including chrome).` `accepted-differences.json` unchanged (`git diff --quiet 77d1654..HEAD -- ...` exit 0) |
| 10 | `npm audit --audit-level=high` (website) | 0 | `found 0 vulnerabilities` |
| 11 | `npx tsc -b` (studio) | 0 | — |
| 12 | `npx vitest run test/e2eForms.test.ts`; `npm test` (studio) | 0; 0 | `Tests  6 passed (6)`; `Test Files  17 passed (17)`, `Tests  124 passed (124)` |
| — | `VITE_PUBLIC_SITE_URL=https://website.ci.invalid npm run build` (studio) | 0 | `Preview design: ... matches website/design/ byte for byte.` |
| — | `npx playwright test --list e2e/website-forms.spec.ts` (studio; starts nothing) | 0 | `Total: 4 tests in 1 file`: ISO-5 contact, apply, routing, hosts |
| 13 | `npm audit --audit-level=high` (studio) | 0 | `found 0 vulnerabilities` |
| 14 | `dotnet build DigitalHub.slnx -c Release` (api) | 0 | `Build succeeded.`, `13 Warning(s)`, `0 Error(s)`, equal to the baseline. `DigitalHub.PublicApi.csproj --no-incremental`: `0 Warning(s)` |
| 15 | D tests, filtered | 0 | 19 of 19 passed |
| 16 | Full API suites | — | **NOT RUN.** They use `DigitalHubContent_Test`, and C-4 forbids agent database writes. Covered by the CI `api` job (M-b) |
| — | End-to-end (`npx playwright test` in `studio/`), including E-1 to E-4 | — | **NOT RUN.** It resets, migrates and grants `DigitalHubContent_E2e` and needs the `dh_public_forms` server login (C-4). Covered by the CI `studio` job (M-a) |

### 3. Track checklist, G2

| Item | Result |
|---|---|
| Follow ADR 0001 | Point 6: one outbound rule, first, `stopProcessing`, capture `[a-z]+` (check 8, probes P-1 and P-2). No route from the website to the admin API: `/api/v1/auth/login`, `/api/v1/settings` and `/health` get the website's 404 (P-1) |
| ISO-1 changes no behaviour | Not this item. Website browser stats and the API warning count equal the baseline. Admin and public totals are Pending CI (M-b) |
| The public API answers only two routes; other paths are 404 | `PublicRouteTests`: Pending CI (M-b). Locally, the public API answered `POST /api/v1/public/x` and `GET /x` with 404 (P-3) |
| `dh_public_forms` cannot read users, roles, sessions or audit, or change content | `PublicFormsPermissionTests`: Pending CI (M-b). The e2e public API can only get a `dh_public_forms` connection (P-4) |
| ISO-4 merges only after ISO-5 | No ISO-4 branch or pull request exists (gate 1) |

### 4. Security

| Check | Command | Exit | Result |
|---|---|---|---|
| npm audit, full tree | `npm audit --audit-level=high` in `website/`, `studio/` | 0, 0 | 0 vulnerabilities each |
| npm gate | `RUNNER_TEMP=... sh ../.github/security/run-npm-audit.sh website` and `... studio` | 0, 0 | `website: 0 finding(s) at the gate's level; 0 known, 0 new.`; the same for studio |
| dotnet gate | `RUNNER_TEMP=... sh ../.github/security/run-dotnet-audit.sh` (in `api/`) | 0 | `dotnet: 0 finding(s) at the gate's level; 0 known, 0 new.` |
| Semgrep 1.180.0 | `RUNNER_TEMP=... sh .github/security/run-semgrep.sh` | 0 | `semgrep: 1 finding(s) at the gate's level; 1 known, 0 new.` (the known `AuditRollbackTests.cs:78`). 0 results in any ISO-5 file (filtered on `semgrep.json`) |
| gitleaks | — | — | **NOT RUN**: not installed (`which gitleaks` finds nothing). Covered by the Security workflow's gitleaks job (M-e) |
| actionlint | — | — | **NOT RUN**: not installed. Covered by the Workflow lint workflow (M-e) |
| Secrets in the diff | `git diff 77d1654..HEAD -- . ':!docs/changes' \| grep -E "^\+" \| grep -iE "password\|secret\|token\|Basic ..."` | 0 | Only the workflow-only `CiOnlyForms2026Passw0rd` (already in `ci.yml` line 40 for the `api` job) and test dummies (`Password=x`, `forms-test-only`, `parent-signing-key`, `Basic aXNvNQ==`). No real secret. Nothing was printed in any log I produced |

**Routes.** ISO-5 adds no API route. It adds one forward from the website's domain.

- **Role matrix:** not applicable. No authenticated route changed.
- **Host check:** the admin and auth paths on the website's host get the website's 404 `text/html`, with no problem JSON (P-1; E-3 in CI).
- **Unknown fields:** not applicable; no new body.
- **Body size:** the IIS cap is 10,616,832 bytes (check 8, W-2). The test proxy has no cap of its own, and the public API's own limit applies behind it.
- **Error shape:** proxied answers are the public API's RFC 7807 (E-3, Pending CI). The host refusal is the framework's empty 400.

#### Attacker probes

Probe scripts are in `...\scratchpad\tst-probes\` (`proxy-probe.mjs`, `iis-model.mjs`,
`api-env-probe.sh`, `env-probe.mts`). Each one's output is saved next to it as `.out`.

**P-1, through `serve-built.mjs` and `public-forms-proxy.mjs`.** Setup: website at 4297, a
loopback echo upstream at 4298 (the build's target), raw bytes sent over a socket. The upstream
records every request it receives.

- **Forwarded** (website status 200 from the echo): `/api/v1/public/contact`, `apply`,
  `unknown`, `contact?x=1&next=..%2F..%2Fauth%2Flogin`, `contact?`, `contact?a=b?c=d#e`, and
  `/api/v1/public/` + 8,000 letters. Each reached the upstream as the same path.
- **Not forwarded** (404, or 400 from Node's own parser): `contact#frag`, `Contact`,
  `/API/v1/public/contact`, `/Api/V1/Public/contact`, `contact/`, `contact.`, `contact%20`,
  `contact%00`, `%63ontact`, `%2e%2e/%2e%2e/auth/login`, `..%2f..%2fauth%2flogin`,
  `..%252f..%252fauth%252flogin`, `%252e%252e`, `../../auth/login` (raw), `./contact`,
  `//contact`, `//api/v1/public/contact`, `public\contact`, `contact\..\..\auth`,
  `%5c..%5cauth`, `%c0%ae%c0%ae/auth` (400), `%e0%80%ae` (400), `contact;x=1`, `contact%3Bx`,
  `contact%3Fx`, `contact%23x`, `contact%2F`, `/./api/...`, `/x/../api/...`,
  `/api/v1/publicx/contact`, `/api/v1/public`, `/api/v1/public/`, `/api/v1/auth/login`,
  `/api/v1/settings`, `/health`, `con%0d%0atact`, `contéct` (400).
- **Open proxy:** cannot be made one.
  - Absolute-form (`POST http://evil.example/api/v1/public/contact`, `GET http://127.0.0.1:4298/api/v1/auth/login`, `GET http://127.0.0.1:5097/...`): 404, upstream saw nothing.
  - `CONNECT`: no answer, nothing forwarded. `OPTIONS *`: 404.
  - A foreign `Host` on the form path still goes only to 127.0.0.1:4298, with `Host` kept.
  - CL+TE smuggling: 400 from Node, nothing forwarded.
  - A pipelined admin path after a form POST: only the form POST was forwarded.
- **Response hop-by-hop:** a `Connection`-named `X-Secret-Hop` and `Keep-Alive` from upstream
  were not passed on.
- **Failure modes:** upstream reset 502; upstream non-HTTP answer 502; upstream down 502. After a
  client aborted mid-body, `GET /` still answered 200, and the server never exited (stderr
  empty).
- **Summary line:** `EVERY UPSTREAM HIT: 15; outside /api/v1/public/<letters>[?query]: 0`.

**P-2, the generated rule under IIS-like decoding.** `iis-model.mjs` reads `out/web.config`'s
rule. It applies `%`-decoding, `\` to `/` and dot-segment removal, once and twice, then matches.
For 17 inputs × 2 depths: `captures outside [a-z]+: 0`. Some inputs normalise into the prefix,
for example `/api/v1/auth/..%2Fpublic%2Fcontact` and double-encoded `%25%36%33ontact`. Those
only reach `.../public/contact` or `apply`, the same form routes. The upstream path is always
`/api/v1/public/<letters>`. Whether IIS really applies `allowDoubleEscaping="false"` remains
ISO-6's residual, as planned.

**P-3, the public API's refusal.** I ran the built `DigitalHub.PublicApi.dll` with `env -i`, one
environment at a time, on 4296. The connection string names `ISO5_Tester_NeverOpened`, and
startup opens no connection. Results:

| Environment | Result |
|---|---|
| unset, nothing set | REFUSED: `AllowedHosts is not configured...` |
| unset, `AllowedHosts=forms.test.invalid`, `KnownProxies__0=127.0.0.1` | STARTED. Host `forms.test.invalid` → 404; Host `other.test.invalid` → **400** |
| `ASPNETCORE_ENVIRONMENT=` (empty); `Prod`; `'Testing '` (trailing space) | REFUSED, each: `AllowedHosts is not configured` |
| Production with `AllowedHosts` `*`; `' * '`; `forms.test.invalid;`; empty | REFUSED, each |
| Production with `AllowedHosts=[::]`; `0.0.0.0`; `forms.test.invalid;[::]` | **STARTED, and Host `other.test.invalid` → 404 (accepted)**. See finding F-1 |
| Production with `AllowedHosts=' forms.test.invalid'` | STARTED; every Host → 400. See finding F-3 |
| Production: `KnownProxies` missing; `''`; `10`; `10.0.0.0/8`; `not-an-ip`; `' 127.0.0.1'`; scalar `KnownProxies=127.0.0.1`; `0=127.0.0.1, 1=bad` | REFUSED, each |
| Production: `KnownProxies` `127.1`; `010.0.0.1`; `0x7f.0.0.1`; `0.0.0.0` | STARTED. See finding F-2 |
| `DOTNET_ENVIRONMENT=Development` (ASPNETCORE unset); `ASPNETCORE_ENVIRONMENT=development` | Lenient, as designed: both are the Development environment to the framework |
| Production, both good, plus `Auth__SigningKey` | REFUSED: `must not be given Auth settings (ADR 0001)` |

Messages name the key, never the value. `dotnet fsi` on `IPAddress.TryParse` gives
`127.1 -> 127.0.0.1`, `10.1 -> 10.0.0.1`, **`010.0.0.1 -> 8.0.0.1`**, `0x7f.0.0.1 -> 127.0.0.1`
and `10 -> 0.0.0.10`.

**P-4, `studio/e2e/env.ts`.** Imported directly. Every parent environment carried
`ConnectionStrings__PublicForms`, so user-secrets were never read.

- **`publicFormsConnectionString`:**
  - Accepted: `User ID=`, `UID=`, `User=` and upper-case `DH_PUBLIC_FORMS`. Each is rewritten
    to `DigitalHubContent_E2e`.
  - Refused: two user keys; a user hidden in a quoted password; `Integrated Security` `True` or
    ` sspi ` (with odd spacing); `Trusted_Connection=yes`; `Authentication=...`; a quoted user;
    `_Test`, `master` or no database.
  - `Integrated Security=false` is accepted, which is correct.
- **`publicApiProcessEnv`, with a hostile parent:** the parent held `Auth__*`, `Auth:*`,
  `ASPNETCORE_Auth__*`, `DOTNET_ConnectionStrings__*`, `ConnectionStrings__Content(Admin)`,
  `ASPNETCORE_ENVIRONMENT=Development`, `DOTNET_ENVIRONMENT`, `ASPNETCORE_HOSTINGSTARTUPASSEMBLIES`,
  `DOTNET_STARTUP_HOOKS`, `CORECLR_PROFILER*`, `NODE_OPTIONS`, `GITHUB_TOKEN`, `SA_PASSWORD`,
  `FORMS_PASSWORD`, `AllowedHosts=*` and `KnownProxies=0.0.0.0`.
  - The result held only `ASPNETCORE_ENVIRONMENT=Production`, `ASPNETCORE_URLS`, `AllowedHosts=127.0.0.1`,
    `ArtifactsPath`, `ConnectionStrings__PublicForms`, `Contact__PermitLimit`, `Email__Host`,
    `ForwardedHeaders__KnownProxies__0=127.0.0.1`, `PATH` (once) and `UseArtifactsOutput`.
    No `Auth__`, no other `ConnectionStrings__`, no leak.
- **`assertPublicApiEnv`:** refuses `DOTNET_Auth__X`, `ASPNETCORE_ConnectionStrings__X`,
  `connectionstrings:x`, `Auth__` and `AUTH:k`. It passes a bare `Auth` or `ConnectionStrings`
  key. No allow-listed name can produce one, and the API refuses a bare `Auth` section itself.
  Not a finding.

**P-5, `ci.yml`.**

- Only `env` entries and three `run` steps are added: `npm ci` and the website build in `studio`,
  and the env var in `website` and `website-browser`. There are no new actions, pins, runners,
  permissions or `continue-on-error`.
- `FORMS_LOGIN` and `FORMS_PASSWORD` already exist at workflow level (lines 39-40), and the
  `api` job already uses them.
- Every `npm run build` of the website in `ci.yml` (lines 208, 322, 508 and 526) has
  `PUBLIC_FORMS_API_URL`. No other workflow or API test runs the website build.
  `check-content.ts` passes the placeholder.

### 5. The developer's notes

1. **`appsettings.Development.json` added with `git add -f`: accepted.**
   - `git check-ignore --no-index -v` gives `.gitignore:37:appsettings.*.json`.
   - The plan (4.1) and D-7 require the file. It holds only `{"AllowedHosts": "*"}` and is
     read only in Development.
   - Residual: the file is now tracked, so the ignore rule no longer protects it against a
     secret added later. That is the normal state for any tracked settings file, and gitleaks
     covers it.
2. **Screenshot-parity Vitest failure from port 4284: accepted.**
   - I reproduced the same failure while another worktree's Vitest
     (`dh-platform-claude-local-ports-test`, PID 3924) held 4284.
   - All 22 failures were in that one file, with `EADDRINUSE`.
   - The file has fixed ports (`baselinePort: 4284, candidatePort: 4285`, lines 189-190), is
     unchanged by ISO-5, and is skipped in CI. See check 4b for the run alone.
3. **The accidental `node -e` import of `start-public-api.ts`: accepted as reported.**
   - The developer's worktree has no `artifacts/` folder (`ls`: `No such file or directory`).
   - Nothing listens on 5098.
   - No `DigitalHub.PublicApi` process is running.
   - With `--no-build` and no output in `artifacts/e2e`, `dotnet run` could not start the API,
     and the script itself runs no SQL.
   - The script runs on import, as `start-api.ts` already does. That is by design for a
     Playwright `webServer` command.
4. **Strict proxy entries refused as bare numbers or CIDR: confirmed, but incomplete.**
   - `10` and `10.0.0.0/8` are refused (P-3).
   - The record says "every entry a written-out IP address". That is not true: `127.1`,
     `0x7f.0.0.1` and zero-padded `010.0.0.1` are accepted, and the last means `8.0.0.1`.
     See F-2.
5. **The unused `using System.Net;` (`Program.cs:1`): accepted.**
   - The project builds with `0 Warning(s)`.
   - Removing it was outside the approved lines.
   - Cosmetic. Not a finding.
6. **The S-7 `Proxy-Authorization` value: accepted.**
   - The new value is `Basic aXNvNQ==` (`iso5`). The old value, `Basic dXNlcjpwYXNz`, is
     `user:pass`, a dummy, not a secret.
   - The old literal is still in commit `25ac51b` (`git log -S dXNlcjpwYXNz` lists `25ac51b`
     and `22c1817`). The PR-commit gitleaks scan in the Security workflow (M-e) will read it. If
     gitleaks flags it, that is a false positive on a dummy, to be handled through the Security
     job, never by rewriting a shared branch.
   - Only the literal changed between `25ac51b` and the head.

### Findings

**F-1. Major. `AllowedHosts` accepts the framework's other wildcard spellings, `[::]` and
`0.0.0.0`, in strict mode.**

- **Where:** `api/src/DigitalHub.PublicApi/Infrastructure/DeploymentSettings.cs`,
  `CheckAllowedHosts`. It refuses only blank entries and entries containing `*`. ASP.NET Core's
  host filtering treats `*`, `[::]` and `0.0.0.0` as top-level wildcards that allow any host.
  The O-1 requirement, as the plan states it (3.5) and `docs/security-deployment.md` repeats
  it, is "no default and no `*`" and "the exact host". `0.0.0.0` is a value an operator might
  well type, since it means "all addresses" elsewhere. D-2 does not cover it.
- **Steps:**
  1. Build `api/` in Release.
  2. In `api/src/DigitalHub.PublicApi`, run with `env -i PATH=... ASPNETCORE_URLS=http://127.0.0.1:4296 ConnectionStrings__PublicForms="Server=127.0.0.1;Database=X;User ID=dh_public_forms" ASPNETCORE_ENVIRONMENT=Production AllowedHosts=0.0.0.0 ForwardedHeaders__KnownProxies__0=127.0.0.1 dotnet bin/Release/net10.0/DigitalHub.PublicApi.dll`.
  3. Run `curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:4296/x -H "Host: other.test.invalid"`.
  4. Repeat with `AllowedHosts=[::]` and with `AllowedHosts=forms.test.invalid;[::]`.
- **Expected:** the API refuses to start ("must list exact hosts"), as it does for `*`.
- **Actual:** it starts, and the foreign Host gets **404** (accepted by host filtering), not
  400. With `AllowedHosts=forms.test.invalid`, the same request gets 400.
- **Fix direction (for the developer):** refuse `[::]` and `0.0.0.0` (and any entry the
  framework treats as a wildcard), add them to D-2, and name them in the deploy notes.

**F-2. Minor. Strict `KnownProxies` accepts shorthand and zero-padded IPv4, which .NET reads as a
different address.**

- **Where:** `DeploymentSettings.IsPlainAddress`. It only requires a `.` or `:`, no `/` and no
  surrounding space. `IPAddress.TryParse` accepts `127.1`, `0x7f.0.0.1` and `010.0.0.1`, reading
  the last as **`8.0.0.1`** (octal).
- **Steps:** as F-1, with `AllowedHosts=forms.test.invalid` and
  `ForwardedHeaders__KnownProxies__0=010.0.0.1`. The API starts. `dotnet fsi` gives
  `010.0.0.1 -> 8.0.0.1`.
- **Expected:** the developer's note 2 and the doc comment say an entry must be "a written-out
  IP address", so these should be refused. At least, a zero-padded entry should not silently
  trust another address.
- **Actual:** accepted. The effect of a padded entry is that the real proxy is not trusted (one
  rate-limit bucket for everyone), and an unintended address is trusted. That address is usually
  unreachable, hence Minor.
- **Fix direction:** require the parsed address's canonical form to equal the input (for
  example, `address.ToString() == value` for IPv4), and add these cases to D-4.

**F-3. Minor. An `AllowedHosts` entry with surrounding spaces passes the check, and the API then
refuses every request.**

- **Steps:** as F-1, with `AllowedHosts=" forms.test.invalid"`.
- **Expected:** refused at startup, like `' 127.0.0.1'` for `KnownProxies`, which
  `IsPlainAddress` refuses.
- **Actual:** it starts, and every Host, including `forms.test.invalid`, gets 400. This fails
  closed, so it is not a security hole. It is an inconsistent check that turns a typo into a
  silent outage instead of a startup message.

**Observations (not findings):**

- O-a. `readPublicFormsApi` refuses only an exact match with the `PUBLIC_SITE_URL` origin.
  `https://www.digitalhub.com.eg`, or the site's other scheme, is not caught. A wrong value
  breaks the forms but leaks nothing (the deploy checklist covers it).
- O-b. In the test proxy, a client `Connection: host` header makes the proxy drop `Host`, which
  the upstream then sees as `127.0.0.1:4298`. A raw `#` after `?` is forwarded inside the query.
  Both are test-tool fidelity only; the target stays fixed.
- O-c. `website/browser-tests/consent.spec.ts:6` still documents a build command without
  `PUBLIC_FORMS_API_URL`. That file is out of scope (plan 4.2).

### Process note

My first `api-env-probe.sh` run did not stop the API it started in row 2 (PID 20404, started
14:28). Every later row of that run hit the leftover instance, so I threw those results away.

- I confirmed PID 20404 was mine (`dotnet.exe D:/work/DigitalHub/dh-platform-claude-iso-5-test/.../DigitalHub.PublicApi.dll`).
- I stopped it with `taskkill //F //PID 20404`.
- I fixed the harness to stop only the process listening on 4296 whose command line names my
  test worktree, and re-ran it. Only the re-run's results are reported above.

After every run, 4296, 4297 and 4298 were free.

The session was paused once by an API rate limit, after the report was drafted. On resuming,
I checked three things:

- Both detached worktrees were still present.
- None of my processes or ports (4277, 4284, 4285, 4290, 4296 to 4298) remained, and no
  `dotnet.exe` was running.
- L0 printed `L0: CLEAR`.

The screenshot-parity run alone (check 4b) had ended with exit 0. No other local run was
needed after that.

Both detached worktrees (`...-iso-5-test`, `...-iso-5-red`) were removed with
`git worktree remove --force` at the end.

### Coverage table rows verified

| Item | Status | Evidence |
|---|---|---|
| The generated `web.config` has exactly one proxy rule, `/api/v1/public/<word>` to the public API | Verified | Check 8: one `url="http`, rule first, `^api/v1/public/([a-z]+)$`, `ignoreCase="false"`; W-1 red then green |
| Nothing else is proxied; no route to the admin API; no encoded path escapes the prefix | Verified locally; E-3 Pending CI (M-a) | P-1 (15 hits, 0 outside the prefix; open-proxy probes), P-2 (0 captures outside `[a-z]+` under one or two decodes), S-1 to S-3 |
| The contact browser test passes against the public API | Pending CI, M-a | E-1 listed; not run locally (C-4) |
| The apply browser test passes against the public API | Pending CI, M-a | E-2 listed; not run locally (C-4) |
| The website e2e form tests run through the generated rule | Verified in code; run Pending CI, M-a | `start-website.ts` refuses any other target; `serve-built.mjs` takes the rule from `out/web.config`; P-1 |
| `AllowedHosts` and `KnownProxies` required outside Development and Testing, with no default and no `*` | **Not met in full (F-1)**; F-2 and F-3 Minor | D tests red 18/19, then green 19/19; P-3: unset, empty, `Prod`, `*` refused; `[::]` and `0.0.0.0` accepted |
| The `dh_public_forms` user and membership in `_E2e`, and the login on the e2e server | Read; Pending CI, M-a | `start-api.ts` "public forms grants"; `ci.yml` login step |
| The e2e public API runs as `dh_public_forms`, in Production, with no `Auth` or other connection string | Verified | H-1 and H-2 red then green; P-4 hostile parent |
| The API's own 413 up to 10 MiB; double escaping refused | Verified in config; IIS behaviour is ISO-6's residual | Check 8 (`10616832`, `allowDoubleEscaping="false"`); W-2 |
| The proxy model's failure modes | Verified | S-4 to S-7; P-1 failure modes |
| G2 checklist; ISO-4 not before ISO-5 | Verified locally where possible; M-b Pending CI | Section 3 |
| Existing suites equal the post-F4 baselines | Partly verified | Browser stats equal; warnings 13; Vitest total 504 = 493 + 11; API totals and e2e `tests="38"` Pending CI (M-a, M-b) |

Merge conditions M-a to M-g (plan 5.3, with C-7's M-f) are **Pending CI**. I quote no run ids
because the branch is not pushed.

Round 1 result: CHANGES NEEDED (F-1, Major). Superseded by Round 2 below.

## Round 2

- **Commit tested:** `33d8f0f2c9285eec0093adcde87abb1d7e635602` (head of `change/ISO-5`), on
  base `77d1654`. **Red commit:** `8222eb7`. **Fix:** `d42d2ba`.
- **What changed since `22c1817`** (`git diff --stat 22c1817..33d8f0f`):
  - `DeploymentSettings.cs`, `DeploymentSettingsTests.cs` and `docs/security-deployment.md`;
  - the records: `implementation.md` section 11, and this report committed as `606b1a3`
    (byte-identical to my Round 1 file, checked with `diff -q`).
- `d42d2ba..33d8f0f` touches only `implementation.md`, so the code tested at the head is
  `d42d2ba`'s.
- `git diff --quiet 22c1817 33d8f0f -- website studio .github packages`: exit 0, unchanged.
- **Checkouts:** detached worktrees `D:\work\DigitalHub\dh-platform-claude-iso-5-test`
  (`33d8f0f`) and `...-iso-5-red` (`8222eb7`). Both were removed at the end, with no process of
  mine left and ports 4296 to 4298 free.
- No database written, nothing committed or pushed, no source edited.
- **L0:** `iso5-l0.sh` printed `L0: CLEAR` before every build, test and probe run in this round.
  Each command was gated on it.

### R2-1. Red at `8222eb7`, green at the head

| Run | Command (in `api/`) | Exit | Result |
|---|---|---|---|
| Build, red | `dotnet build DigitalHub.slnx -c Release -nodeReuse:false` | 0 | `13 Warning(s)`, `0 Error(s)` |
| Red | `dotnet test tests/DigitalHub.PublicApi.Tests/DigitalHub.PublicApi.Tests.csproj -c Release --no-build --filter "FullyQualifiedName~DeploymentSettingsTests"` | 1 | `Failed!  - Failed: 17, Passed: 24, Skipped: 0, Total: 41`. Failed: D2 `forms.test.invalid `, `[0:0:0:0:0:0:0:0]`, `forms.test.invalid; other.test.invalid`, `[::]`, `forms.test.invalid;[::]`, `::`, ` forms.test.invalid`, `forms.test.invalid;0.0.0.0`, `0.0.0.0`; D5 `forms.test.invalid;[::]`, `0.0.0.0`, `[::]`; D4 `0x7f.0.0.1`, `127.1`, `010.0.0.1`, `::FFFF:127.0.0.1`, `0:0:0:0:0:0:0:1`. Reasons, counted: `Assert.Throws() Failure: No exception was thrown` × 14 and `Assert.ThrowsAny() Failure: No exception was thrown` × 3. That is the right reason for every case. As the developer says, D4 `10` passes on red because Round 1's check already refused it |
| Build, head | same | 0 | `13 Warning(s)`, `0 Error(s)`, equal to the baseline |
| Green | same | 0 | `Passed!  - Failed: 0, Passed: 41, Skipped: 0, Total: 41` |

The CI public API total should be 153 + 41 = **194**, as `implementation.md` section 11 says.

### R2-2. F-1 to F-3 reproduced against the built public API (Production)

Harness: `...\scratchpad\tst-probes\api-env-probe-r2.sh`, the Round 1 harness with its fixed
process stop, on port 4296.

- **Environment:** `env -i`, `ASPNETCORE_ENVIRONMENT=Production`, and a connection string
  naming `ISO5_Tester_NeverOpened`. Startup opens no connection.
- **For an API that starts:** `GET /x` and `POST /api/v1/public/x` with `Host:
  forms.test.invalid`, then `GET /x` with `Host: other.test.invalid`.
- **Output:** `...\tst-probes\api-env-probe-r2.out`.

**`AllowedHosts`**, with `KnownProxies__0=127.0.0.1`:

| Entry | Result |
|---|---|
| `0.0.0.0`, `[::]`, `forms.test.invalid;[::]` (the F-1 cases) | **REFUSED**: `AllowedHosts must list exact hosts: "0.0.0.0", "[::]" and other unspecified addresses allow every host.` |
| `::`, `[0:0:0:0:0:0:0:0]`, `0`, `0.0`, `00.0.0.0`, `0x0.0.0.0`, `[::0]`, `[0::0]` | REFUSED (same message) |
| With ports: `[::]:443`, `0.0.0.0:80`, `[::]:`, `0.0.0.0:` | REFUSED (same message) |
| `*:443` | REFUSED: `no blank entry and no "*"` |
| `[::]/0`, `[::%eth0]`, full-width `０.０.０.０` (IDN-folded to `0.0.0.0`) | REFUSED (any-host message) |
| `[::%1]`, `::%1`, `[::ffff:0.0.0.0]`, `::ffff:0.0.0.0`, `[::FFFF:0.0.0.0]`, `0.0.0.0.`, `%5B::%5D`, `[fe80::1%1]` | **Started, but not any-host.** `Host: other.test.invalid` → **400**, and `forms.test.invalid` → 400 too. Each is read as one literal host that no request carries, so the API refuses every request. See R2-F1 |
| `forms.test.invalid:443` | Started; `forms.test.invalid` → 400, `other.test.invalid` → 400. See R2-F1 |
| Canonical: `forms.test.invalid` and mixed-case `FORMS.Test.Invalid` | Started; `forms.test.invalid` → 404 (accepted), `other.test.invalid` → 400 |
| Canonical: `127.0.0.1`, `[::1]` | Started; foreign Host → 400 |

**No spelling I tried made the API accept a foreign Host.** F-1 is fixed. The coordinator asked
that every any-host spelling refuse to start:

- `::`, `[0:0:0:0:0:0:0:0]`, `0`, every port form, `*:443` and the IPv6 zone form `[::%eth0]`
  refuse.
- The zone forms `[::%1]` and `::%1` start, but the framework does not read them as any-host
  (foreign Host → 400). So they are not a bypass; they are part of R2-F1.

**`KnownProxies`**, with `AllowedHosts=forms.test.invalid` (F-2):

| Entry | Result |
|---|---|
| `127.1`, `010.0.0.1`, `0x7f.0.0.1`, `10`, `127.000.000.001`, `::FFFF:127.0.0.1`, `0:0:0:0:0:0:0:1` | **REFUSED**: `ForwardedHeaders:KnownProxies has an entry that is not an IP address. ...` |
| ` 127.0.0.1`, `127.0.0.1 ` | REFUSED (same message) |
| Canonical: `127.0.0.1`, `10.0.0.5`, `::1`, `2001:db8::1`, `fe80::1%1` | Started; `forms.test.invalid` → 404, `other.test.invalid` → 400 |

F-2 is fixed. `fe80::1%1` is accepted because it is .NET's canonical form of a scoped
link-local address.

**Spaces** (F-3):

- ` forms.test.invalid`, `forms.test.invalid `, `forms.test.invalid; other.test.invalid` and a
  leading tab are all **REFUSED**: `AllowedHosts must list exact hosts with no spaces around an
  entry.`
- F-3 is fixed.

**Environments:**

- Unset with nothing set: REFUSED (`AllowedHosts is not configured`).
- `Prod` with nothing set: REFUSED.
- Unset with canonical values: started; `forms.test.invalid` → 404, `other.test.invalid` → 400.

Messages still name the key, never the value.

### R2-3. Website, Studio and the generated `web.config` are unchanged

| Check | Command | Exit | Result |
|---|---|---|---|
| Files | `git diff --quiet 22c1817 33d8f0f -- website studio .github packages` | 0 | Unchanged since Round 1 |
| Install | `npm ci` in `website/`, `studio/` | 0, 0 | — |
| Website typecheck | `npm run typecheck` | 0 | — |
| Website W and S | `npx vitest run test/web-config.test.ts test/public-forms-api.test.ts test/public-forms-proxy.test.ts` | 0 | `Tests  23 passed (23)`, as in Round 1 |
| Rendered rule | `npx tsx -e '...renderWebConfig([], {publicFormsApi:"http://127.0.0.1:4298"})'`, then `grep` | 0 | `url="http` count 1; line 21 `<match url="^api/v1/public/([a-z]+)$" ignoreCase="false" />`, line 22 `<action type="Rewrite" url="http://127.0.0.1:4298/api/v1/public/{R:1}" appendQueryString="true" />`, line 76 `<location path="api/v1/public">`. Same lines as Round 1's build |
| Studio | `npx tsc -b`; `npm test` | 0; 0 | `Tests  124 passed (124)`, as in Round 1 |
| Audits | `npm audit --audit-level=high` in `studio/`, `website/` | 0, 0 | `found 0 vulnerabilities` each |

I did not repeat the website build, the browser suites, `compare:sections` or the full Vitest
run. No file they read changed (first row). Their Round 1 results stand for this head.

### R2-4. Security, this round

| Check | Command | Exit | Result |
|---|---|---|---|
| Semgrep 1.180.0 | `RUNNER_TEMP=... sh .github/security/run-semgrep.sh` | 0 | `semgrep: 1 finding(s) at the gate's level; 1 known, 0 new.` 0 results and 0 parse errors in `DeploymentSettings*` |
| Secrets in the Round 2 diff | `git diff 22c1817..33d8f0f -- . ':!docs/changes' \| grep -E "^\+" \| grep -iE "password\|secret\|token\|Basic ..."` | 1 (no match) | No secret-like line |
| gitleaks, actionlint | — | — | **NOT RUN**: not installed. Covered by the Security and Workflow lint workflows (M-e) |
| Full API suites; end-to-end E-1 to E-4 | — | — | **NOT RUN** (C-4: they write `DigitalHubContent_Test` and `DigitalHubContent_E2e`). Covered by the CI `api` job (M-b, public total 194) and `studio` job (M-a, `tests="38"`) |

`docs/security-deployment.md` now names the refused forms (blank, spaces, `*`, `0.0.0.0`,
`[::]`, other unspecified addresses) and the canonical proxy forms. That matches the behaviour
above.

### Round 2 findings

**R2-F1. Minor. Some malformed `AllowedHosts` entries still pass the check, then the API refuses
every request.** This is the same fail-closed class as Round 1's F-3, not a bypass.

- **Steps:** as Round 1 F-1, with `AllowedHosts=forms.test.invalid:443`. Repeat with `0.0.0.0.`,
  `[::%1]`, `::ffff:0.0.0.0` and `%5B::%5D`.
- **Expected:** refused at startup with a message, like spaced entries and `[::%eth0]` now are.
  For the port form, the framework's own guidance is that `AllowedHosts` entries carry no port.
- **Actual:** the API starts, and every request, including `Host: forms.test.invalid`, gets 400.
  Nothing is let through. A deploy typo of this kind shows up as an outage, not as a startup
  message.
- **Weight:** fail-closed, and no security impact. The deploy checklist (ISO-6) would catch it
  on the first request. It does not block.

**Observations carried from Round 1:** O-a, O-b and O-c are unchanged, and the developer
recorded them in `implementation.md` section 11. No new observation.

### Coverage rows verified this round

| Item | Status | Evidence |
|---|---|---|
| `AllowedHosts` and `KnownProxies` required outside Development and Testing, with no default, no `*` and no other any-host form; canonical proxy addresses | **Verified** | D tests 17 red on `8222eb7` (no exception thrown), 41 of 41 green at the head; R2-2: every any-host spelling either refuses or answers a foreign Host with 400; non-canonical proxies refused; canonical values start |
| The generated `web.config` has exactly one proxy rule | Verified, unchanged | R2-3 render; no website file changed |
| Nothing else is proxied; no route to the admin API; no encoded path escapes | Verified in Round 1, unchanged | No website or tool file changed since Round 1 |
| Website, Studio and browser results | Unchanged from Round 1 | R2-3 |
| Contact, apply and routing browser tests; full API suites | Pending CI (M-a, M-b) | Public API total expected 194; e2e `tests="38"` |

Every planned local check passes, and no Blocker or Major is open. R2-F1 is Minor. Merge
conditions M-a to M-g remain **Pending CI**, for gate 2 to hold as its conditions.

Verdict: APPROVED
