# ISO-5 plan: the website's web.config proxies `/api/v1/public/*` to the public API, the website form tests run against it, and the public API's host and proxy settings become required

- Change id: ISO-5. Branch: `change/ISO-5`, cut from `origin/rebuild/dotnet-platform` at
  `266b1240023f536958cdfeca6c3e4e51aa37b022` (ISO-3, #79). It is **rebased onto the post-F4 base
  before any code is written** (5.0). Worktree: `D:\work\DigitalHub\dh-platform-claude-iso-5`.
- Author: architect. Round 1 and **round 2**, both 22 November 2026. Round 2 answers
  `plan-review.md` Round 1 (F-1 to F-12) and two owner answers (section 12).
- Files read first:
  - the rules: `docs/changes/README.md`, `AGENTS.md`, `ENGINEERING_STANDARDS.md`,
    `docs/PROJECT_PROFILE.md`, `docs/quality/refinement-plan-2026-10-28.md`;
  - the design: `docs/adr/0001-split-public-forms-api.md`, `docs/security-deployment.md`;
  - the hand-offs: the ISO-2 and ISO-3 records;
  - this change: `docs/changes/ISO-5/plan-review.md`;
  - F4's plan:
    `D:\work\DigitalHub\dh-platform-claude-log-forging\docs\changes\log-forging-f4\plan.md`.

  All of them exist.

## 1. Item

- **Closes:** refinement plan Track G2, **ISO-5**. It closes part of **GAP-36** (refinement plan
  line 112). GAP-36 stays open until ISO-4 and the Wave 3 route list land.
- **Track:** G2, isolation (ADR 0001, accepted 19 November 2026; the owner's words: "accepted").
- **The owner's request** (22 November 2026, given to the orchestrator), quoted: "ISO-5 the
  website's web.config proxies /api/v1/public/* to the public API and nothing else; the website
  end-to-end form tests run against the public API. ... Owner's words, 22 November 2026: "Start
  iso 5"".
- **Done when** (refinement plan line 216, quoted): "The generated `web.config` has exactly that
  one proxy rule; the contact and apply browser tests pass".
- **ADR 0001, point 6** (quoted): "The website's `web.config` proxies `/api/v1/public/*` to the
  public API and nothing else. There is no route from the website's domain to the admin API."
- **Order rule.**
  - The G2 checklist in `docs/changes/README.md` says: "ISO-4 merges only after ISO-5".
  - Refinement plan line 215 says, of ISO-4: "Merged after ISO-5".
  - Line 270 gives the reason: "the form browser tests run against the public API before the
    admin API drops the routes".
- **Owner decision O-1, answered** (section 9): "Set them in ISO-5" (22 November 2026, Claude
  Code session). So the public API's `AllowedHosts` and `ForwardedHeaders:KnownProxies`, ISO-2
  hand-off items 1 and 2, are **in scope**. This overrides the reviewer's F-12.
- **Owner decision O-2, answered** (section 9): "Run F4 fix now" (22 November 2026, Claude Code
  session).
- **Hand-offs carried in:**
  - ISO-2 `implementation.md` section 10, items 1 (`AllowedHosts`) and 2 (`KnownProxies`), in
    scope through O-1.
  - ISO-3 `implementation.md` section 10, quoted: "the website's form tests against the public API
    need, in `DigitalHubContent_E2e`, the user `dh_public_forms` and its membership in
    `dh_public_forms_role`, created by the elevated account the way the CI step does. They also
    need a login on the e2e server and a `ConnectionStrings:PublicForms` setting for the public
    API process."
- **Dependency DEP-1, the gate 1 precondition.** It comes from ISO-2 `delivery-approval.md`, "F4
  weighed", lines 99-121. The owner chose the fix (O-2), so the acceptance route no longer
  applies. **DEP-1 is met when `change/log-forging-f4` has merged into
  `rebuild/dotnet-platform`.** F4 stays out of ISO-5's scope, as its own change (B-8).

## 2. Current state

### 2.1 The generated web.config proxies nothing

- `website/src/iis/web-config.ts`, lines 4-6, says: "It is configuration for the site IIS serves
  from out/. It does not proxy anywhere. ... Routing to the Content API is Phase D."
- `renderWebConfig` (line 186) writes the redirect rules, "Clean URLs" and "Folder addresses"
  (lines 159-173). Every action is a relative rewrite, a same-site redirect or a custom 404.
- `grep -c 'type="Proxy"\|Rewrite" url="http' website/src/iis/web-config.ts` gives `0`.
- `website/test/web-config.test.ts`, lines 149-154, asserts the opposite of ISO-5:
  - `not.toMatch(/type="Proxy"|<proxy|reverseProxy|applicationRequestRouting/i)`;
  - `not.toMatch(/url="[^"]*\/api/)`;
  - `not.toContain("hiring")`.
- Site-wide error pages: `httpErrors` is `errorMode="Custom" existingResponse="Replace"` (lines
  225-230).
- Site-wide headers (lines 103-112 and 231-233): `X-Content-Type-Options`, `Referrer-Policy`,
  `X-Frame-Options`, and `Cache-Control: public, max-age=0, must-revalidate`.
- `renderWebConfig` has three callers:
  - `website/scripts/write-web-config.ts:40`;
  - `website/scripts/check-output.ts:461`, which fails the build unless `out/web.config` equals
    the render;
  - `website/src/content/check-content.ts:25`, the ADM-02 check run by `ApiAcceptedContentTests`.
    It throws the XML away.

### 2.2 The forms post to relative paths on the website's origin

- **Contact:** `website/behaviors/contact.js:30` posts JSON with
  `fetch('/api/v1/public/contact', { method: 'POST', ... })`.
- **Apply:** `website/src/components/ApplyForm.tsx:14` is a native multipart form with
  `action="/api/v1/public/apply"`. It has no size check in the browser. It is on
  `/careers/apply`; the snapshot has `"vacancies":0`.
- **The public API's apply answers** are HTML pages: 201 with `data-code="accepted"`, or 400, 413,
  429 or 503 (`ApplicationIntake.cs:21-150`).
  - It needs a careers or general mailbox, or it answers 503 (lines 100-106).
  - With `Email:Host` empty, it accepts and sends nothing (`EmailSender.cs:20-25`).
- **The public API's body limit.** `RequestBodyLimitMiddleware` answers the apply 413 page as soon
  as `Content-Length` is over `CvFile.BodyLimit`
  (`api/src/DigitalHub.PublicApi/Infrastructure/RequestBodyLimit.cs:29-31, 58-62`). That limit is
  `MaxBytes + 64 * 1024`, with `MaxBytes = 5 * 1024 * 1024` (`CvFile.cs:10-11`): 5,308,416 bytes.

### 2.3 Today's "browser tests" for the forms never reach an API

- The contact tests mock the API with `page.route`: `pages.spec.ts:44`, `consent.spec.ts:230`
  and `consent.spec.ts:246`.
- **There is no apply browser test.** `grep -n "apply" website/browser-tests/*.ts` finds nothing.
- `website/tools/serve-built.mjs` (23 lines) serves `out/` only. Line 10 decodes the path with
  `decodeURIComponent`.
- CI `website-browser` (`ci.yml:445-524`) has no SQL Server and no API.

### 2.4 The end-to-end harness knows only the admin API

- `studio/playwright.config.ts:19-38` starts two web servers: the admin API and Vite.
- `studio/e2e/start-api.ts` (120 lines):

  | Lines | What they do |
  |---|---|
  | 10-17 | Spread all of `process.env`, then delete only `ConnectionStrings__ContentAdmin` |
  | 26-33 | Drop and recreate `DigitalHubContent_E2e` |
  | 45 | Build **only** `DigitalHub.Api` |
  | 47-51 | Migrate with dotnet-ef, as the elevated account |
  | 56-75 | Grant **only** `dh_content_app` |

- `studio/e2e/env.ts:67-83` (`apiEnv`) holds admin settings only. There is no public forms
  connection string and no port for a public API.
- The CI `studio` job sets `Auth__SigningKey` and `ConnectionStrings__ContentAdmin` (`sa`) at job
  level. The public API refuses to start when it is given any `Auth` section (`Program.cs:38-41`).
- `studio.spec.ts:140` and `paging.spec.ts:52` seed the inbox through the admin API's copy of the
  contact route. ISO-4 removes that copy.
- The CI `studio` job creates only `dh_content_app` (`ci.yml:279-283`).
- Local end-to-end fails at "Release migrations", and this session refuses database writes by
  agents.

### 2.5 The public API's host and proxy settings (now in scope, O-1)

- `api/src/DigitalHub.PublicApi/appsettings.json:28-34` has `"ForwardedHeaders": { "KnownProxies":
  [] }` and `"AllowedHosts": "*"`.
- `Program.cs:48-53` skips an entry that is not an IP address, with no message.
- `Program.cs:60-71`: with no known proxies, `X-Forwarded-For` is ignored.
- Environments in the tests:
  - `PublicApiFactory` uses `Testing` (`PublicApiFactory.cs:23`);
  - `PublicApiIsolationTests.cs:219` uses `Development`.
- Proxy settings in the tests:
  - `PublicContactTests.cs:181` sets `KnownProxies:0` to `10.10.10.10`;
  - `PublicContactEmptyProxyTests` (line 188) relies on an empty list in `Testing`.
- The domains are open decision **D1** (`docs/business-analysis.md:462`), and the server layout
  is not decided. **ISO-5 commits no production hostname or address** (3.5).

### 2.6 F4, the base, and open work (re-checked for round 2)

- **The base moved.** `git fetch origin` shows `266b124..aca11b0`, one commit:
  `aca11b0 GAP-11c-deferred: Record D-002 and D-003 for GAP-11d (#80)`. It changes seven `docs/`
  files and none of ISO-5's.
- **F4 is not merged.** `change/log-forging-f4` is at `266b124`, in
  `D:\work\DigitalHub\dh-platform-claude-log-forging`, under revision.
- **F4's planned files** (its plan, section 4):
  - `api/src/DigitalHub.Api/Program.cs`;
  - `api/src/DigitalHub.PublicApi/Program.cs` (lines 24-26 and 137);
  - new `Infrastructure/LogFormat.cs` and `Infrastructure/LogValueEscaper.cs` in both APIs;
  - `api/tests/DigitalHub.PublicApi.Tests/InfrastructureParityTests.cs`;
  - new `PublicLogForgingTests.cs`, `LogValueEscaperTests.cs` and
    `api/tests/DigitalHub.Api.Tests/LogForgingTests.cs`.
- **Overlap:** one file, `api/src/DigitalHub.PublicApi/Program.cs`. ISO-5 changes lines 48-53. By
  "Parallel changes must change different files", ISO-5 edits it only after F4 merges (5.0).
- **Open pull requests:** `gh pr list --state open` gives only **#60** (draft) on
  `studio/e2e/redirects.spec.ts`. No overlap.
- **Reference baselines**, from run **45004337026** (`266b124`). They are re-taken after F4 (5.0).

  | Suite | Result |
  |---|---|
  | API, admin | `total="596"` |
  | API, public | `total="102"` |
  | Website Vitest | `tests="480"` |
  | Website browser | default 4 run, 25 skipped; consent 28 run, 1 skipped |
  | Studio end-to-end | `tests="34"` |

## 3. Design

### 3.1 The proxy rule (F-1: a narrow capture class)

`renderWebConfig` gains a required option, `publicFormsApi`. It writes one rule, **first** in
`<rules>`:

```xml
        <rule name="Public forms API" stopProcessing="true">
          <match url="^api/v1/public/([a-z]+)$" ignoreCase="false" />
          <action type="Rewrite" url="{publicFormsApi}/api/v1/public/{R:1}" appendQueryString="true" />
        </rule>
```

- **Within the owner's words, and stricter.** The rule proxies the prefix `/api/v1/public/`, but
  the captured part is lower-case letters only, so no encoding of any kind can turn `{R:1}` into
  another path. That holds whether IIS matches the raw URL or the decoded one.
  - None of these are proxied: `..%2F..%2Fauth%2Flogin`, `%2e%2e/x`, `contact%3Fx`, `contact/`,
    `contact.json`, `API/v1/public/contact`. Each gets the website's own 404.
  - `contact` and `apply` match. Any other single word reaches the public API, which answers 404
    (`PublicRouteGate`, `PublicRouteTests`).
- **Rejected: `^api/v1/public/(.*)$`** (round 1). The reviewer showed that `../`, an encoded `?` and
  `%25` pass through it, so it relied on IIS behaviour that cannot be claimed without IIS.
- **Rejected: `(contact|apply)`.** It would copy the API's route list into the website, and the
  owner named the prefix.
- **First, with `stopProcessing`.** No redirect row can take a form path. No other rule has an
  outbound target, so the website has no route to the admin API (W-1, E-3).

One location block goes with the rule. It holds settings for that path; it is not a second rule.

```xml
  <location path="api/v1/public">
    <system.webServer>
      <security>
        <requestFiltering allowDoubleEscaping="false">
          <requestLimits maxAllowedContentLength="10616832" />
        </requestFiltering>
      </security>
      <httpErrors existingResponse="PassThrough" />
      <httpProtocol>
        <customHeaders>
          <remove name="X-Content-Type-Options" />
          <remove name="Referrer-Policy" />
          <remove name="X-Frame-Options" />
          <remove name="Cache-Control" />
          <add name="Cache-Control" value="no-store" />
        </customHeaders>
      </httpProtocol>
    </system.webServer>
  </location>
```

- **`allowDoubleEscaping="false"`** is written explicitly (F-1), and W-2 asserts it.
- **`maxAllowedContentLength="10616832"`** is twice `CvFile.BodyLimit` (F-2).
  - A CV body over 5,308,416 bytes still reaches the API, which answers its own 413 page with the
    CV message.
  - W-2 asserts `BodyLimit < L ≤ 2 × BodyLimit`.
  - **Residual:** a body over 10 MiB is refused by IIS (404.13) before ARR, and the visitor sees
    the website's 404 page. Without the cap, IIS would accept up to 30,000,000 bytes.
  - A friendlier answer would need a size check in `ApplyForm.tsx`, or a new page. Both change
    the locked design, so this is follow-up F-ISO5-1 (section 9).
- **`existingResponse="PassThrough"`** keeps the API's own 400, 404, 413, 429 and 503 bodies.
- **Headers.** The three `<remove>` lines avoid sending two copies of headers that
  `SecurityHeadersMiddleware` already sets. `no-store` stops a form answer from being cached. HSTS
  and the CSP Report-Only header stay inherited; the API sends neither by default.
- **Phase D checks (F-9).** These two are recorded in `docs/security-deployment.md` and in the
  risks table:
  - Errors that IIS or ARR generate on this path (502.3, 404.13) carry none of the three removed
    headers.
  - ARR forwards the website's cookies to the public API, which ignores them. Stripping `Cookie`
    needs `allowedServerVariables` at server level, so it goes with the Phase D ARR setup.

### 3.2 Where the public API's address comes from

- **The setting.** A new build setting, **`PUBLIC_FORMS_API_URL`**, is read by
  `website/src/iis/public-forms-api.ts` (`readPublicFormsApi(env)`). It is required and has no
  default, like `PUBLIC_SITE_URL`.
- **What it accepts.** An absolute `http:` or `https:` origin with a host, and:
  - no user or password, no path except `/`, no query and no fragment;
  - not the `PUBLIC_SITE_URL` origin.

  The renderer checks the value again.
- **Callers.**
  - `write-web-config.ts` and `check-output.ts` read the setting.
  - `check-content.ts` passes the exported constant `redirectCheckPublicFormsApi =
    "http://127.0.0.1"`, because it throws the XML away.
- **Rejected:**
  - A fixed address: it fixes the Phase D layout in a website file.
  - An ARR server-farm name: if the farm is missing, a spoofed lookup of a single-label name
    could receive the form data.
  - A deploy-time rewrite map: a second file that nothing in CI checks.

### 3.3 The browser tests run through the generated rule (F-1, F-5, F-7)

A new module, `website/tools/public-forms-proxy.mjs`, with types in a `.d.mts` file, is used by
`serve-built.mjs`. It models what IIS would do with `out/web.config`.

- **Classifying each `<action ... url="...">`.**
  - **Site-relative:** it starts with `/` or is exactly `{R:1}.html`, and has no scheme, no
    leading `//` and no `{...}` but `{R:1}`.
  - **Outbound target:** anything else.

  There must be exactly one outbound target, in a `type="Rewrite"` rule. Any other count, or any
  `type="Proxy"`, and the server refuses to start. W-1 uses the same definition (F-5).
- **Matching.** The rule's pattern is tested against the **raw** request path: no leading slash,
  no decoding. A match is forwarded with `{R:1}` and the raw query string. Every other path is
  served as files, as today.
- **Loopback only.** The target must be `127.0.0.1`, `[::1]` or `localhost`. For any other
  target, every match gets a 502 and nothing is contacted.
- **No self-target.** If the target port equals the server's own loopback port, the server
  refuses to start.
- **Upstream failure.** If the connection is refused, reset, or gives no answer within 15
  seconds, the request gets a 502 `text/plain` (`public forms API unavailable`) and the server
  keeps serving. In `website-browser` nothing listens on the target, and those tests mock in the
  browser.
- **Headers.**
  - Hop-by-hop headers are dropped both ways: `Connection` and the headers it names,
    `Keep-Alive`, `Proxy-Authenticate`, `Proxy-Authorization`, `TE`, `Trailer`,
    `Transfer-Encoding`, `Upgrade`.
  - `Host` is kept, as ARR does with `preserveHostHeader`.
  - The connection address is appended to `X-Forwarded-For`, as ARR does.
- **Bodies** are streamed both ways, and the status is kept.
- **Not an open proxy.** It listens on `127.0.0.1` only (`serve-built.mjs:23`). The target is
  fixed at startup, and a request cannot choose the host.

### 3.4 The website form tests run against the public API in the end-to-end harness

The live tests go in `studio/e2e`. That harness already owns `DigitalHubContent_E2e`, and it runs
the admin API, which the tests need to set the careers mailbox and to read the inbox.

1. **`env.ts`.**
   - **Ports.** `e2ePublicApiPort` (`DH_E2E_PUBLIC_API_PORT`, default `5098`) and
     `e2eWebsitePort` (`DH_E2E_WEBSITE_PORT`, default `5175`), with their origins. Neither port is
     used today.
   - **`publicFormsConnectionString`.**
     - It reads `ConnectionStrings__PublicForms` in CI. Locally it reads the user-secrets list
       `readConnectionString` already reads, under key `ConnectionStrings:PublicForms`.
     - It is rewritten to `DigitalHubContent_E2e` and checked with `assertSafeCatalog`.
     - It is refused unless the user is `dh_public_forms` (`User ID` or `UID`). It is also
       refused if it contains, in any case or spacing (F-6):
       - `Integrated Security` (`true`, `yes` or `SSPI`);
       - `Trusted_Connection`;
       - `Authentication`.
   - **`publicApiProcessEnv(parent)`, an allow-list (F-6).**
     - It copies only these from the parent: `PATH`/`Path`, `PATHEXT`, `HOME`, `USERPROFILE`,
       `TEMP`, `TMP`, `SystemRoot`, `windir`, `SystemDrive`, `ComSpec`, `ProgramData`,
       `ProgramFiles`, `APPDATA`, `LOCALAPPDATA`, `DOTNET_ROOT`, `DOTNET_CLI_HOME`,
       `NUGET_PACKAGES`.
     - It sets exactly these:

       | Setting | Value |
       |---|---|
       | `ASPNETCORE_ENVIRONMENT` | `Production` |
       | `ASPNETCORE_URLS` | the public API origin |
       | `ConnectionStrings__PublicForms` | the checked connection string |
       | `AllowedHosts` | `127.0.0.1` |
       | `ForwardedHeaders__KnownProxies__0` | `127.0.0.1` |
       | `Contact__PermitLimit` | `1000` |
       | `Email__Host` | empty |
       | `UseArtifactsOutput` | `true` |
       | `ArtifactsPath` | the artifacts folder |

     - A final check throws if any key matches
       `/^(ASPNETCORE_|DOTNET_)?(Auth|ConnectionStrings)(__|:)/i`, except
       `ConnectionStrings__PublicForms`.
     - The public API runs as **Production**, so the required settings of 3.5 are used for real.
       `127.0.0.1` is the harness's own loopback address, not a production one.
     - Nothing is printed. Errors name the stage only.
2. **`start-api.ts`.**
   - It also builds `DigitalHub.PublicApi.csproj`, next to line 45.
   - A new stage, "public forms grants", runs after line 75 as the elevated account. It runs the
     statements in `docs/security-deployment.md:46-47`, made idempotent like lines 56-75, and
     nothing else:
     - `CREATE USER [dh_public_forms] FOR LOGIN [dh_public_forms]`;
     - `ALTER ROLE [dh_public_forms_role] ADD MEMBER [dh_public_forms]`.
3. **`start-public-api.ts`** (new): `dotnet run --project <PublicApi> -c Release --no-build
   --no-launch-profile`, with `publicApiProcessEnv(process.env)`. It runs no SQL and holds no
   elevated connection.
4. **`start-website.ts`** (new).
   - It checks that `out/web.config` has one outbound target and that it is
     `e2ePublicApiOrigin`. If not, it fails and prints the build command.
   - It then runs `node tools/serve-built.mjs` in `website/`, with
     `WEBSITE_TEST_PORT=e2eWebsitePort`.
5. **`playwright.config.ts`**: two more web servers after the admin API. Playwright sets them up
   one at a time (`createPluginSetupTasks`).
   - The public API is ready when its `port` answers. The check tries `127.0.0.1`, then `::1`
     (`webServerPlugin.js:146-155`).
   - The website is ready when its `url` answers.
6. **`website-forms.spec.ts`** (new): E-1 to E-4.

**Rejected:**

- **A live API in `website-browser`.** It would need a second reset, migrate and grant path (G-9)
  and a second harness on `_E2e`.
- **Removing the existing mocks.** They test the page script's 400 then 200 messages.
- **Building the website inside the harness.** It would overwrite `out/` on every run.

### 3.5 `AllowedHosts` and `KnownProxies` become required (O-1: "Set them in ISO-5")

The owner's choice can be met without the real values. Both settings become **required, with no
default and no `*`**, and their values are supplied at deploy. The plan is therefore not blocked.

- **New `api/src/DigitalHub.PublicApi/Infrastructure/DeploymentSettings.cs`.** A static
  `KnownProxies(IConfiguration, IHostEnvironment)` returns the proxy list or throws
  `InvalidOperationException`. The message names the key, never the value.
- **Strict in every environment except `Development` and `Testing`.** That includes
  `Production`, `Staging`, a typo such as `Prod`, and an unset environment (ASP.NET Core's default
  is `Production`).
  - `AllowedHosts` must be set. Every `;`-separated entry must be non-blank and contain no `*`.
  - `ForwardedHeaders:KnownProxies` needs at least one entry, and every entry must be a valid IP
    address. Today a bad entry is skipped silently; in strict mode it stops the API.
- **Lenient in `Development` and `Testing`.** Behaviour is unchanged from today.
- **`Program.cs`.** Lines 48-53 become the `DeploymentSettings.KnownProxies` call. Lines 55-71
  stay as they are. Host filtering is the framework's own, driven by `AllowedHosts`.
- **`appsettings.json`.** `AllowedHosts` and the `ForwardedHeaders` block are removed. No default
  remains.
- **New `appsettings.Development.json`** holds only `"AllowedHosts": "*"`.
- **`PublicApiFactory.cs`** gets `builder.UseSetting("AllowedHosts", "*")`, so the `Testing` suite
  does not depend on how the framework treats a missing value.
- **`docs/security-deployment.md`** marks both settings **must-set** for the public API site:
  - `AllowedHosts`: the exact host the API receives behind ARR. That is the D1 domain if ARR keeps
    `Host`.
  - `ForwardedHeaders__KnownProxies__0..n`: the address ARR connects from.
  - What goes wrong:
    - a value that is missing stops the API at startup;
    - an empty list puts every visitor in one rate-limit bucket;
    - a list that is too wide lets a forged `X-Forwarded-For` get around the limits.
  - The values are entered in the Phase D deploy checklist (ISO-6).
- **No invented values.** Tests use `forms.test.invalid` (RFC 2606) and `127.0.0.1`.
- **Rejected: real values now.** D1 and the server layout are open.
- **Rejected: strict in `Production` only.** With that rule, a typo such as `Prod` would fall back
  to `*`.

### 3.6 Why this is one pull request (B-8)

It is one topic: the website's domain reaches the public API, and only as configured.

- The rule, the browser tests through it, and the API's acceptance of proxied requests have to
  land together.
- Without that last part, a Production public API behind the new rule would accept any host,
  which the owner asked to close here (O-1).

About 24 files change, most of them small.

## 4. Scope

### 4.1 Files to create or change

**Website and Studio**, after the rebase in 5.0:

| File | Change |
|---|---|
| `website/src/iis/public-forms-api.ts` (new) | `readPublicFormsApi`, as in 3.2 |
| `website/src/iis/web-config.ts` | Required `publicFormsApi`, checked again; the rule placed first; the location block; `redirectCheckPublicFormsApi`; header comment |
| `website/scripts/write-web-config.ts` | Reads the setting, passes it on, logs the origin |
| `website/scripts/check-output.ts` | Reads the setting for the comparison render (line 461) |
| `website/src/content/check-content.ts` | Passes `redirectCheckPublicFormsApi` |
| `website/tools/public-forms-proxy.mjs` and `.d.mts` (new) | As in 3.3 |
| `website/tools/serve-built.mjs` | Uses the proxy module |
| `website/test/web-config.test.ts` | Adds W-1 and W-2, and a `render` helper. The old test at lines 149-154 is replaced by W-1 (see the P-6 note) |
| `website/test/public-forms-api.test.ts` (new) | W-3, in its own file (F-8) |
| `website/test/public-forms-proxy.test.ts` (new) | S-1 to S-7 |
| `website/README.md` | Documents `PUBLIC_FORMS_API_URL` |
| `studio/e2e/env.ts`, `start-api.ts`, `playwright.config.ts` | As in 3.4 |
| `studio/e2e/start-public-api.ts`, `start-website.ts`, `website-forms.spec.ts` (new) | As in 3.4; E-1 to E-4 |
| `studio/test/e2eForms.test.ts` (new) | H-1 to H-3 |
| `.github/workflows/ci.yml` | Listed below the table |
| `docs/security-deployment.md` | New section "Public forms API: the website proxy and its required settings" (listed below). Lines 200-207 point to it |
| `docs/changes/ISO-5/*` | The records |

`.github/workflows/ci.yml`:

- **studio job:**
  - add `ConnectionStrings__PublicForms` (`Database=DigitalHubContent;User ID=dh_public_forms`
    with the workflow-only password);
  - the login step also runs `CREATE LOGIN [$FORMS_LOGIN] ...`, and is renamed "Create the
    restricted logins for the end-to-end APIs";
  - `cache-dependency-path` adds `website/package-lock.json`;
  - new steps `npm ci` and "Website snapshot build for the form tests", in `website/`, with
    `PUBLIC_FORMS_API_URL: http://127.0.0.1:5098`.
- **website job**, "Snapshot build": `PUBLIC_FORMS_API_URL: http://127.0.0.1:5098`.
- **website-browser job** env: the same.
- No action, pin, runner or `continue-on-error` changes.

The new `docs/security-deployment.md` section covers:

- installing ARR and URL Rewrite, with the proxy turned on at server level;
- `PUBLIC_FORMS_API_URL`;
- setting `preserveHostHeader` explicitly;
- `AllowedHosts` and `KnownProxies` as must-set (3.5);
- `useOriginalURLEncoding` and `allowDoubleEscaping`, to verify;
- the 10 MiB cap and the 404.13 residual;
- F-9's headers and cookies;
- binding the public API site to loopback or a private address, which ISO-6 checks.

**API**, only after F4 has merged and ISO-5 has rebased (5.0):

| File | Change | Touched by F4? |
|---|---|---|
| `api/src/DigitalHub.PublicApi/Program.cs` | Lines 48-53 become the `DeploymentSettings.KnownProxies` call | **Yes**, lines 24-26 and 137. ISO-5 edits it only after F4 merges |
| `api/src/DigitalHub.PublicApi/Infrastructure/DeploymentSettings.cs` (new) | As in 3.5 | No. F4 adds `LogFormat.cs` and `LogValueEscaper.cs` in the same folder, which are different files |
| `api/src/DigitalHub.PublicApi/appsettings.json` | Remove `AllowedHosts` and `ForwardedHeaders` | No |
| `api/src/DigitalHub.PublicApi/appsettings.Development.json` (new) | `"AllowedHosts": "*"` | No |
| `api/tests/DigitalHub.PublicApi.Tests/PublicApiFactory.cs` | `UseSetting("AllowedHosts", "*")` | No |
| `api/tests/DigitalHub.PublicApi.Tests/DeploymentSettingsTests.cs` (new) | D-1 to D-7 | No |

`DeploymentSettings.cs` has no admin copy, so it adds no `InfrastructureParityTests` row. The
admin API's own `AllowedHosts` is ISO-4's.

### 4.2 Out of scope

| Nearby item | Where it goes |
|---|---|
| F4 | `change/log-forging-f4` (DEP-1) |
| The admin API's route copies and its `AllowedHosts`; repointing `studio.spec.ts:140` and `paging.spec.ts:52` to `e2ePublicApiOrigin` | ISO-4, after ISO-5 |
| The real values of `AllowedHosts`, `KnownProxies` and `PUBLIC_FORMS_API_URL` | The Phase D deploy (ISO-6), after D1 and the layout are decided |
| The exposure test, the allow-list, the real IIS and ARR, stripping `Cookie` | ISO-6 (GAP-37, O-13) |
| F-ISO5-1, a friendly answer for a body over 10 MiB | For the owner to schedule |
| `api/src/DigitalHub.Api/**`, `DigitalHub.Forms`, migrations, `studio/src/**`, `studio/public/web.config`, `packages/`, `.github/security/`, the existing browser specs and `expected.json` | Not changed |

## 5. Test plan

### 5.0 Order of work (F-4)

1. **Wait for DEP-1.** Gate 1 approves only after `change/log-forging-f4` has merged. The developer
   starts only then.
2. **Rebase.** Run `git fetch origin`, then `git rebase origin/rebuild/dotnet-platform`. This is
   local only: the branch holds only records and has not been pushed. Quote the new base SHA.
3. **Re-check the overlap.**
   - Quote `git diff --name-only 266b124 origin/rebuild/dotnet-platform` and
     `gh pr list --state open --json number,files`.
   - Take F4's real file list from its merged squash commit, not from its plan.
   - Report any file shared with 4.1 to gate 1 before editing it.
4. **Re-take the baselines** from the post-F4 base's `push` CI run, which must be `success`. Record
   its run id with:
   - the totals of both `.trx` files, with the sha256 of their sorted test names;
   - the website Vitest total;
   - the website-browser stats;
   - the `e2e-junit.xml` `tests` count.

   Every "unchanged" claim compares with **that** run.
5. **Commits:**
   - c1: the red tests and stubs;
   - c2: website and Studio;
   - c3: the API settings, written only after steps 1 to 3;
   - c4: CI and docs.

### 5.1 Failing tests first (c1)

c1 holds the tests and **stubs** (F-8). These all exist and throw
`new Error("not implemented (ISO-5)")`:

- `public-forms-api.ts`;
- `public-forms-proxy.mjs`;
- the new `env.ts` exports;
- `DeploymentSettings.KnownProxies`, which nothing calls yet.

Every file therefore loads, and each test fails on its own assertion. The red run is quoted per
test.

**Website, Vitest:**

- **W-1** (`web-config.test.ts`) "proxies /api/v1/public/* to the public forms API, and nothing
  else". It renders with `publicFormsApi: "http://127.0.0.1:5098"` and one redirect, then asserts:
  1. exactly one outbound target, as defined in 3.3;
  2. it sits in the first `<rule>`, `Public forms API`;
  3. that rule has `stopProcessing="true"`,
     `<match url="^api/v1/public/([a-z]+)$" ignoreCase="false" />` and
     `url="http://127.0.0.1:5098/api/v1/public/{R:1}"`;
  4. every other `url` is site-relative;
  5. none of `type="Proxy"`, `<proxy`, `reverseProxy`, `applicationRequestRouting` or `hiring`
     appears;
  6. the pattern, tested on raw strings, matches `api/v1/public/contact` and
     `api/v1/public/apply`;
  7. the pattern matches none of these:
     - paths outside the prefix: `api/v1/auth/login`, `api/v1/settings`, `api/v1/build/content`,
       `health`;
     - near misses: `API/v1/public/contact`, `api/v1/publicx`, `api/v1/public/`,
       `api/v1/public/contact/`;
     - escapes: `api/v1/public/..%2F..%2Fauth%2Flogin`, `api/v1/public/../../auth/login`,
       `api/v1/public/%2e%2e/x`;
     - encoded characters: `api/v1/public/contact%3Fx`, `api/v1/public/contact%23x`,
       `api/v1/public/%252e%252e`, `api/v1/public/a%5Cb`, `api/v1/public/a\b`.

  Red: today the option is ignored, so there is no rule.
- **W-2** (`web-config.test.ts`) "the public forms path passes the API's answers through, refuses
  double escaping, and lets the API answer the CV limit".
  - The location block has `allowDoubleEscaping="false"`, `existingResponse="PassThrough"`, the
    three `<remove>` lines and `no-store`.
  - `5308416 < L ≤ 10616832`.
  - `CvFile.cs` still contains `MaxBytes = 5 * 1024 * 1024` and `BodyLimit = MaxBytes + 64 * 1024`.
  - The site-wide setting stays `Replace`.

  Red: there is no location block today.
- **P-6 note.** The test at lines 149-154 asserts that no rule targets `/api`. That is the
  behaviour the owner asked to change ("the website's web.config proxies /api/v1/public/* to the
  public API and nothing else", 22 November 2026).
  - W-1 keeps every pattern the old test refused, `type="Proxy"` included (F-5).
  - It replaces `url="[^"]*\/api` with a stricter rule: exactly one outbound target, and every
    other action site-relative.
  - The other tests change only by calling `render`.
- **W-3** (`public-forms-api.test.ts`, new).
  - `readPublicFormsApi` throws `WebConfigError` for: unset, blank, `ftp://x`, `http://x/api`,
    `http://u:p@x`, `http://x/?a=1`, `http://x/#a`, and the `PUBLIC_SITE_URL` origin.
  - It accepts `http://127.0.0.1:5098` and `https://forms.test.invalid`.
  - `renderWebConfig` throws for a bad value.

  Red: the stub throws a plain `Error`, not a `WebConfigError`.

**Website, Vitest** (`public-forms-proxy.test.ts`, new):

- **S-1:** the rule taken from the render has W-1's pattern and target.
- **S-2:** the proxy refuses a config with no outbound target, with two, with a `//host/x` target,
  with a `{HTTP_HOST}/x` target, or with `type="Proxy"`. Each error names the reason.
- **S-3:** the raw `/api/v1/public/contact?x=1` maps to
  `http://127.0.0.1:5098/api/v1/public/contact?x=1`. Every non-matching input of W-1, as a raw
  path, maps to nothing.
- **S-4:** `https://forms.test.invalid` is not loopback, so nothing is forwarded to it.
  `127.0.0.1`, `[::1]` and `localhost` are loopback.
- **S-5:** on a free 42xx port, with nothing on the target, a POST answers 502 `text/plain`, and
  `GET /` still serves.
- **S-6:** a self-target is refused at startup.
- **S-7:** against a loopback echo server:
  - `Host` is kept;
  - `X-Forwarded-For` has the connection address appended after the value sent;
  - `Connection`, `Keep-Alive`, `TE`, `Trailer`, `Upgrade` and `Proxy-Authorization` are dropped;
  - the hop-by-hop headers of the response are dropped too.

Red: the stub throws.

**Studio, Vitest** (`e2eForms.test.ts`, new):

- **H-1:** `publicFormsConnectionString` rewrites to `DigitalHubContent_E2e`. It refuses:
  - `Integrated Security=true`, `Integrated Security=SSPI`, `Trusted_Connection=yes`;
  - `Authentication=Active Directory Integrated`;
  - no user, `dh_content_app`, `sa`;
  - `Database=DigitalHubContent_Test`.
- **H-2:** the parent environment holds `Auth__SigningKey`, `AUTH__Other`, `Auth:SigningKey`,
  `ASPNETCORE_Auth__SigningKey`, `DOTNET_ConnectionStrings__ContentAdmin`,
  `ConnectionStrings__Content`, `ConnectionStrings__ContentAdmin`, `AllowedHosts=*`,
  `ForwardedHeaders__KnownProxies__0=10.0.0.1` and `PATH`.
  - The result keeps only `PATH` and the settings of 3.4.1.
  - `AllowedHosts` and `KnownProxies` are the harness values, not the parent's.
  - A hand-built environment with `DOTNET_Auth__X` makes the final check throw.
- **H-3:** the four default ports differ from each other. When the environment variables are set,
  the origins follow them.

Red: the stubs throw.

**API, xUnit** (`DeploymentSettingsTests.cs`, new, Release).

- D-1 to D-4 and D-6 are unit tests over in-memory configuration.
- D-5 and D-7 use the factory, with a dummy `ConnectionStrings:PublicForms`.
- No test reaches a database.

The tests:

- **D-1:** `Production` without `AllowedHosts` throws, and the message names `AllowedHosts`.
- **D-2:** `Production` refuses each of `*`, empty, `forms.test.invalid;*`, `*.test.invalid` and
  `forms.test.invalid;;`.
- **D-3:** `Production` with `KnownProxies` missing or empty throws, and names the key.
- **D-4:** `Production` refuses `KnownProxies:0=not-an-ip`. Today it is skipped silently.
- **D-5:** `Production` with `AllowedHosts=forms.test.invalid` and `KnownProxies:0=127.0.0.1`
  starts. `GET /x` with `Host: forms.test.invalid` gets 404 `not_found`; with
  `Host: other.test.invalid` it gets 400.
- **D-6:** `Staging` and `Prod` are strict. `Development` and `Testing` behave as today.
- **D-7:** `appsettings.json` has no `AllowedHosts` and no `ForwardedHeaders`.
  `appsettings.Development.json` holds only `"AllowedHosts": "*"`.

Red:

- D-1 to D-4 and D-6: the stub throws.
- D-5: the API still starts with `*`.
- D-7: the old keys are still there.

**End-to-end** (`website-forms.spec.ts`, new):

- **E-1 "ISO-5 contact".**
  - Open `${e2eWebsiteOrigin}/contact`, with no `page.route`, and submit a stamped name.
  - The POST to `${e2eWebsiteOrigin}/api/v1/public/contact` gets 201, and the success text
    shows.
  - As admin, `GET ${e2eApiOrigin}/api/v1/contact-requests?search=<stamp>` returns exactly that
    one item.
- **E-2 "ISO-5 apply".**
  - As admin, set `careersEmail` to `e2e-careers@digitalhub.test`, restored in `finally`.
  - On `${e2eWebsiteOrigin}/careers/apply`, submit a `%PDF-1.4` CV.
  - The answer is 201 on the website's origin, `body[data-code="accepted"]`, with "Your
    application has been sent."
- **E-3 "ISO-5 routing".**
  - `GET ${website}/api/v1/public/contact` gets 404 `not_found`. The admin API would answer 405,
    so this shows which API answered.
  - `POST ${website}/api/v1/public/unknown` gets 404 `not_found`.
  - Each of these gets 404 `text/html` from the website, with no problem JSON:
    - `POST /api/v1/auth/login`, `GET /api/v1/settings`, `GET /api/v1/build/content`,
      `GET /health`;
    - `POST /API/v1/public/contact`, `POST /api/v1/public/contact/`;
    - `POST /api/v1/public/..%2F..%2Fauth%2Flogin`, `POST /api/v1/public/contact%3Fx`.
  - Control: `GET ${e2eApiOrigin}/health` gets 200.
  - The `%2e%2e` case is covered by W-1 and S-3 only. Playwright's WHATWG URL parser removes dot
    segments, encoded ones too, before it sends.
- **E-4 "ISO-5 hosts".**
  - `GET http://localhost:${e2ePublicApiPort}/x` gets 400.
  - `GET http://127.0.0.1:${e2ePublicApiPort}/x` gets 404 `not_found`.
  - E-1 and E-2 show that proxied requests, which keep their `Host`, get through.

### 5.2 Checks after the fix (exact commands; Release for .NET)

Before any local run:

- `tasklist | findstr /i "testhost vstest"` is empty.
- No other session is on `DigitalHubContent_Test`.
- Ports are 42xx.

**Website** (in `website/`):

1. `npm ci`
2. `npm run typecheck`
3. `npx vitest run test/web-config.test.ts test/public-forms-api.test.ts test/public-forms-proxy.test.ts`:
   red on c1, green on c2, quoted per test.
4. `npx vitest run`: the 5.0 total plus the new tests, 0 failures.
5. `npm run design:check`
6. **Negative:** `CONTENT_SOURCE=snapshot PUBLIC_SITE_URL=https://digitalhub.com.eg npm run build`
   without `PUBLIC_FORMS_API_URL`. It must exit non-zero and name the setting.
7. `CONTENT_SOURCE=snapshot PUBLIC_SITE_URL=https://digitalhub.com.eg PUBLIC_FORMS_API_URL=http://127.0.0.1:4298 npm run build`
   exits 0.
8. Quote `grep -n 'Public forms API\|api/v1/public\|maxAllowedContentLength\|allowDoubleEscaping' out/web.config`.
9. `WEBSITE_TEST_PORT=4277 npx playwright test` on the default and consent builds, with JSON
   reports. Then run
   `BROWSER_TESTS_BLOCKING_FROM=2026-11-18 node tools/browser-suite/check-report.mjs tools/browser-suite/expected.json default=<...> consent=<...>`.
   The stats must equal the 5.0 run. Without Chromium, this is NOT RUN, covered by the CI
   `website-browser` job.
10. `npm audit --audit-level=high`

**Studio** (in `studio/`):

11. `npm ci`, then `npx tsc -b`
12. `npx vitest run test/e2eForms.test.ts`, red then green; then `npm test`
13. `npm audit --audit-level=high`

**API** (in `api/`, after c3):

14. `dotnet build DigitalHub.slnx -c Release`: 0 errors, and the warning count equal to the 5.0
    run.
15. `dotnet test tests/DigitalHub.PublicApi.Tests/DigitalHub.PublicApi.Tests.csproj -c Release --no-build --filter "FullyQualifiedName~DeploymentSettingsTests"`:
    red on c1, green on c3. If Windows Application Control blocks the binaries, this is NOT RUN,
    covered by the CI `api` job.
16. The full suites need `DigitalHubContent_Test`, and database writes by agents are refused.
    NOT RUN locally, covered by the CI `api` job.

**Not run locally:**

- **End-to-end.** It fails at "Release migrations" locally, and it writes `_E2e`. The CI `studio`
  job covers it.
  - An optional local run is done by the owner or orchestrator, on the owner's words.
  - It needs: no other session on `_E2e`, the `dh_public_forms` server login (owner only, since it
    holds a secret), the user-secret, and the website built for `DH_E2E_PUBLIC_API_PORT`.
  - Then run `npx playwright test` in `studio/`.
- **actionlint, gitleaks, Semgrep:** covered by the CI jobs.

### 5.3 How E-1 to E-4 are evidenced (F-3)

- **The route: a conditional gate 2, with merge conditions on the PR-head CI.** This is what ISO-2
  and ISO-3 did (ISO-2 `delivery-approval.md`, M1 to M8).
  - The pipeline stops after gate 2. The owner confirms the push, and squash-merges only when the
    conditions are quoted with run ids.
  - **No new owner question is needed.**
- **P-4 rests on the local red tests.** W, S, H and D (D in CI if Application Control blocks it)
  are each red on c1 for their stated reason. Between them they cover every unit that E-1 to E-4
  combine.
- **Why E-1 to E-4 have no separate red run.**
  - On c1 the harness cannot start: there is no rule, and the public API is not started. The E
    tests would fail for the wrong reason (F-8).
  - A red CI run of c1 would also need a push before gate 2, which `docs/changes/README.md` does
    not allow without the owner. It adds nothing, so it is not asked for.
- **Green evidence: merge conditions**, quoted on the PR with run ids:

  | Id | Job | Condition |
  |---|---|---|
  | M-a | `studio` | `tests` is the 5.0 count plus 4, with `failures="0" skipped="0" errors="0"`, and the four `ISO-5` names passed |
  | M-b | `api` | Public total is 5.0 plus the D tests, `failed="0"`. Admin total and name hash equal 5.0 |
  | M-c | `website` | Vitest has `failures="0"`, and the build passes |
  | M-d | `website-browser` | The check passes with the 5.0 stats |
  | M-e | Security and Workflow lint | Green: gitleaks, Semgrep `0 new`, both audits |
  | M-f | `section-compare` | Only the known `/careers/apply.html` difference (O-11) |
  | M-g | After the merge | CI, Security and Workflow lint green on `rebuild/dotnet-platform`, with run ids |

- **Who records what.**
  - The tester lists M-a to M-g as "Pending CI".
  - Gate 2 makes them its merge conditions.
  - `/change` quotes the run ids on the PR.
  - The contact, apply and routing rows of the coverage table stay **"Pending CI"** until then.

### 5.4 The G2 checklist, applied

| Checklist item | How ISO-5 meets it |
|---|---|
| Follow ADR 0001 | Point 6: one rule, and no route to the admin API (W-1, E-3). Point 1: the public API is reached only through the website and answers only its configured host (D-5, E-4) |
| ISO-1 changes no behaviour | Not this item. Existing suites equal the 5.0 baselines (M-b, M-d) |
| The public API serves only two routes; any other path is 404 | `PublicRouteTests` (M-b); E-3 checks it again through the proxy |
| `dh_public_forms` cannot read users, roles, sessions or audit, or change content | `PublicFormsPermissionTests` (M-b). In e2e the API runs only as `dh_public_forms` (H-1) |
| ISO-4 merges only after ISO-5 | ISO-5 is that precondition; section 8 keeps the order |

## 6. Security impact

- **Routes.**
  - The website's domain gains one forward: `/api/v1/public/<lower-case word>` to the public API.
    There is no route to the admin API.
  - The narrow capture stops encoded `/`, `\`, `?`, `#`, `%` or dot segments from changing the
    upstream path (W-1, S-3, E-3).
  - Whether IIS normalises paths and applies `allowDoubleEscaping` as configured is a **residual
    for ISO-6**. It is not claimed here.
- **Host and proxy trust.**
  - Outside `Development` and `Testing`, the public API refuses to start without an exact
    `AllowedHosts` and at least one valid `KnownProxies` entry (D-1 to D-6). That closes `*`, and
    bad entries are no longer skipped silently.
  - What remains is a wrong value given at deploy, which the deploy notes cover.
- **Policies.** No change.
- **Data.** Form data goes from the website, through ARR, to the public API, and through
  `dh_public_forms` to its four tables. Answers are `no-store`. Cookies reach an API that ignores
  them (F-9, a Phase D check).
- **Logins.**
  - In CI's throwaway `studio` container: `dh_public_forms`, with a workflow-only password, and
    its user and membership in `_E2e`.
  - Locally, only when the owner or orchestrator runs the harness.
  - No production login.
- **Secrets:** none new. **Dependencies:** none; Node `http` only, and no lockfile changes.
- **Test tooling.** The proxy forwards to loopback only, refuses to target itself, and survives an
  upstream failure (S-4 to S-6).
- **F4.** It merges before ISO-5 is built (DEP-1), so logged values are escaped before Phase D
  exposes the public API.

## 7. Migrations

None.

- No migration file changes, and the model snapshot is unchanged.
- The `dh_public_forms` user and its membership in `_E2e` are environment steps after the existing
  `AddPublicFormsRole` migration (`docs/security-deployment.md:40-48`).

## 8. Rollback

- **ISO-4 not merged:** revert the ISO-5 pull request. No schema changes, and nothing is deployed.
- **ISO-4 merged (F-11):** revert ISO-4 first, or in the same step. Otherwise the admin routes stay
  removed while the form tests that justified removing them are gone.
- `_E2e` is recreated by the next harness run.
- After Phase D, use ADR 0001's rollback: redeploy the `web.config` and both APIs together.

## 9. Owner decisions

- **O-1, answered.** The owner was asked: "Should ISO-5 set the public API's allowed hosts and
  trusted proxies now, or leave them for Phase D?" The answer: "Set them in ISO-5" (22 November
  2026, Claude Code session).
  - It is met in 3.5: both settings are required, with no default and no `*`, and the values come
    at deploy.
  - Nothing is invented.
  - This overrides F-12.
- **O-2, answered.** The owner was asked: "Should I run the F4 log-forging fix now as its own
  change, or will you accept F4 for now so ISO-5 doesn't wait?" The answer: "Run F4 fix now" (22
  November 2026, Claude Code session). DEP-1 is met when `change/log-forging-f4` merges.
- **No new owner decision is needed.** F-3 uses the existing conditional gate 2.
- **Proposed follow-up, not a decision:** F-ISO5-1, a friendly answer for a CV over 10 MiB. It
  needs a browser-side check or a new page, and both change the locked design.

## 10. Risks

| Risk | Effect | How the plan catches it |
|---|---|---|
| F4 merges with different files, or the base moves again | Overlap, or stale baselines | 5.0 steps 2 to 4: rebase, re-check against F4's merged commit, re-take the baselines, report to gate 1 |
| IIS or ARR behaves differently from the Node model (`Host`, `PassThrough`, duplicate headers, `useOriginalURLEncoding`, `X-Forwarded-For` with a port) | Forms fail, or headers are wrong, at Phase D | The narrow capture makes encoding irrelevant. W-1 and W-2 fix the XML. Phase D checks in the deploy notes, and ISO-6's exposure test. Recorded as a residual |
| A body over 10 MiB gets the website's 404 (404.13) | Unclear message for very large CVs | F-2 residual; follow-up F-ISO5-1; W-2 |
| An early 413 while ARR is still uploading may reset the connection | Network error instead of the page | Phase D check |
| IIS- or ARR-generated errors lack the three headers; cookies are forwarded | Weaker headers on 502 and 404.13 | F-9, Phase D checks |
| A strict setting stops a deploy that forgot it | The API does not start | Intended (P-5). Must-set in the deploy notes; D-1 to D-3 name the key |
| `Testing` or `Development` used in production | Lenient settings | Only those two names are lenient; an unset environment is `Production`; D-6 shows `Prod` is strict |
| No `AllowedHosts` in `Testing` changes the existing public suite | The existing suite fails | The factory sets `*`. M-b compares totals and names |
| `PUBLIC_FORMS_API_URL` missing from a build | The build stops | Fail-closed by design; every CI build sets it; check 6 |
| The e2e API inherits `Auth` or an elevated connection string | It refuses to start, or holds a wide login | Allow-list, final deny check, H-2 |
| The website build port and the harness port differ | The E tests hit nothing | `start-website.ts` refuses to start |
| E-2's settings or E-1's enquiry disturb other specs | Order-dependent failures | Restored in `finally`; `paging.spec.ts` makes its own rows; `workers: 1` |
| Semgrep flags the proxy's outbound request | Security red | Loopback-only target, read from a file. Findings are reported, never quietly suppressed |
| W-1 is read as weakening a test | P-6 dispute | The P-6 note in 5.1 |

## 11. Coverage table

| Item | Source | Status | Evidence |
|---|---|---|---|
| The generated `web.config` has exactly one proxy rule, `/api/v1/public/<word>` to the public API | Refinement plan line 216; ADR 0001 point 6; owner's request | Planned | |
| Nothing else is proxied; no route to the admin API; no encoded path escapes the prefix | ADR 0001 point 6; review F-1 | Planned | |
| The contact browser test passes against the public API | Refinement plan line 216 | Planned (Pending CI, M-a) | |
| The apply browser test passes against the public API | Refinement plan line 216 | Planned (Pending CI, M-a) | |
| The website e2e form tests run through the generated rule | Owner's request; refinement plan line 270 | Planned (Pending CI, M-a) | |
| `AllowedHosts` and `KnownProxies` required outside Development and Testing, with no default and no `*`; values at deploy | O-1, "Set them in ISO-5"; ISO-2 hand-off items 1 and 2 | Planned | |
| The `dh_public_forms` user and membership in `_E2e`, and the login on the e2e server | ISO-3 hand-off | Planned | |
| The e2e public API runs as `dh_public_forms`, in Production, with no `Auth` or other connection string | ISO-3 hand-off; ADR 0001 point 1; review F-6 | Planned | |
| The API's own 413 page is shown up to 10 MiB; double escaping is refused | `docs/security-deployment.md:200-203`; review F-1, F-2 | Planned | |
| The proxy model's failure modes are handled | Review F-7 | Planned | |
| G2 checklist; ISO-4 not merged before ISO-5 | `docs/changes/README.md` | Planned | |
| Existing suites equal the post-F4 baselines | 5.0; review F-4 | Planned | |
| DEP-1: F4 merged before gate 1; rebased; overlap re-checked | ISO-2 `delivery-approval.md` lines 99-121; O-2, "Run F4 fix now" | Planned (dependency) | |

## 12. Revision log

| Round | Point raised | Answer |
|---|---|---|
| 1 | None: first version | — |
| 2 | Owner, O-2 | Recorded exactly in sections 9 and 1. DEP-1 is now "met when `change/log-forging-f4` has merged" |
| 2 | Owner, O-1 | Recorded exactly in section 9. In scope as required settings, with no default and no `*` (3.5, D-1 to D-7, E-4). No values invented, so the plan is not blocked. This overrides F-12 |
| 2 | F-1 (Major) | The capture is narrowed to `([a-z]+)`; the model matches the raw path; encoded inputs are in W-1, S-3 and E-3; `allowDoubleEscaping="false"` is written and asserted; the IIS claim is restated as a residual for ISO-6; `useOriginalURLEncoding` is in the deploy notes |
| 2 | F-2 (Major) | The IIS limit is 10,616,832 bytes; W-2 asserts `BodyLimit < L ≤ 2 × BodyLimit`; the residual above 10 MiB and the early-413 reset are in the risks and the deploy notes; F-ISO5-1 is proposed |
| 2 | F-3 (Major) | 5.3: a conditional gate 2 with merge conditions M-a to M-g, as ISO-2 and ISO-3 did. No owner question is needed. P-4 rests on W, S, H and D, and the reason the E tests have no red run is stated. Those rows stay "Pending CI" |
| 2 | F-4 (Major) | 5.0: wait for F4, rebase, re-check the overlap against F4's merged commit, and re-take every baseline by run id. Hard-coded totals are gone. The overlap (`PublicApi/Program.cs`) is named in 2.6 and 4.1, and c3 comes after the merge |
| 2 | F-5 | `type="Proxy"` is kept. "Site-relative" is defined once (3.3) and shared by W-1 and S-2, including the `//host` and `{HTTP_HOST}` cases |
| 2 | F-6 | The environment is an allow-list, with a final deny check. H-2 adds the `:`, `ASPNETCORE_` and `DOTNET_` forms; H-1 adds `SSPI`, `yes` and `Authentication` |
| 2 | F-7 | 3.3 states upstream failure, self-target, hop-by-hop headers and the `X-Forwarded-For` append. Tested in S-5 to S-7 |
| 2 | F-8 | W-3 is in its own file; c1 has throwing stubs; red results are quoted per test |
| 2 | F-9 | 3.1, the risks and the deploy notes, as Phase D checks |
| 2 | F-10 | The `start-api.ts` line numbers are corrected; the order rule is attributed and line 215 is quoted |
| 2 | F-11 | Section 8: ISO-4 is reverted first, or together with ISO-5 |
| 2 | F-12 | Overridden by O-1. The deploy notes still mark the settings must-set and name ISO-6 for their values |

Status: Revised for plan review (round 2). Not committed. O-1 ("Set them in ISO-5") and O-2 ("Run
F4 fix now") are answered. The gate 1 precondition DEP-1 is **not met**: `change/log-forging-f4`
is in revision after its plan review and has not merged. ISO-5 waits for it. It then rebases and
re-takes its baselines (5.0) before any code is written.
