# ISO-4 test report

## Round 1

- Tester, 3 December 2026. Commit tested: **`d679abc`** (`change/ISO-4` head, `implementation.md`
  round 2, "Status: READY FOR TEST"), on a detached worktree
  `D:\work\DigitalHub\dh-platform-claude-iso-4-test`. Red runs on two more throwaway detached
  worktrees in the scratchpad: `cb70193` (c1) and `b64b68f` (c2b) with c3b's `AdminHostTests.cs`
  copied in. All three were removed at the end. Nothing was committed, pushed or edited apart from
  this file.
- Read in full: `docs/changes/README.md`, `AGENTS.md`, `plan.md` (round 2), `plan-approval.md`
  (both rounds, C-1 to C-14) and `implementation.md` (both rounds).
- Read in part:
  - `ENGINEERING_STANDARDS.md`, the A-7, P-6, P-7 and B-6 rows only;
  - `plan-review.md`, by search for its rounds and anything addressed to the tester (none found);
    its Minors reach me through `plan-approval.md`;
  - the ISO-6 round 2 plan in `D:\work\DigitalHub\dh-platform-claude-iso-6`, lines 285-470
    (probes and judging rules), read only.
- Owner's request, exact: "i want to run iso 4 and 6" (3 December 2026, replying to "Should I
  start ISO-4 through /change now, or hold it?").
- Databases: `DigitalHubContent_Test` for integration runs and live probes, `DigitalHubContent_E2e`
  for the end-to-end run (the harness resets it). `DigitalHubContent` was never opened. Before every
  database run `iso5-l0.sh` printed `L0: CLEAR` (testhost/vstest empty, 0 other sessions on `_Test`
  and `_E2e`). Release only. Ports: 4201 (my probe API), 4290 (section comparison), 4291-4294
  (e2e). I stopped only the two API processes I started (PIDs 26908 and 51800).
- No migration was applied.

### 1. The red tests were red

**c1 `cb70193`, admin focused run** (plan 5.2 check 2 filter, with `RateLimitLogTests`):

```
dotnet test tests/DigitalHub.Api.Tests/DigitalHub.Api.Tests.csproj -c Release --no-build --filter "FullyQualifiedName~AdminHostTests|FullyQualifiedName~AllowedHostsSettingTests|FullyQualifiedName~AdminForwardedHeadersTests|FullyQualifiedName~ContactInboxTests|FullyQualifiedName~RateLimitLogTests"
```

Exit 1. `Failed!  - Failed: 26, Passed: 19, Skipped: 0, Total: 45`. It matches the C-4 (round 2)
c1 column row by row:

| Test | c1 result (trx) | C-4 c1 |
|---|---|---|
| H-1 | green; `H-1: E = 63 ...; N = 2 x (E + 6) = 138` | green |
| H-2 | red: `Public routes on the admin API: api/v1/public/apply, api/v1/public/contact` | red |
| H-3 (round 1 text at c1) | red: `signed-in contact -> 201; signed-in apply -> 201; anonymous contact -> 201; anonymous apply -> 201` | red (201) |
| H-4 | red: `Assert.DoesNotContain() Failure: Item found in collection` | red |
| H-5, F-1 to F-3, C-1, C-2, R-1 | green | green |
| S-1, S-2 (15), S-3 strict rows (`Staging`, `Prod`, `Production`, `""`) | red: `Assert.Throws() Failure: No exception was thrown` (20 cases) | red |
| S-3 lenient and accepted rows (6) | green | green |
| S-4 | red: `Assert.DoesNotContain() Failure: Filter matched in collection` | red |
| S-5 | red: `Assert.ThrowsAny() Failure: No exception was thrown` | red |
| S-6 | red: `Filter matched in collection` | red |

**c1, public focused run** (`...PublicApi.Tests.csproj ... --filter "FullyQualifiedName~InfrastructureParityTests|FullyQualifiedName~DeploymentSettingsTests"`):
exit 1, `Failed: 1, Passed: 53, Total: 54`. The one failure is the parity row:
`System.IO.FileNotFoundException : Could not find file '...\api\src\DigitalHub.PublicApi\Infrastructure\AllowedHostsSetting.cs'`.
Every `DeploymentSettingsTests` case passed.

**c2b `b64b68f` with c3b's `AdminHostTests.cs`** (the round 2 H-3 assertions; their only red
evidence, C-4 round 2). `git status --short` in that worktree showed only
` M api/tests/DigitalHub.Api.Tests/AdminHostTests.cs`. Build: `0 Error(s)`, `13 Warning(s)`.

```
dotnet test tests/DigitalHub.Api.Tests/DigitalHub.Api.Tests.csproj -c Release --no-build --filter "FullyQualifiedName~AdminHostTests.The_form_routes_are_gone_on_the_studio_host"
```

Exit 1, `Failed: 1, Passed: 0, Total: 1`.

```
H-3: signed-in contact -> 201 (Allow: no Allow header); signed-in apply -> 201 (Allow: no Allow header); signed-in control /api/v1/zz-control/x -> 405 (Allow: DELETE, GET, PUT); anonymous contact -> 201; anonymous apply -> 201; contact rows stored with the marker -> 2
The form routes are not gone like a never-routed path: signed-in contact -> 201, not 404 or 405; signed-in apply -> 201, not 404 or 405; signed-in contact -> 201, unlike the control's 405; signed-in apply -> 201, unlike the control's 405; anonymous contact -> 201; anonymous apply -> 201; 2 contact row(s) stored with the marker
```

- It fails for the reason the plan gives: the live form routes answer 201 and store rows. The
  never-routed control gets **405** with `Allow: DELETE, GET, PUT` before the removal. That
  independently confirms plan 2.8 and the P-7 note: the content-shaped 405 is base behaviour.
- Writes: read-only `sqlcmd` before and after. `SUM(count)` of the null-vacancy
  `application_counts` rows went from 618 to 619 (+1, within the ruled "at most 2"). Afterwards
  `COUNT(*) FROM contact_requests WHERE email LIKE 'iso4-h3-%'` was `0` (the `finally` cleaned up).

**The same tests pass on the head.** See section 2.

### 2. The test plan, as written, on `d679abc`

| # | Command (dir) | Exit | Relevant output |
|---|---|---|---|
| 1 | `dotnet build DigitalHub.slnx -c Release --no-incremental` (api) | 0 | `13 Warning(s)`, `0 Error(s)` (base 13; all in `tools/DigitalHub.ContentImport`) |
| 1 | `git grep -n "DigitalHub.Forms\|ApplyPage\|ApplicationIntake\|ContactRateLimit\|IFormsData\|CvFile" -- api/src/DigitalHub.Api` (C-5) | 1 | prints nothing |
| 2 | Admin focused run, the filter above | 0 | `Passed! - Failed: 0, Passed: 44, Skipped: 0, Total: 44` |
| 2 | H-1 line (trx) | — | `H-1: E = 61 (route endpoint, method) pairs; N = 2 x (E + 6) = 134`. N(c3b) = N(c1) − 4, as C-6 requires |
| 2 | H-3 line (trx) | — | `H-3: signed-in contact -> 405 (Allow: DELETE, GET, PUT); signed-in apply -> 405 (Allow: DELETE, GET, PUT); signed-in control /api/v1/zz-control/x -> 405 (Allow: DELETE, GET, PUT); anonymous contact -> 401; anonymous apply -> 401; contact rows stored with the marker -> 0` |
| 3 | Public focused run (parity and `DeploymentSettingsTests`) | 0 | `Passed: 54, Total: 54` |
| 4a | `dotnet test tests/DigitalHub.Api.Tests/DigitalHub.Api.Tests.csproj -c Release --no-build --logger trx` | 1, then 0 | First run: `Failed: 2, Passed: 634, Total: 636`. The two were `ApiAcceptedContentTests.*`, message `Run npm ci in website/ first.` That is the fresh checkout, not ISO-4. After `npm ci` in `website/`: the two alone `Passed: 2`, then the full suite again: **`Passed: 636, Failed: 0, Total: 636`** (exit 0) |
| 4b | `dotnet test tests/DigitalHub.PublicApi.Tests/DigitalHub.PublicApi.Tests.csproj -c Release --no-build` | 0 | `Passed: 195, Total: 195` |
| 5 | `npm ci` (website) | 0 | — |
| 5 | `npm run typecheck` (website) | 0 | `tsc --noEmit` clean |
| 5 | `npm test` (website) | 0 | `Test Files 27 passed (27)`, `Tests 503 passed \| 1 skipped (504)`. It matches the developer's local figure. CI's 472 passed and 32 skipped differ only by the Chromium-only tests that skip in CI (M-c) |
| — | `npm run design:check` (website) | 0 | `All 25 files match: 24 identical, 1 ported with the recorded change.` |
| — | `CONTENT_SOURCE=snapshot PUBLIC_SITE_URL=https://digitalhub.com.eg PUBLIC_FORMS_API_URL=http://127.0.0.1:5098 npm run build` (website, CI's values) | 0 | `Build output checks passed.` |
| — | `SECTION_COMPARE_PORT=4290 SECTION_COMPARE_OUT=<scratchpad> npm run compare:sections` (website) | 0 | `104/119 sections match; 15 accepted; 0 failures (including chrome).` `Chrome: 42 match; 36 accepted out of 78.` The tool read its default source read-only; it refuses a detached copy (`Comparison source must stay on feature/interviewer-portal`) |
| 6 | `npm ci` (studio) | 0 | `found 0 vulnerabilities` |
| 6 | `npm test` (studio) | 0 | `Test Files 17 passed (17)`, `Tests 124 passed (124)` |
| — | `npm run build` (studio) | 1, then 0 | Without the env: `VITE_PUBLIC_SITE_URL is not set` (the same on the base; CI sets it). With CI's `VITE_PUBLIC_SITE_URL=https://website.ci.invalid`: exit 0, `built in 786ms`, `Preview design: ... matches website/design/ byte for byte.` |
| 8 | `CONTENT_SOURCE=snapshot PUBLIC_SITE_URL=https://digitalhub.com.eg PUBLIC_FORMS_API_URL=http://127.0.0.1:4293 npm run build` (website) | 0 | `Build output checks passed.` |
| 8 | `DH_E2E_API_PORT=4291 DH_E2E_STUDIO_PORT=4292 DH_E2E_PUBLIC_API_PORT=4293 DH_E2E_WEBSITE_PORT=4294 npx playwright test` (studio), after L0 CLEAR and `dotnet tool run dotnet-ef --version` gave `10.0.12` | 0 | **`39 passed (3.2m)`** |

Lines from the end-to-end log:

```
ISO-4 E-1: signed-in POST /api/v1/public/contact -> 405 (allow: DELETE, GET, PUT); control POST /api/v1/zz-control/x -> 405 (allow: DELETE, GET, PUT)
ok  1 e2e\admin-host.spec.ts:53:1 › ISO-4 admin host (514ms)
ok  6 e2e\paging.spec.ts:52:1 › ADM-06 inbox: the 51st enquiry is on page 2 and opens (4.5s)
ok 21 e2e\studio.spec.ts:213:1 › 10.19 a script in a contact message is stored and shown as text (1.4s)
ok 36 ... › ISO-5 contact ...   ok 37 ... › ISO-5 apply ...   ok 38 ... › ISO-5 routing ...   ok 39 ... › ISO-5 hosts ...
```

I ran the plan's command (`npx playwright test` with the four port variables), not
`npm run test:e2e`. The local end-to-end run was possible after the orchestrator's note: the owner approved "Yes,
clear it" and the stale `dotnet-ef` resolver entry was removed. M-a in CI is still a merge
condition.

### 3. Track checklist (G2, `docs/changes/README.md`)

| Item | Result |
|---|---|
| Follow ADR 0001 | Point 5: there is no `api/v1/public` template (H-2). The form paths answer like a never-routed path (H-3, E-1, the live probes in 4.4). Only the configured host is answered (H-1, H-5, the live probes in 4.3). Point 2: no Forms reference (H-4, C-5 grep, csproj diff) |
| ISO-1 changes no behaviour | Not this item. The public suite is 195/195, and the only new name is the parity row |
| The public API answers only the two form routes, and every other path is 404 | `PublicRouteTests` is in the 195 green. E2e test 38 (ISO-5 routing) passed |
| `dh_public_forms` cannot read users, roles, sessions or audit, or change content | `PublicFormsPermissionTests` is in the 195 green |
| ISO-4 merges only after ISO-5 | The base is `f3af2dc` (ISO-5, #91). `git diff --name-only f3af2dc d679abc` lists only the 4.1 files and the records: no `.github`, no lockfile, no migration |

### 4. Security

**4.1 Dependency and code scans**

| Command | Exit | Output |
|---|---|---|
| `npm audit --audit-level=high` (website) | 0 | `found 0 vulnerabilities` |
| `npm audit --audit-level=high` (studio) | 0 | `found 0 vulnerabilities` |
| `RUNNER_TEMP=<scratchpad> sh ../.github/security/run-npm-audit.sh website` | 0 | `website: 0 finding(s) at the gate's level; 0 known, 0 new.` |
| `... run-npm-audit.sh studio` | 0 | `studio: 0 finding(s) at the gate's level; 0 known, 0 new.` |
| `sh ../.github/security/run-dotnet-audit.sh` (api) | 0 | `dotnet: 0 finding(s) at the gate's level; 0 known, 0 new.` |
| `sh .github/security/run-semgrep.sh` (repo root; Semgrep is installed) | 0 | `semgrep: 1 finding(s) at the gate's level; 1 known, 0 new.` There are 2 warnings, both on unchanged lines (`InfrastructureParityTests.cs:35-36`, `Path.Combine`). There are parse warnings for `AdminHostTests.cs` and `RateLimitLogTests.cs`, and for both `Program.cs` files as on the base (note N-3) |
| gitleaks | — | **NOT RUN**: gitleaks is not installed here (`which gitleaks` finds nothing). Covered by `security.yml` jobs `gitleaks-pr` ("Secret scan (gitleaks, this pull request's commits)") and `gitleaks-history` |

**Secrets.**
- **The diff.** `git diff f3af2dc d679abc`, grepped for password, secret, token and connection
  string, shows only:
  - test constants already in `ApiFactory`;
  - S-5's connection string, `Server=127.0.0.1,1;Database=ISO4_NeverOpened;...`, which holds no
    credentials.
- **The logs.** The two live-probe API logs (`admin-live.log`, `admin-live2.log`) and the e2e log
  were each grepped with
  `grep -ciE 'Password=|Passw0rd|test-only-build-token|test-signing-key|Bearer ey|Iso4-Tester'`.
  The pattern covers:
  - the test and e2e passwords (`Test-Only-Passw0rd!`, `E2e-Only-Passw0rd!`);
  - my probe users' password;
  - the build token and the signing key.

  All three logs gave `0`.

**4.2 Start-up refusal, black box.** The head Release `DigitalHub.Api.dll` ran with an unreachable
connection string and dummy `Auth__*` values. It loaded no user-secrets, because the environment
is not Development. Each run was wrapped as `env ... timeout 20 dotnet DigitalHub.Api.dll`, and
each printed `rc=127` (non-zero, well before the 20 s timeout). My grep pattern cut the quoted
messages short at the first `r`, so the full texts below come from `AllowedHostsSetting.cs`. The
printed prefix is shown in brackets.

| Environment | `AllowedHosts` | Result |
|---|---|---|
| `Production` | unset | rc=127, `AllowedHosts is not configured. Set the exact host ...` (printed: `InvalidOperationException: AllowedHosts is not configu`) |
| `Prod` | `*` | rc=127, `AllowedHosts must list exact hosts: no blank entry and no "*".` (printed: `... no blank ent`) |
| unset (`ASPNETCORE_ENVIRONMENT` and `DOTNET_ENVIRONMENT` removed) | `0.0.0.0` | rc=127, `... "0.0.0.0", "[::]" and other unspecified addresses allow every host.` (printed: `... "0.0.0.0", "[::]" and othe`) |
| `Production` | ` studio.test.invalid` | rc=127, `... with no spaces around an entry.` (printed: `... with no spaces a`) |
| `Production` | `zzsecretzz.invalid;*` | rc=127; `grep -c zzsecretzz` on the whole output is `0`, so the value is never echoed |

**4.3 Host filtering, live.** The head API ran as `Production` on `127.0.0.1:4201`, with
`AllowedHosts=studio.test.invalid`, against `DigitalHubContent_Test` (the connection string came
from user-secrets with the catalog replaced; nothing printed).

| Request | Answer |
|---|---|
| `GET /health` with `Host` `digitalhub.test.invalid`, `www.digitalhub.test.invalid`, `localhost`, `127.0.0.1`, `studio.test.invalid.` (trailing dot), `studio.test.invalid.evil.invalid` | 400 `text/html`, the framework page `Bad Request - Invalid Hostname` (334 bytes; no stack, no path, no version) |
| `GET /api/v1/auth/me` with the website `Host` | 400, the same page |
| `Host: digitalhub.test.invalid` + `X-Forwarded-Host: studio.test.invalid` | 400 |
| `Host: evil.invalid@studio.test.invalid` | 400, empty (Kestrel) |
| Absolute-form target `http://studio.test.invalid/health` with the website `Host`, and the reverse | 400, empty (Kestrel) |
| `Host: STUDIO.TEST.INVALID`; `Host: studio.test.invalid:4201` | 200 (case and port ignored, as documented) |
| HTTP/1.0 with no `Host`: `GET /health`; `GET /api/v1/auth/me`; `POST /api/v1/public/contact` | 200; 401 problem JSON; 401 problem JSON (the documented C-7 residual) |
| **HTTP/1.1 with an empty `Host:` header**, `GET /health` | **200** (finding m-1) |

**4.4 The removed routes, by role** (live, Studio host):

| Caller | `POST /api/v1/public/contact` | `POST /api/v1/public/apply` | Control `POST /api/v1/zz-control/x` |
|---|---|---|---|
| Anonymous, JSON `{}` (ISO-6 S-5's exact request) | 401 `application/problem+json`, `{"type":"https://tools.ietf.org/html/rfc7807","title":"Authentication is required.","status":401,"code":"unauthorized"}` | the same | — |
| Anonymous, multipart; anonymous `GET` | 401, the same body | 401 | — |
| Anonymous, 21 MB JSON body | 401, 119 bytes (no 413, no 500, no read) | — | — |
| Admin | 405, empty, `Allow: DELETE, GET, PUT` | 405, empty, the same `Allow` | 405, the same |
| Editor (created for the probe) | 405, 0 bytes | 405, 0 bytes | 405, 0 bytes |
| HR (created for the probe) | 405, 0 bytes | 405, 0 bytes | 405, 0 bytes |
| Editor holding a temporary password (`reset-password`) | 403 problem JSON `password_change_required` | 403, the same | 403, the same |
| Admin, 21 MB JSON body | 405, empty | — | — |

The other verbs and shapes, as admin, on `/api/v1/public/contact`: `GET`, `PUT` and `DELETE` get
404 with an empty body; `PATCH` gets 405. `POST /api/v1/public/contact/` and
`/API/V1/PUBLIC/CONTACT` get 405. `POST /api/v1/public/contact/x` gets 404, empty.
`GET` and `POST /api/v1/public`, and `POST /api/v1/public/order`, get 404 problem JSON
`unknown_collection`. A wrong-record probe does not apply: no route with a record id was added or
changed.

- Nothing was stored. Every answer above came before any handler, and H-3 asserts
  `contact rows ... -> 0` on the head.
- The three users I created were deactivated afterwards, each answering 200.
- The deploy doc's "401 without a session; with one, 404 or 405 (a 405 has an empty body), or 403
  `password_change_required`" matches every observed answer.

**4.5 Unknown fields, body size, error shape.** ISO-4 adds no route that takes a body, so there are
no unknown fields to refuse. Body size: in 4.4, a 21 MB body gets 401 or 405 without being read.
Error shape:
- the auth answers are RFC 7807 with no internals;
- the host refusal on the admin API is the framework's fixed HTML 400 (`text/html`, 334 bytes,
  `Bad Request - Invalid Hostname`). It is not RFC 7807 and shows no internals (note N-6);
- the routing 404 and 405 have empty bodies. That is not RFC 7807, but it is base behaviour,
  recorded as F-ISO4-2 (A-7) by gate 1.

**4.6 What the change cannot do (proofs of refusal).** The admin API cannot start outside
Development and Testing with no host, a wildcard, an unspecified address or a padded entry (S-1 to
S-5, and 4.2). It cannot be reached under another host name, by any route (H-1, 134 requests; and
4.3). It cannot be reached through a forged `X-Forwarded-Host` (H-5, and 4.3). It cannot run form
code: there is no reference (H-4), no template (H-2), and nothing is stored (H-3).

### 5. Beyond the plan

- **Static scope.**
  - `git diff --name-only f3af2dc d679abc` lists exactly the 4.1 files and the records.
  - The two `AllowedHostsSetting.cs` copies differ only on line 3, the namespace (`diff`).
  - Each commit has an `ISO-4:` subject and the `Co-Authored-By` trailer.
  - c2a (`d271e53`) touches only the two `AllowedHostsSetting.cs` files and `DeploymentSettings.cs`.
  - c3b (`5a965d0`) touches only `AdminHostTests.cs`: H-3's body, plus a new private const
    `ControlPath` and a new private `ReadAsync`, both used only by H-3 (note N-1).
- **Deleted tests have twins.** By `grep` in `api/tests/DigitalHub.PublicApi.Tests`, each deleted
  name exists under the same name:
  - all 13 `CareersTests` apply names, in `PublicApplyTests.cs`;
  - the six contact names and the empty-proxy name, in `PublicContactTests.cs`;
  - the two body-limit names, in `PublicBodyLimitTests.cs`;
  - the rate-limit log name, in `PublicRateLimitLogTests.cs`.
- **The admin name list** (`head-admin2.trx`, 636 results) has these counts:
  - `AdminHostTests` 5;
  - `AllowedHostsSettingTests` 29;
  - `AdminForwardedHeadersTests` 3;
  - `ContactInboxTests` 2;
  - R-1 1.

  That is the 40 added. There are 0 results named `PublicContactTests`, `PublicContactEmptyProxyTests`,
  `CareersTests.An_application...`, `A_refused_contact_submission...`, `...contact_body_is_refused...`
  or containing `public/contact`, so the removed names are gone.
- **Kept tests.**
  - In `CareersTests.cs`, the base and head text of `Ended_vacancies...`, `Hr_sees_counts...`,
    `Authorization_matches_for_every_endpoint` and `ApplyDedupeTests` hash identically (`md5sum`).
    So the role-matrix test behind `PROJECT_PROFILE.md` line 21 is unchanged.
  - The only lines the diff adds to that file are the class fixture change.
  - `BuildContentTests`, `RequestBodyLimitTests` and `AbortedRequestTests` lost only the contact
    cases or the seed path. No kept assertion changed.
  - R-1 asserts more than the case it replaces: 429, the policy, the path, the /24, no full address
    and no token.
- **The e2e harness** sends `Host: 127.0.0.1` to the admin API:
  - the Vite proxy has no `changeOrigin`;
  - `e2eApiOrigin` is `http://127.0.0.1:<port>`.

  The 39/39 run confirms that no e2e caller uses another host.
- **ISO-6 compatibility (round 2 plan).** Nothing in ISO-4 conflicts with it.
  - **S-5**: anonymous `POST` to both form paths on the Studio host, `Content-Type:
    application/json`, `{}`. It gets 401 problem JSON with `code` `unauthorized`, ISO-6's
    "answered by the admin API" signature. The body holds none of S-5's form markers
    (`validation_failed`, `invalid_form`, `rate_limited`, `data-code`), so S-5 passes. 404 or 405
    would also pass it.
  - **S-4**: the website `Host` on the Studio entry gets 400 `text/html` containing `Bad Request -
    Invalid Hostname`, before routing. That is inside S-4's {400, 404, 421}, and never 405 or 401.
  - **The website's strict 404** (W-R, W-X, W-H, W-E): ISO-4 changes only the admin API. The admin
    answers a website-host request with 400, and an empty-host request with 200 or 401. ISO-6
    already classes both as failures that reveal a forward to the admin API, which is the intended
    detection. ISO-4 makes no website answer 405.
  - ISO-4 plan section 12's "Not affected" was written before S-5 existed, but it still holds
    (note N-2).
- **Paging and concurrent edits.** Not applicable: ISO-4 adds no list route and no versioned write.
  The kept paging e2e (ADM-06) passed with the seeds repointed to the public API.

### 6. Findings

No Blocker. No Major.

**m-1 (Minor). The deploy doc understates the empty-`Host` residual.**

- **Steps:**
  1. Run the head admin API as `Production` with `AllowedHosts=studio.test.invalid`.
  2. Send the raw request `GET /health HTTP/1.1\r\nHost:\r\nConnection: close\r\n\r\n`.
- **Expected:** what `docs/security-deployment.md` ("Studio API: the required host") describes. It
  names the residual as "a request with no `Host` header at all (HTTP/1.0)".
- **Actual:** `HTTP/1.1 200 OK` with the health JSON. An HTTP/1.1 request with an empty `Host`
  value also passes host filtering, because `AllowEmptyHosts` covers both.
- **Effect:** documentation only. The behaviour is the accepted C-7 residual, and ISO-6's W-E and
  S-E probe it.
- **Fix:** the developer words the residual as "no `Host` header, or an empty one".

### 7. Notes (not findings, for gate 2)

- **N-1.** c3b adds `ControlPath` and `ReadAsync`. C-4 (round 2) says "No other method or helper
  in `AdminHostTests.cs` changes". No existing member changed, and both additions serve H-3 only.
  The developer flagged this in R2.2. Gate 2 confirms the reading.
- **N-2.** Plan section 12's ISO-6 row predates ISO-6's S-5. It is verified in section 5 that S-5
  passes on ISO-4's head, so the row is stale in wording only.
- **N-3.** Semgrep reports parse warnings (partial parse) for the new `AdminHostTests.cs` and the
  changed `RateLimitLogTests.cs`, as it does on the base for both `Program.cs` files. The gate is
  `0 new`.
- **N-4.** The anonymous `/health` answers with the database check's status on the Studio host.
  This is base behaviour and is unchanged by ISO-4.
- **N-6.** The host refusal (400 `text/html`, the framework's `Bad Request - Invalid Hostname`
  page) is not RFC 7807.
  - It is ASP.NET Core's default host-filtering answer, sent before any application code.
  - It leaks nothing: a fixed text, with no path, no version and no stack.
  - ISO-6's probes key on exactly this text to recognise the admin API's refusal.
  - Changing it would be a separate decision, so it is not a finding here.
  - ISO-5's test report describes the public API's host refusal as "the framework's empty 400". I
    did not probe the public API in this round.
- **N-7. State left behind.**
  - In `DigitalHubContent_Test`: three deactivated probe users `iso4t-*@digitalhub.test`, and one
    increment of the null-vacancy `application_counts` from the c2b replay (618 to 619).
  - `DigitalHubContent_E2e` is now populated by the 39/39 run; it was empty before.
- **N-5.** Local runs need `npm ci` in `website/` before the admin suite
  (`ApiAcceptedContentTests`), and `VITE_PUBLIC_SITE_URL` for the Studio build. Both are
  pre-existing and set in CI.

### 8. Coverage rows verified

| Item | Status after this round | Evidence |
|---|---|---|
| No `/api/v1/public/*` route (H-2); on the Studio host the form paths answer like a never-routed path and store nothing (H-3 round 2; E-1) | Verified locally; M-a still Pending CI | H-2 red at c1, green at head; H-3 red at c2b (201, control 405), green at head (405 = control, `Allow: DELETE, GET, PUT`, 0 rows); E-1 `ok 1` with its logged line; the live role matrix in 4.4 |
| A test sends every admin route with the website's host and gets 400 (H-1) | Verified | E = 63, N = 138 at c1; E = 61, N = 134 at head; live probes in 4.3 |
| `AllowedHosts` required and exact outside Development and Testing; no hostname committed; form settings gone (S-1 to S-6) | Verified | red at c1 (20 + S-4, S-5, S-6), green at head; black-box start-up in 4.2 |
| The host check is shared and cannot drift (parity row) | Verified | `FileNotFoundException` at c1; 54/54 and 195/195 at head; the `diff` shows only the namespace line |
| `X-Forwarded-Host` cannot change the checked host (H-5) | Verified | H-5 green; the live 400 in 4.3 |
| No Forms reference; `ApplyPage` branches gone (H-4, C-5) | Verified | H-4 red at c1, green at head; the C-5 grep is empty |
| Group D and F deleted, each with a twin or rewritten | Verified | section 5: all 23 deleted names have public twins; the head name counts give 40 added and 0 removed names remaining, out of 636 |
| Forwarded-headers tests on the admin API (F-1 to F-3); R-1 | Verified | green at c1 and at head |
| `PROJECT_PROFILE.md` line 21 stays true | Verified | `Authorization_matches_for_every_endpoint` in the 636 green |
| GAP-38 closes (C-8) | Verified | H-2, H-3 (round 2), H-4 and C-5 as above |
| e2e seeds repointed to the public API | Verified | `ok 6` (ADM-06 inbox), `ok 21` (10.19) |
| `no-hiring-system.test.ts` reads the public controller, assertion unchanged | Verified | the diff; website 503 passed |
| The Studio e2e suite passes with the admin filtering hosts | Verified locally (39 passed); M-a Pending CI | section 2, check 8 |
| Development and Testing keep working | Verified | the e2e admin ran as Development with `AllowedHosts=127.0.0.1`; `ApiFactory` 636 green |
| Deploy doc and `api/README.md` (C-7 round 2) | Verified, with m-1 | the diff read against C-7; the observed answers in 4.4 |
| Existing suites equal the base apart from the stated changes | Verified locally | admin 636, public 195, website 503 + 1 skipped, Studio 124, e2e 39 |
| CI, Security and Workflow lint on the PR head (M-a to M-e) | Pending CI | nothing pushed |

Verdict: APPROVED
