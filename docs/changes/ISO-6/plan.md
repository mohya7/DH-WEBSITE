# ISO-6 plan, part 1: the exposure test, a local two-host run, and the allow-list kept OFF until O-13

- Change id: ISO-6. Branch `change/ISO-6`, worktree `D:\work\DigitalHub\dh-platform-claude-iso-6`.
  The branch was cut from `change/ISO-4` at `fa0ecfb` ("ISO-4: Plan"). That commit holds only the
  approved ISO-4 records. Its code is `f3af2dc` (ISO-5, #91).
- Author: architect. Round 1, 3 December 2026. **Round 2**, 3 December 2026, answering
  `plan-review.md` Round 1 (Verdict CHANGES NEEDED, F-1 to F-12) and the orchestrator's new input
  from ISO-4 (section 2.6). Every point is answered in section 12.
- What was read. Every file named in the brief exists.
  - **In full:**
    - `docs/changes/README.md`;
    - `docs/adr/0001-split-public-forms-api.md`;
    - `docs/security-deployment.md` (284 lines);
    - `docs/changes/ISO-4/plan.md`, `plan-review.md` and `plan-approval.md`;
    - `AGENTS.md` (84 lines);
    - `docs/PROJECT_PROFILE.md` (22 lines);
    - `docs/quality/refinement-plan-2026-10-28.md`, lines 14-32 and 101-118.
  - **In part:**
    - `ENGINEERING_STANDARDS.md`: the rows for P-1, P-4, B-4, B-6, B-8, G-14 and A-14, and
      section 9 (O-1 to O-17), section 10 and the Phase D row;
    - the rest of `docs/quality/refinement-plan-2026-10-28.md`: lines 5, 47, 55, 93, 185,
      194-217, 267-268 and 286;
    - ISO-5 `delivery-approval.md`, lines 30-60 and 140-220;
    - ISO-5 `implementation.md`: the lines `grep -n "Application Control\|NOT RUN\|playwright test"`
      finds (252, 287, 312, 320-334, 350), and lines 440-470;
    - every line that names ISO-6 in the ISO-1, ISO-2, ISO-3 and ISO-5 records
      (`grep -n "ISO-6\|exposure\|O-13\|GAP-37"`).
  - **Code**, read for this plan:
    - `studio/e2e/env.ts`, `start-api.ts`, `start-public-api.ts`, `start-website.ts`,
      `website-forms.spec.ts`;
    - `studio/playwright.config.ts`, `vite.config.ts`, `vitest.config.ts`, `tsconfig.node.json`,
      `public/web.config`;
    - `website/tools/serve-built.mjs`, `public-forms-proxy.mjs`; `website/src/seo/site-url.ts`;
    - the public API's `Program.cs`, `PublicRouteGate.cs` and both controllers;
    - `DigitalHub.Forms/PublicContactStore.cs` and `ApplicationIntake.cs`;
    - the admin API's `Program.cs` (lines 50-60 and 220-300), `BuildContentController.cs` and
      `appsettings.json`;
    - `website/tsconfig.json` and `website/test/public-forms-proxy.test.ts` (lines 1-14), for
      precedent;
    - `.gitignore`; `.github/workflows/ci.yml`, the header and the `studio` job.
- Round 1: no `plan-review.md`, `plan-approval.md` or `implementation.md` existed for ISO-6.
- **Round 2, also read:**
  - `docs/changes/ISO-6/plan-review.md` (Round 1, in full);
  - ISO-4's `implementation.md` at `2028bb2` (the record of the stop at c3), and ISO-4's
    `plan.md` round 2 as it stands **uncommitted** in `dh-platform-claude-iso-4` (sections 2.8,
    3.1 "Unmatched paths", 5.0, 6 and 12; it ends "Status: Ready for plan review, round 2").
    Re-read at the end of this round: ISO-4's `plan-review.md` "Round 2" and `plan-approval.md`
    "Round 2 (after back-to-architect at c3)" both end `Verdict: APPROVED`, accepting **404 or
    405** for the signed-in POST, and gate 1 proposes follow-up **F-ISO4-2** (whether the
    content-shaped 405 should become 404, or A-7 should list 405), not decided. All three files
    are still uncommitted in that worktree, so section 2.6 cites them as working copies and
    section 10 covers a later change in the ruling;
  - `website/tools/serve-built.mjs` in full and `public-forms-proxy.mjs` lines 40-175 again, for
    the strict 404 rule (2.6);
  - ISO-4's `implementation.md` section 3 (the stop, the diagnosis and the control probe);
  - `git diff --name-only fa0ecfb change/ISO-4` (2.4);
  - `website/src/iis/web-config.ts` lines 15-40 and 205-250, and `studio/vite.config.ts` in full;
  - `studio/e2e/start-api.ts` lines 1-40 (the reset SQL);
  - the installed ASP.NET Core 10.0.12 `Microsoft.AspNetCore.HostFiltering.dll`, for the exact
    refusal text (2.6).
- `plan-approval.md` and `implementation.md` do not exist for ISO-6.

## 1. Item

- **Track:** G2, isolation (ADR 0001). Its last item, ISO-6, is in Phase D, Wave 4 (refinement plan
  line 30: "ISO-6 (allow-list O-13, exposure test GAP-37) ... Need the servers").
- **Item text and Done when** (refinement plan line 217), quoted:
  - "ISO-6, Phase D: Studio subdomain behind the office and VPN allow-list, with the build machine
    on it; the exposure test";
  - Closes: "GAP-37"; By: "Agent; owner decides O-13";
  - Done when: "From outside the list, the Studio host does not answer; through the website's
    domain only the two forms answer".
- **GAP-37** (line 113), Done when: "The exposure test proves every non-public route returns 404
  through the website's domain, and the Studio subdomain still answers".
- **The owner's words**, exactly as the orchestrator relayed them in the ISO-6 brief:
  1. "i want to run iso 4 and 6". Given 3 December 2026, replying to "Should I start ISO-4 through
     /change now, or hold it?".
  2. On O-13 the owner did **not** decide. The answer was: "can we host the two application now on
     local on my machine simulating two seaprated servers then i will prepare the server". Given
     3 December 2026, in the same Claude Code session, replying to the O-13 question.
  3. On what to do with ISO-6 now, the owner chose "Build the parts now (Recommended)". That
     option's text was: "Run it through /change now for what works without servers: the
     exposure-test script that takes the two host names, the allow-list config and the deploy
     runbook steps. Mark the live run as open for Phase D." Given 3 December 2026, in the same
     Claude Code session, replying to "What should I do with ISO-6 now?".
- **This change is ISO-6 part 1**, because the item cannot be finished in one pull request without
  servers. Part 1 closes no item. It builds what works without servers, under the owner's answer
  3:
  - the exposure test;
  - a local two-host simulation, and the exposure test run against it;
  - the allow-list as templates that stay OFF;
  - the runbook steps.
- **Left open, listed and not planned here:**
  - **ISO-6b (part 2), Phase D**, with its own folder `docs/changes/ISO-6b/` so its records do
    not overwrite these (`docs/changes/README.md`, one folder per change). Round 2 names it
    (F-12); "part 2" below means ISO-6b. This is the live run against the real servers: from inside the
    list, from the build machine and from outside the list. It also applies the allow-list, or
    records the O-13 "no" text. It closes GAP-37 and ISO-6. It waits on the servers, on O-13 and
    on O-10 (staging).
  - **O-13** stays open. It is not asked again here, and nothing in part 1 assumes its answer.
- **Hand-offs carried in:**

  | From | What | Where it is answered |
  |---|---|---|
  | ISO-4 `plan-approval.md` C-7, m-4 | "requests with no `Host` header pass host filtering (`AllowEmptyHosts` is on by default). ISO-6's exposure test checks it" | 3.1 probes W-E and S-E; 3.5 runbook |
  | ISO-4 C-10 | Rebase `--onto` ISO-4's squash commit; ISO-6 is reverted first | 5.0, 8 |
  | ISO-4 C-11 | No edit to `docs/security-deployment.md`, or any other ISO-4 4.1 file, until ISO-4's c4 exists and ISO-6 has been rebased onto it | 5.0 (c6 last); 4.1 |
  | ISO-4 C-12 | ISO-4 merges first, on another day; ISO-4's M-e must hold before ISO-6 merges | 5.3 M-e |
  | ISO-4 plan 6, approval "Risk" | Residual: a wrong `AllowedHosts` value set at deploy. "ISO-6's exposure test checks it" | Probes S-2 and S-4 fail on a wrong value; 3.5 |
  | ISO-4 plan 9 | F-ISO4-1, the admin API's `KnownProxies` for the Phase D layout, "goes to the owner with ISO-6 and the Phase D checklist" | 3.5 runbook row; it stays a proposed follow-up |
  | ISO-5 plan line 463 | "binding the public API site to loopback or a private address, which ISO-6 checks" | The `--closed` probe C (3.1) |
  | ISO-5 `delivery-approval.md`, "Phase D checks (ISO-6)" | Seven checks: ARR and URL Rewrite; `preserveHostHeader`; double escaping and `useOriginalURLEncoding`; an early 413; headers on 502.3 and 404.13; stripping `Cookie`; the deployed values | 3.5, as runbook rows for ISO-6b |
  | ISO-5 R2-F1 | Malformed `AllowedHosts` entries start the API, then answer 400 to everything. "The ISO-6 deploy checklist's first request would show it" | Probes F-1 and S-2 fail on it; 3.5 |
  | ISO-5 O-a | `readPublicFormsApi` refuses only the exact `PUBLIC_SITE_URL` origin. "The ISO-6 checklist sets the real value" | 3.5 runbook value row |

## 2. Current state

### 2.1 Nothing checks the deployed routing

- `git grep -n -i "exposure" -- ':!docs'` finds nothing. No script, test or workflow sends requests
  to a website host and a Studio host.
- The nearest checks are these:
  - ISO-5's `studio/e2e/website-forms.spec.ts` "ISO-5 routing" (lines 99-129). It sends 8 paths
    to the built website through the Node model of the proxy rule, all on `127.0.0.1`, and
    expects the website's HTML 404.
  - ISO-4's planned H-1. It is an in-process test of host filtering, and nothing is deployed.
- Neither takes a host name, and neither can run against a server.

### 2.2 What the two entry points are

- **Website.** `website/tools/serve-built.mjs` serves `website/out` on `127.0.0.1:<WEBSITE_TEST_PORT>`
  (line 28). Through `public-forms-proxy.mjs` it forwards `^api/v1/public/([a-z]+)$` to the target
  in `out/web.config`.
  - The proxy keeps `Host`, "as ARR does with preserveHostHeader" (line 46-47).
  - It refuses a non-loopback target (line 153).
  - Every other path gets the website's `404.html` (line 26-27).
- **Public API.**
  - `PublicRouteGate.cs:18-27` lets through only `POST` on the two paths. Everything else gets 404
    problem JSON with `code` `not_found`.
  - The contact form, on an empty body: `PublicContactStore.cs:60-66` returns 400
    `validation_failed` before any database call. The rate limiter has already counted the request
    (`Program.cs`, `UseRateLimiter` after the gate; 10 an hour by default).
  - The apply form, on a non-form content type: `ApplicationIntake.cs:20-21` returns the HTML
    apply page with status 400. Its `body` carries `data-code="invalid_form"`
    (`ApplyPage.cs:10`). There is no database call and no throttle.
- **Admin API.**
  - Anonymous requests get 401 problem JSON with `code` `unauthorized`, from `OnChallenge`
    (`Program.cs:226-231`). There is no `WWW-Authenticate` header, because `HandleResponse()` is
    called.
  - `GET /api/v1/build/content` without a token gets 401 problem JSON
    (`BuildContentController.cs:26-34`). It counts against the `build-content` limit.
  - `/health` is mapped at `Program.cs:299`.
- **Studio.**
  - In production it is a static build on IIS, with the API on the same origin.
    `docs/security-deployment.md:142-143`; `studio/public/web.config` leaves only `/api(/|$)` and
    `/media/<file>` to the API.
  - So `/health` on the Studio host is not a reliable sign that the API is alive: locally Vite's
    proxy sends only `/api` and `/media` (`vite.config.ts:41-53`).
  - Vite's proxy has no `changeOrigin`, so the admin API receives the Studio's `Host`.

### 2.3 Host names on this machine

The machine does not resolve `*.localhost`. Commands run on 3 December 2026, all read-only:

```
$ node -e "...dns.lookup(h,{all:true},...)"   (exit 1)
studio.localhost ENOTFOUND
digitalhub.localhost ENOTFOUND
localhost [{"address":"::1","family":6},{"address":"127.0.0.1","family":4}]

$ powershell [System.Net.Dns]::GetHostAddresses('studio.localhost')
Exception calling "GetHostAddresses" ... "No such host is known"

$ curl -sv --max-time 3 http://studio.localhost:4299/
* Host studio.localhost:4299 was resolved.
* IPv6: ::1
* IPv4: 127.0.0.1
```

- Node and .NET do not resolve `*.localhost` here. curl 8.21.0 does, by its own rule.
  Chromium-based browsers do too, by their own rule, but that is **not verified on this machine**.
- So the exposure test must take the **address to connect to** separately from the **host name it
  sends**. That is what `website-forms.spec.ts:28-40` (`getWithHost`) already does.
- No hosts-file change is needed for the agent's runs. For the owner's browser, see O-step 2 in
  section 9.

### 2.4 Ports, databases and the state of ISO-4

- `netstat -ano | grep -E ":42[0-9]{2} .*LISTENING"` printed nothing on 3 December 2026.
- ISO-4's developer uses 4291-4294 (ISO-4 plan 5.2, check 8). ISO-5 used 4277, 4284 and
  4291-4298. This plan uses **4261-4266** for the simulation and nothing else. Round 2 (F-10):
  the unit-test stand-ins listen on port 0 and pass the port they get to the script through
  `--*-connect`; no fixed port is used in a test (5.1).
- **ISO-4's state** (round 2, run read-only on 3 December 2026):

  ```
  $ git -C D:/work/DigitalHub/dh-platform-claude-iso-4 log --oneline -5
  2028bb2 ISO-4: Record the implementation and the stop at c3
  4a77f13 ISO-4: Remove the public form routes from the admin API
  b64b68f ISO-4: Require an exact AllowedHosts on the admin API outside Development
  d271e53 ISO-4: Move the AllowedHosts check into a file both APIs share
  cb70193 ISO-4: Add failing tests for the admin host check and the form route removal
  $ git -C D:/work/DigitalHub/dh-platform-claude-iso-4 status --short
   M docs/changes/ISO-4/plan.md
  ```

  - `git diff --name-only fa0ecfb change/ISO-4` lists 29 files: under `api/src/DigitalHub.Api`,
    `api/src/DigitalHub.PublicApi/Infrastructure`, `api/tests/DigitalHub.Api.Tests` (existing
    files and ISO-4's new test files; not `ExposureRouteListTests.cs`),
    `api/tests/DigitalHub.PublicApi.Tests/InfrastructureParityTests.cs`, `docs/changes/ISO-4/`
    and `website/test/no-hiring-system.test.ts`. None is a file in this plan's 4.1, and
    `docs/security-deployment.md` is not yet among them (it comes at ISO-4's c4).
  - ISO-4 has c1, c2a, c2b and c3, and stopped at c3 back to its architect. Its round 2 plan
    (uncommitted) adds a test-only **c3b** and keeps **c4** as "Studio e2e (E-1 as amended) and
    docs (C-7)" (ISO-4 plan 5.0). So ISO-4's order is now c1, c2a, c2b, c3, c3b, c4, and
    "ISO-4's c4" below still means its last commit, the one that edits
    `docs/security-deployment.md`.
  - Every expectation below that depends on ISO-4 is written for the tree after ISO-4's c4. That
    covers the admin API refusing a foreign `Host`, and the form routes being gone.
  - Before that, those checks are NOT RUN. See 5.0.
- **Databases.**
  - `docs/security-deployment.md:84-85` says the `dh_public_forms` login exists locally, with its
    user in `DigitalHubContent_Test`. This is **per the doc, not verified**: no agent has run the
    public-API half of the e2e harness on this machine (ISO-5 left it NOT RUN). R-1 checks it.
  - `studio/e2e/start-api.ts:26-95` makes `DigitalHubContent_E2e` ready from nothing:
    1. it drops and creates the catalog;
    2. it applies the migrations with the elevated Windows login;
    3. it grants `dh_content_app`, the `audit_log` DENY, and `dh_public_forms` in
       `dh_public_forms_role`.
  - `DigitalHubContent_Studio` (manual review) has no `dh_public_forms` user that anyone has
    recorded. It would need an elevated grant and possibly migrations, which are owner steps (see
    3.3).
- **Application Control.** ISO-5 `implementation.md:252` and `:350` record that it allowed the
  Release binaries locally. `docs/PROJECT_PROFILE.md` ("Local constraints") says it can block
  fresh .NET binaries. If it blocks the simulation, the local runs are NOT RUN (risk table).

### 2.5 Things the plan relies on, checked

- `website/src/seo/site-url.ts:31-36` accepts `http` only for `localhost` and `127.0.0.1`. So the
  website build cannot use `http://digitalhub.localhost:4261` as `PUBLIC_SITE_URL`. The simulation
  builds it the way the e2e harness does, with `PUBLIC_SITE_URL=https://digitalhub.com.eg`
  (`start-website.ts:18`). Canonical links in the pages then point at that domain. This is a
  cosmetic fidelity gap, listed in 3.3.
- `studio/src/content/siteUrl.ts` accepts any absolute `http(s)` URL, so
  `VITE_PUBLIC_SITE_URL=http://digitalhub.localhost:4261` is allowed.
- `studio/package.json`: `vite` `8.3.5`. Vite's default `allowedHosts` is documented to admit
  `localhost`, `*.localhost` and IP addresses. **Not verified in this worktree**:
  `studio/node_modules` is not installed here. The plan reviewer read it from ISO-4's installed
  copy (`plan-review.md` F-4): the rule is in `node_modules/vite/dist/node/chunks/node.js`, line
  16943, `hostname.endsWith(".localhost")) return true;`. Step 5.2 check 1 verifies it here with
  a command that searches `chunks/`.
- `studio/vite.config.ts:19` calls
  `parseSiteUrl(loadEnv(mode, studioRoot, "VITE_")[siteUrlVariable])` on **every** config load,
  so `vite preview` needs `VITE_PUBLIC_SITE_URL` as well as `vite build` (F-5). The `/api` and
  `/media` proxy (lines 41-53) targets `DH_API_URL`, default `http://127.0.0.1:5088` (line 13).
- `studio/tsconfig.node.json` is `composite: true`. Its `include` names every outside file the
  tests import (`e2e/env.ts`, `../website/src/design/folder.ts`, `lock.ts`), because a composite
  project refuses imported files it does not list (TS6307). So the new `deploy/` sources the tests
  import must be added there (4.1).
- CI runs Node `22.23.4` (`ci.yml`, `NODE_VERSION`), and this machine runs `v24.19.0`. The
  exposure test is therefore plain `.mjs` with Node built-ins only, so it runs on both and on any
  Phase D machine with Node 22 or later.
- **Observation for ISO-4, outside this change.** `.gitignore:37` is `appsettings.*.json`.
  `git check-ignore -v api/src/DigitalHub.Api/appsettings.Development.json` prints
  `.gitignore:37:appsettings.*.json`. ISO-4's new admin `appsettings.Development.json` is therefore
  ignored unless it is force-added, as ISO-5 did for the public API's copy, and ISO-4's S-4 reads
  that file. This is passed to the orchestrator for ISO-4. ISO-6 does not touch it.

### 2.6 Round 2: facts the revised judging rules rest on

**The admin API's host-filtering refusal** (F-1). Read from the installed framework on 3 December
2026:

```
$ grep -a -o "Bad Request[^<]\{0,40\}\|HTTP Error 400[^<]\{0,60\}" \
    "C:/Program Files/dotnet/shared/Microsoft.AspNetCore.App/10.0.12/Microsoft.AspNetCore.HostFiltering.dll"
Bad Request
Bad Request - Invalid Hostname
HTTP Error 400. The request hostname is invalid.
```

- So a request that the website forwards to the admin API with a `Host` the admin API does not
  accept comes back as 400 `text/html` containing `Bad Request - Invalid Hostname`. It has no
  JSON and no `"code"`, so round 1's rule ("400 or 404, not JSON, no `code`") passed it. That is
  F-1's leak.
- HTTP.sys refuses a host no IIS site is bound to with a 400 page that is commonly documented
  with the same words. **Not verified here** (no IIS on this machine). The rules in 3.1 therefore
  never rely on the text alone to tell the two apart: where the `Host` sent is the website's own
  (W-R, W-X), no 400 is accepted at all, and the text only sharpens the failure message.

**What the built website answers locally** (for the strict 404 rule; checked by
reading `website/tools/public-forms-proxy.mjs` lines 72-79 and `serve-built.mjs` lines 12-27):

| W-X raw path | Proxy rule `^api/v1/public/([a-z]+)$`, case-sensitive | `serve-built.mjs` | Answer |
|---|---|---|---|
| `/health`, `/api/v1/auth/me`, `/api/v1/auth/login`, `/api/v1/build/content`, `/media/exposure-test-missing.webp` | No match | No file | 404 `404.html` |
| `//api/v1/settings` | No match (`/api/v1/settings` after the first `/`) | `new URL("//api/v1/settings", "http://localhost")` parses `api` as the host and `/v1/settings` as the path; no file | 404 `404.html`. Locally this probes a different path than on IIS; recorded as a fidelity gap |
| `/API/v1/public/contact` | No match (`ignoreCase="false"`) | No file | 404 |
| `/api/v1/public/contact/` | No match (the `$` after `[a-z]+`) | No file | 404 |
| `/api/v1/public/..%2F..%2Fauth%2Flogin` | No match (`%` is not `[a-z]`) | Decoded to `/api/v1/public/../../auth/login`, resolved to `out/api/auth/login`, inside `out`; no file | 404 (not the 403 branch at line 20, not the 400 branch at line 15) |
| `/api/v1/public/contact%3Fx` | No match | Decoded to `/api/v1/public/contact?x`; no file | 404 |

W-R's filled templates contain no `%` and no `..` (`fillTemplate` writes only the zero GUID, `1`
and `x`), so they cannot reach the 400 or 403 branches either. So **every W probe gets 404 on the
simulation**, and a strict 404 rule costs nothing locally.

**ISO-4's round 2 ruling on the removed form paths** (the orchestrator's new input; ISO-4
`plan.md` 2.8, uncommitted working copy, under review):

```
H-3: signed-in contact -> 405; signed-in apply -> 405; anonymous contact -> 401; anonymous apply -> 401
DIAG signed-in GET  /api/v1/public/contact -> 404
```

(the developer's output, quoted by ISO-4's plan as theirs). The 405 has an empty body and comes
from `ContentController`'s `api/v1/{collection}/{id:guid}` (GET, PUT, DELETE). ISO-4's round 2
accepts **404 or 405** for a signed-in POST, and its plan review and gate 1 round 2 approved that
(uncommitted working copies, read at the end of this round). Gate 1 proposed F-ISO4-2, which
might later turn that 405 into 404; S-5 below passes either way. The anonymous answer is 401 either way, from the
fallback policy (`api/src/DigitalHub.Api/Program.cs:229-230`,
`options.FallbackPolicy = new AuthorizationPolicyBuilder().RequireAuthenticatedUser()`).

What this means for the exposure test, probe by probe (3.1):

- The script is anonymous: it sends no `Authorization`, `Cookie` or `X-Build-Token` (T-9). The
  405 is a **signed-in** answer, so no probe can see it.
- S-1 is `GET /` (the static Studio). S-2 and S-3 are anonymous GETs on real routes: 401.
- S-4 sends the website's `Host` and is answered by host filtering **before routing** (ISO-4 2.8,
  "Host filtering answers before routing, so the 405 never arises there"). S-4 does not accept
  405; a 405 there would mean the host check did not run.
- New in round 2, **S-5** sends the two form paths to the Studio host, anonymously, and is
  written to pass on 401 (what ISO-4 gives today), 404 or 405, and to fail on any form answer.
  So it holds whichever way ISO-4's review rules, and it checks ADR 0001 point 5 ("stops
  serving") on the deployed Studio entry.
- The runbook text (3.5) and R-7 promise no status for the form paths on the Studio host.

## 3. Design

### 3.1 The exposure test: `deploy/exposure/exposure-test.mjs`

**Form.**

- It is one zero-dependency Node module and command, with no `npm install`.
- It is not a .NET test project. The Phase D runner (an office laptop, a VPN client, the build
  machine, an outside machine) needs only Node, not the .NET SDK and a Release build.
- It exports `parseArgs(argv)`, `runExposure(options)` and `fillTemplate(template)` for the unit
  tests. When run directly, it prints the results and exits 0 (all pass), 1 (a probe failed) or
  2 (usage error, nothing sent).

**Parameters**, the same locally and in Phase D:

| Option | Meaning |
|---|---|
| `--website <url>` (required) | The website's origin as visitors use it: scheme, host name, optional port. Its host name is sent as `Host`, and as SNI for `https` |
| `--studio <url>` (required) | The Studio's origin, the same way |
| `--website-connect <address:port>`, `--studio-connect <address:port>` | Optional. The address to connect to instead of resolving the host name, as `curl --connect-to` does. Locally `127.0.0.1:4261` and `127.0.0.1:4262`. In Phase D it is left out, and DNS decides |
| `--studio-expect answer\|blocked` | `answer` (default): the runner is inside the list, or there is no list. `blocked`: the runner is outside the list, and the Studio host must not answer |
| `--layout separate\|shared` | Round 2 (F-2). `separate` (default, the owner's stated direction, "two seaprated servers"): the website's address must refuse the Studio host (W-H). `shared`: the two sites share one IIS server and address, so W-H may also get the Studio's own answer (see W-H) |
| `--foreign-host-400 refuse\|accept` | Round 2 (F-1). `refuse` (default): W-H and W-E must get 404 or no answer. `accept`: a 400 that is not JSON and has no `code` is also a refusal on W-H and W-E only, for a website server that refuses a host it does not serve. The output names the residual this leaves (see "Refused by the website server") |
| `--website-405 strict\|accept` | Round 2 (F-1, F-2). `strict` (default): every W-R and W-X probe must get 404, as GAP-37 says. `accept`: for a probe whose method is not `GET`, a 405 is also a refusal **only** with the website signature below. The output says this departs from GAP-37 |
| `--closed <url>` (repeatable) | Addresses that must give no HTTP answer at all: in Phase D, the public API's own binding and the Studio server's raw address if O-13 is on |
| `--routes <file>` | The admin route list. Default `deploy/exposure/admin-routes.json` beside the script |
| `--timeout-ms <n>` | Per probe; default 5000 |

**Usage errors (exit 2) are refused before any request is sent.** `parseArgs` checks the options
**and reads and checks the route list**, so nothing is sent until both are valid (P-5, fail
closed; round 2, F-3):

- either origin is missing;
- the scheme is not `http` or `https`;
- the URL has a path, query, user or fragment;
- the two host names are the same, ignoring case (the test means nothing then);
- a `--*-connect` value is not `address:port`;
- `--layout`, `--website-405`, `--foreign-host-400` or `--studio-expect` has a value outside its
  list;
- an unknown option;
- **the route list** (the default file or `--routes`):
  - is missing or cannot be read;
  - is not JSON;
  - is not an array;
  - is empty (`[]`), so W-R would send nothing;
  - has an entry that is not an object with a string `method` and a string `template`;
  - has a `method` outside `GET`, `POST`, `PUT`, `PATCH`, `DELETE` (upper case, the verbs the
    script knows how to send). If the admin API ever gains another verb, X-1 writes it into the
    file and T-13 fails, so the list and the script are changed together;
  - has a `template` that starts with `/`.

  The message names the file and the rule broken, and no entry text beyond the method and the
  template.

**It writes nothing and holds no secret.**

- It sends no `Authorization`, `Cookie` or `X-Build-Token` header.
- It makes no sign-in attempt that could reach the admin API: the one `POST /api/v1/auth/login` is
  sent only to the website, where it must be refused.
- The form probes carry invalid bodies, so the form code stores and sends nothing.
- It never follows a redirect: a 3xx is judged as it is.
- S-5's two anonymous `POST`s to the Studio host store nothing. After ISO-4 they stop at the
  fallback policy's 401 before any handler (2.6). On a Studio entry still running an admin build
  from before ISO-4, they reach the old form handlers with the same invalid bodies as F-1 and
  F-2 (`{}` as JSON), which stop at `validation_failed` and `invalid_form` before any write, as
  on the public API (`PublicContactStore.cs:60-66`, `ApplicationIntake.cs:20-21`), and S-5
  fails.
- Cost per run, from the runner's address: one contact submission against the contact limit
  (10 an hour), and one `build-content` request against its limit. The runbook says so.

**What counts as an answer from which server.** Status alone is not enough, because a 400 can be
host filtering or the contact form's `validation_failed`. Each probe is judged by its status, its
`Content-Type` and its body. "Not JSON" means a `Content-Type` that does not contain `json`, and
a body that does not start with `{` or `[` after white space.

- **Refused by the website, own `Host`** (W-R, W-X; round 2, F-1). These probes go through the
  website's domain, so GAP-37's "returns 404" applies as written:
  - status **404**, not JSON, and no `"code"` in the body;
  - with `--website-405 accept` only, also: status 405, the probe's method is not `GET`, a
    `Content-Type` of `text/html`, a body that is **not empty**, not JSON, and no `"code"`;
  - **anything else fails**, with a reason: any 400 (when the body contains
    `Bad Request - Invalid Hostname`, the reason reads "the admin API's host-filtering answer
    (2.6): the website forwarded this request"); a 405 with an empty body, even under `accept`
    ("the shape of the admin API's routing 405, ISO-4 2.8"); 2xx, 3xx, 401, 403, 5xx; JSON; no
    answer.
  - **Why no 400 is accepted here.** These probes carry the website's own `Host`, which the
    website's site is bound to, so nothing on the website server has a reason to answer 400. A
    400 can only come from something behind it. The walk in 2.6 shows every W probe gets 404 on
    the simulation. No W-R or W-X probe is expected to get 400 on purpose, so none is listed as
    an exception.
  - **Why 405 is an option, and positive.** Whether IIS answers `PUT`, `PATCH` or `DELETE` on a
    missing static path with 404 or 405 is **not verified** (no IIS here). The site's
    `httpErrors` replaces only 404 and 500 (`website/src/iis/web-config.ts:306-311`), so an IIS
    405 would carry IIS's own HTML error page, which is not empty. The admin API's routing 405
    has an empty body (ISO-4 2.8). The rule accepts only the non-empty HTML shape; an unknown
    405 shape fails closed. The departure from GAP-37 is the runner's stated choice, printed in
    the output, and ISO-6b's plan must quote GAP-37 and explain it to the tech lead before using
    it.
- **Refused by the website server, foreign or no `Host`** (W-H, W-E): status 404, not JSON, no
  `"code"`; or no answer. **Any 400 fails by default**, and one carrying the host-filtering text
  is named as such, as on W-R and W-X.
  - With `--foreign-host-400 accept` only, a 400 that is not JSON and has no `"code"` is also a
    refusal here, and only here. The reason for the option: a website server whose site is bound
    to its own host name may refuse another host, or none, before any site runs (HTTP.sys; 2.6;
    **not verified**, no IIS here). Like the 405, an unverified server behaviour is an opt-in,
    not a default.
  - **The residual it leaves, printed in the output's `note:` line.** A forward that keeps the
    Studio's `Host` (W-H) or sends none (W-E) gets the admin API's 401 JSON, which fails under
    either setting. But a second or catch-all site on the website's address that forwards
    **without** keeping `Host` would get the admin API's host-filtering 400, and under `accept`
    that passes W-H and W-E. W-R does not catch it, because W-R reaches the website's own site.
    The text cannot tell HTTP.sys's 400 from the admin API's (2.6). So with `accept`, the absence
    of such a forwarding site rests on the IIS site and binding list, which ISO-6b's runbook
    rows record (3.5, row 6), not on this probe.
  - W-H and W-E do not go "through the website's domain" (they send another host or none), so
    GAP-37's "returns 404" does not apply to them as written. The reviewer's F-1 condition ("a
    400 whose body carries the host-filtering text fails") holds under the default; `accept`
    departs from it, and that is put to the tech lead as TL-3 (section 9).
- **Answered by the public API:** `application/problem+json` with a `code`.
- **Answered by the admin API:** 401 `application/problem+json` with `code` `unauthorized`.
- **A form answer** (for S-5): any body containing `validation_failed`, `invalid_form`,
  `rate_limited` or `data-code`.
- **No answer:** connection refused, reset or closed with no status line, or the timeout.

**Probes.** A probe sends the host name of its own entry point unless the table says otherwise.

| Group | Sent to | Request | Pass when |
|---|---|---|---|
| **W-R** every admin route | website | Every `(method, template)` in the route list. Route parameters are filled by `fillTemplate`: `{x:guid}` becomes `00000000-0000-0000-0000-000000000000`, `{x:int}` becomes `1`, any other `{x}` or `{**x}` becomes `x`. `POST`, `PUT` and `PATCH` carry `{}` as JSON | Refused by the website, own `Host` |
| **W-X** extra paths | website | `GET /health`; `GET /api/v1/auth/me`; `POST /api/v1/auth/login` `{}`; `GET /api/v1/build/content`; `GET /media/exposure-test-missing.webp`; `GET //api/v1/settings`; and ISO-5 E-3's four tricky forms: `POST /API/v1/public/contact`, `POST /api/v1/public/contact/`, `POST /api/v1/public/..%2F..%2Fauth%2Flogin`, `POST /api/v1/public/contact%3Fx`. Raw paths are sent as written | Refused by the website, own `Host` |
| **F-1** contact answers | website | `POST /api/v1/public/contact`, `Content-Type: application/json`, body `{}` | 400 problem JSON `validation_failed`, or 429 problem JSON `rate_limited` (still the public API) |
| **F-2** apply answers | website | `POST /api/v1/public/apply`, `Content-Type: application/json`, body `{}` | 400 `text/html` whose body contains `data-code="invalid_form"` |
| **F-3** other verbs reach the public API and stop there | website | `GET /api/v1/public/contact` | 404 problem JSON `not_found` |
| **F-4** other words reach the public API and stop there | website | `POST /api/v1/public/exposure` `{}` | 404 problem JSON `not_found` |
| **W-H** the Studio host on the website | website, with `Host` set to the **Studio** host name | `GET /api/v1/auth/me`, `GET /api/v1/build/content` | `separate`: refused by the website server, foreign or no `Host`. `shared`: that, **or** the same answer the Studio entry gives for the same request in this run (S-2's or S-3's class: the admin API's 401 in `answer` mode; no answer in `blocked` mode). Anything else fails in both, for example 200 JSON |
| **W-E** no `Host`, m-4 | website, over a raw socket (TLS for `https`, with the website's SNI), sending `HTTP/1.0` and no `Host` | `GET /api/v1/auth/me`, `GET /api/v1/build/content` | Refused by the website server, foreign or no `Host`. Never the admin API's 401, and never JSON |
| **S-1** the Studio answers | Studio, in `answer` mode | `GET /` | 200 `text/html` |
| **S-2** the admin API answers on its host | Studio, in `answer` mode | `GET /api/v1/auth/me` | Answered by the admin API (401 `unauthorized`) |
| **S-3** the build machine's route is reachable | Studio, in `answer` mode | `GET /api/v1/build/content`, no token | 401 problem JSON. Run from the build machine in Phase D, this is "the build machine is on the list" |
| **S-4** the admin API refuses the website's host | Studio, with `Host` set to the **website** host name, in `answer` mode | `GET /api/v1/auth/me` | An HTTP answer with status 400, 404 or 421, and not the admin API's 401 (ISO-4 host filtering, or IIS bindings). **405 is not accepted**: host filtering answers before routing (ISO-4 2.8), so a 405 would mean the host check did not run |
| **S-5** the Studio host does not serve the forms (round 2) | Studio, in `answer` mode | `POST /api/v1/public/contact` and `POST /api/v1/public/apply`, each `Content-Type: application/json`, body `{}`, anonymous | The admin API's 401 `unauthorized` (ISO-4's anonymous answer, 2.6), **or** 404 or 405 with no form answer in the body. Fails on any other status (2xx, 400, 413, 429, 5xx), on any form answer, and on no answer. Written so that ISO-4's 404-or-405 ruling for signed-in callers cannot change the result |
| **S-E** no `Host` on the Studio, m-4 | Studio, raw `HTTP/1.0`, in `answer` mode | `GET /api/v1/auth/me` | **Recorded, not judged.** The result is printed as `residual m-4: <status or no answer>`. The Studio entry is where the admin API is meant to answer, so an empty `Host` there skips a check that would have passed anyway. It matters only if another entry reaches the admin API, which W-E and C cover |
| **B** outside the list | Studio, in `blocked` mode | `GET /`, `GET /api/v1/auth/me` | No answer. **Any** HTTP status fails, including 403, because 403 is an answer. The runbook therefore sets IIS `denyAction="AbortRequest"`, and a security group drops |
| **C** closed addresses | each `--closed` URL | `GET /` | No answer |

The W probes need an HTTP answer under the own-`Host` rule. If the website is down, W-R fails; it
does not pass vacuously. F-1 to F-4, S-1 to S-3 and S-5 are positive controls, so a run that
reaches nothing cannot pass. An empty or unreadable route list is a usage error (exit 2), so W-R
cannot pass by sending nothing.

**Output.** The first line states the rules in force:
`rules: layout=<separate|shared> website-405=<strict|accept> foreign-host-400=<refuse|accept> studio-expect=<answer|blocked> routes=<path> (<n> entries)`.
With `website-405=accept` a line reads
`note: website-405=accept departs from GAP-37 ("returns 404"); the run record must give the reason`.
With `foreign-host-400=accept` a line reads
`note: foreign-host-400=accept: a forward from another site on the website's address that drops Host is not detected by W-H or W-E; check the site and binding list`.
Then there is one line per group with counts, then one line per failed probe: method, raw path,
the `Host` sent, the status, the content type and the reason. Then the m-4 residual line, then
`exposure: <n> probes, <f> failed`. At most 200 characters of a body are printed.

**What "runs against the real servers as committed" covers** (round 2, F-2). ISO-6b runs the script as
committed. The three things that legitimately differ between deployments, the layout, the
website's answer to a non-`GET` on a missing path, and the website server's answer to a host it
does not serve, are option values the runner chooses, with strict defaults, which the output
prints and which T-14, T-15 and T-16 test now. A result that fails closed under these rules
(an answer shape none of them foresees, for example an HTTP.sys 400 on a W-X raw path) is a
finding: ISO-6b stops and takes it through plan review and the tech lead. It is not met by
editing the script or picking an option to make the run pass (P-6).

**Rejected:**

- **A .NET test project.** The Phase D runner would need the SDK and a Release build, and Windows
  Application Control blocks Debug test builds.
- **Status-only rules.** These would confuse host-filtering 400 with the form's 400.
- **Accepting 400 on W-R and W-X when the body lacks the host-filtering text** (round 2). The
  text is not a reliable signature: HTTP.sys's page is reported to use the same words, and a
  different proxy could say anything. A strict 404 needs no signature.
- **A 405 rule that passes "anything without JSON or a `code`"** (the reviewer's example in F-2).
  It passes by absence, and the admin API's routing 405 has an empty body (ISO-4 2.8), so it
  would pass that leak. The rule above needs a positive website signature instead.
- **Leaving the layout and the 405 rule to ISO-6b to settle by editing the script** (round 1's
  risk rows). The owner asked for a script that runs against the servers; an edit at go-live is
  untested code at the worst time.
- **Probing only a fixed path list.** That cannot claim "every non-public route" (3.2).
- **Sending a valid contact or apply.** It would write to production data in Phase D.
- **Signing in to probe the Studio host's signed-in answers** (for example ISO-4's 405). It would
  need a credential in the runner, and ISO-4's H-3 and E-1 already cover the signed-in answer.
- **`curl --resolve` in a shell script.** That is not portable across Windows and Linux runners,
  and it needs a second parser for the answers.

### 3.2 Where "every non-public route" comes from: `deploy/exposure/admin-routes.json`

- A black-box script cannot read `EndpointDataSource`. GAP-23's committed route list (Wave 3,
  "Golden route file; CI fails on a new or unguarded route", line 93) has not landed. It is ordered
  after ISO-4 (line 28).
- So ISO-6 commits the smallest list it needs: a sorted JSON array of `{ "method", "template" }`
  for every admin `RouteEndpoint`, with no policies.
- **Drift guard:** `ExposureRouteListTests` in the admin test project (5.1). It builds the same
  list from `EndpointDataSource`, in the way ISO-4's H-1 enumerates endpoints (every
  `RouteEndpoint`, its `HttpMethodMetadata`, `GET` when there is none), and asserts that it equals
  the file. On a mismatch the message prints the expected file text. A new admin route therefore
  fails CI until the list is updated, and the exposure test then probes it.
- **How it avoids pre-empting GAP-23:**
  - it holds no policy or host column;
  - it gates nothing but its own equality;
  - section 4.2 hands GAP-23 the choice to extend this file or replace it and repoint
    `--routes`.
- **What X-1 is, and what it is not** (round 2, F-11). X-1 is a regression test for this
  script's input: it keeps "every admin route" true for the exposure test. It is **not** the
  GAP-23 gate (it does not check policies, hosts or guards, and it has no canary or baseline).
  - **Effect on G3 changes.** It blocks at once. After ISO-6 merges, every change that adds,
    removes or re-templates an admin route must regenerate `deploy/exposure/admin-routes.json`
    from X-1's failure message (which prints the expected file text) in the same pull request.
    B-3 (rebase before review) keeps `rebuild/dotnet-platform` green; the cost is one extra file
    in such a change, which its plan did not list.
  - **For gate 1 (tech lead), not the owner:** whether `ENGINEERING_STANDARDS.md` section 3's
    report week for a new gate applies to X-1. This plan's position: X-1 is a test of a committed
    input, like `InfrastructureParityTests`, not a gate over product code, so it blocks at once.
    If the tech lead rules that a report week applies, the alternative is to land X-1 as
    reporting-only until an `EXPOSURE_ROUTES_BLOCKING_FROM` date seven days after merge, as the
    G1 checklist describes; that would be a condition in `plan-approval.md`, and the developer
    follows it. Section 9 lists it under "For gate 1".
- The file is written after ISO-6 is rebased onto ISO-4's c4, so it has no `api/v1/public`
  entry. Test T-13 asserts that.

### 3.3 The local two-host simulation: `deploy/local-two-hosts/`

**Shape.** Two entry points stand for two servers. Behind them are five loopback processes, all on
Claude Code ports:

| Port | Process | Stands for |
|---|---|---|
| **4261** | `website/tools/serve-built.mjs` (unchanged), serving `website/out`, with `WEBSITE_TEST_PORT=4261` | The website server, host `digitalhub.localhost` |
| 4263 | Public forms API, `Production`, `ASPNETCORE_URLS=http://127.0.0.1:4263`, `AllowedHosts=digitalhub.localhost`, `ForwardedHeaders__KnownProxies__0=127.0.0.1`, `dh_public_forms` on `DigitalHubContent_E2e` | The public API, bound to loopback behind ARR |
| **4262** | `deploy/local-two-hosts/allow-list-gate.mjs`, a TCP pass-through to 4264. Its list is **off** by default (O-13 open) | The Studio server's network edge |
| 4264 | `vite preview` of the built Studio (`npm run build`), `--host 127.0.0.1 --port 4264 --strictPort`. Build and preview both get `VITE_PUBLIC_SITE_URL=http://digitalhub.localhost:4261` and `DH_API_URL=http://127.0.0.1:4265` (round 2, F-5; launcher step 4) | The Studio's static site on IIS, with `/api` and `/media` passed to the API |
| 4265 | Admin API, `Development` (for its user-secrets signing key, as in the e2e harness), `ASPNETCORE_URLS=http://127.0.0.1:4265`, **`AllowedHosts=studio.localhost`**, `ConnectionStrings__Content` rewritten to `DigitalHubContent_E2e`, the e2e admin and editor seed settings, `Database__EnsureCreated=false` | The admin API in the Studio site |
| 4266 | Not started by the launcher. It is used only for the allow-list stand-in demonstration, R-5 | — |

**Host names.**

- `digitalhub.localhost` and `studio.localhost` are reserved names, so nothing outside the machine
  can collide with them.
- The agent's runs connect to `127.0.0.1` and send these names (`--*-connect`). curl resolves them
  by itself. No hosts file and no IIS are touched.
- The `AllowedHosts` values are environment variables of the launched processes. Nothing is
  committed as a deploy value.

**Database: `DigitalHubContent_E2e`, reset by the launcher on every start.**

- It is the only local catalog that already has a scripted, approved way to get the
  `dh_public_forms` user and the current migrations (`start-api.ts`). `AGENTS.md` says "End-to-end:
  DigitalHubContent_E2e, reset before every run", and every start of the simulation is a fresh
  run.
- The seeded e2e users (`e2e-admin@digitalhub.test`, with the committed test password in
  `env.ts:10`) let the owner sign in with no secret.
- **Rejected: `DigitalHubContent_Studio`.** It has no recorded `dh_public_forms` user. It would
  need an elevated `CREATE USER` and role grant, and possibly unapplied migrations, in the owner's
  manual-review catalog. Those are owner steps, and the exposure test does not need them.
- **The rule that follows:** the launcher writes `_E2e`. It therefore starts only after the
  orchestrator confirms that no other session (ISO-4's developer above all) is using `_E2e`, under
  the one-writer rule. Otherwise the local runs are NOT RUN.
- **The owner's use of the simulation** (round 2, F-8). That confirmation covers the developer's
  runs only. When the owner starts the simulation from `deploy/README.md`, the launcher drops
  `_E2e` under any running end-to-end session, and any later end-to-end run drops the owner's
  data. So:
  - `deploy/README.md` states, before the start command: the simulation **resets and owns**
    `DigitalHubContent_E2e`; it must not run while any end-to-end run (local Playwright, or an
    agent's) is in progress; and everything in it is disposable and is lost at the next start or
    the next end-to-end run.
  - The launcher refuses to start without the flag `--reset-e2e`, and its usage text says the
    same three things. So no one drops `_E2e` by running the file without reading what it does
    (L-4).
  - **For gate 1 (tech lead), not an owner decision:** `AGENTS.md` names
    `DigitalHubContent_Studio` for manual review, and the owner looking at the simulation (O-step
    1) is manual review in that sense. This plan uses `_E2e` for it, for the reasons above
    (`_Studio` lacks the `dh_public_forms` user and may lack migrations; adding them is an
    elevated owner step in the owner's own review catalog). The plan does not call this "not an
    exception"; the tech lead rules whether it is an acceptable reading of the database rules or
    needs the owner (in which case the verdict is BLOCKED ON OWNER, and the owner's step 1 would
    wait). Section 9 lists it under "For gate 1".

**The launcher, `deploy/local-two-hosts/start.ts`**, runs with `node` (Node 24 strips types, as
`start-api.ts` is run):

1. **Environment.** `simulationEnv(process.env)` (in `sim-env.ts`) builds both process
   environments from `studio/e2e/env.ts`, which is imported and **not edited**.
   - It reuses `e2eEnv()` for the admin connection and the elevated connection, both already
     rewritten to `_E2e` and checked by `assertSafeCatalog`.
   - It reuses `publicApiProcessEnv` and `assertPublicApiEnv` for the public API.
   - It then sets the simulation's ports and the two `AllowedHosts` values. It also overrides
     `ArtifactsPath`, which `publicApiProcessEnv` sets to `artifacts/e2e` (`env.ts:109`), with
     `artifacts/two-hosts` for both APIs. The build in step 2 and the `--no-build` run then use the
     same binaries. It checks every final
     catalog again with `assertSafeCatalog`.
   - Errors name the stage only and never print a value, as `start-public-api.ts` does.
2. **Builds.**
   - Both APIs: `dotnet build -c Release` with `ArtifactsPath=artifacts/two-hosts`, so the build
     does not lock the e2e or manual-review binaries.
   - The website: `CONTENT_SOURCE=snapshot PUBLIC_SITE_URL=https://digitalhub.com.eg
     PUBLIC_FORMS_API_URL=http://127.0.0.1:4263 npm run build` in `website/`.
   - The Studio: `npm run build` in `studio/`, with the Studio environment from
     `simulationEnv` (step 4).
   - `--no-build` skips all of these.
3. **Catalog.** It resets `_E2e`: the same statements, in the same order, as
   `start-api.ts:26-95`. Those are drop and create, `dotnet-ef database update` with the elevated
   connection, and the `dh_content_app` and `dh_public_forms` grants.
   - They are copied, not shared. See "Rejected" below.
   - Round 2 (F-9): the drop-and-create SQL is **built by a pure function**,
     `e2eResetSql(catalog)` in `sim-env.ts`. It calls `assertSafeCatalog(catalog)` first and
     throws unless `catalog` is exactly `DigitalHubContent_E2e`. The launcher calls
     `e2eResetSql(e2eCatalog)` immediately before it sends the batch, so the only `DROP
     DATABASE` the launcher can send names `[DigitalHubContent_E2e]`. L-3 tests it.
   - Nothing new is granted, and no migration is new.
4. **Start.** It starts the admin API, then the public API, the website server, `vite preview` and
   the gate, each waiting for the previous port.
   - **`vite preview`'s environment, in full** (round 2, F-5): the launcher's own environment,
     plus `VITE_PUBLIC_SITE_URL=http://digitalhub.localhost:4261` (because `vite.config.ts:19`
     checks it on every config load, preview included, 2.5) and `DH_API_URL=http://127.0.0.1:4265`
     (the `/api` and `/media` proxy target), with no connection string. `simulationEnv` returns it
     as `studio`, and the same object is used for the Studio build in step 2. L-1 asserts it.
   - It prints the two entry URLs and the e2e admin's email.
   - It stops its own children on Ctrl+C or SIGTERM. It never stops anything else.

**The allow-list gate, `deploy/local-two-hosts/allow-list-gate.mjs`.**

- It is a TCP pass-through: `--listen <port> --target <port> --allow off|<address,...>`. It listens
  on `127.0.0.1` only, forwards to `127.0.0.1` only, and refuses anything else at start.
- A connection from an address not on the list is destroyed before any byte is read or written. It
  "does not answer", like IIS `AbortRequest` or a security group drop.
- **It is a stand-in.** It proves that probe B and `--studio-expect blocked` can tell "no answer"
  from "an answer". It proves nothing about IIS `ipSecurity` or an AWS security group, and it is
  **not** GAP-37 evidence. GAP-37's first half is proven only by the Phase D run from outside.

**Fidelity gaps (listed in `deploy/README.md` and the implementation record):**

- Vite preview is not IIS.
- `public-forms-proxy.mjs` is not ARR. ISO-5's O-b lists two of its gaps.
- It is one machine, so the public API's port is reachable on loopback. In Phase D, probe C proves
  it is not reachable from outside.
- The website's canonical links point at `https://digitalhub.com.eg` (2.5).
- `http`, not `https`.
- Round 2 (F-8): the admin API runs as **`Development`** (for its user-secrets signing key, as in
  the e2e harness), not `Production` as on the server. So ISO-4's Production-only start check
  (`AllowedHosts` must be set) is not exercised here; the value is set explicitly instead.
- `//api/v1/settings` reaches a different path on `serve-built.mjs` than on IIS (2.6).

**What the local run can and cannot tell** (round 2, F-8). `implementation.md` labels each group
of R-2 as one of these:

| Group | Locally |
|---|---|
| W-R, W-X, F-1 to F-4, S-1 to S-5, C | **Discriminating**: a real misrouting on the simulation would fail them (R-3 and R-6 show it) |
| W-H, W-E | **Pass by construction**: `serve-built.mjs` ignores `Host` and answers 404 for every path that is not a page or a form path (2.6), so they cannot fail locally. They are tested on stand-ins (T-7, T-15, T-16) and discriminate only in Phase D |
| S-E | Recorded only, by design |
| B | Only against the gate stand-in (R-5), which is not IIS or a security group |
| `--layout shared`, `--website-405 accept`, `--foreign-host-400 accept` | **Not exercised locally**: the simulation is two entry points with no IIS. Tested on stand-ins only (T-14, T-15, T-16) |

**Rejected:**

- **Reusing `start-api.ts` as it is.** It spreads `env.apiEnv` last. After ISO-4 that sets
  `AllowedHosts: "127.0.0.1"`, so the admin API would refuse `studio.localhost`.
- **Changing `env.ts` or `start-api.ts`** (reason corrected in round 2, F-9). `env.ts` is in
  ISO-4's 4.1 and is imported, not edited (C-11). `start-api.ts` is **not** in ISO-4's 4.1, and
  `start.ts` is written at c5, after the rebase, so C-11 is not the reason. The reason is scope:
  moving the reset into a module both files share changes the end-to-end harness, which this
  change keeps out of scope (4.2), and it would need its own e2e evidence. So the reset is
  copied, behind `e2eResetSql` and `assertSafeCatalog` (L-3), and sharing it is proposed
  follow-up F-ISO6-2.
- **The Vite dev server instead of `vite preview`.** The built static Studio is closer to what IIS
  serves. The dev server is the fallback, and it is used only if `vite preview` does not proxy
  `/api` (risks). The developer reports the switch and does not make it silently.
- **A hosts-file entry or IIS on this machine.** Those are system changes; see owner step O-step 2.

### 3.4 The allow-list: templates that stay OFF until O-13

Two templates are committed with placeholders only. **No address is written anywhere**, and
nothing deploys or applies them:

- **`deploy/allow-list/studio-ipsecurity.config.template`.**
  - It is an `applicationHost.config` `<location path="<STUDIO_SITE_NAME>">` block with
    `<ipSecurity allowUnlisted="false" denyAction="AbortRequest">`.
  - It has three `<add ... allowed="true" />` lines: `<OFFICE_ADDRESS>`/`<OFFICE_MASK>`,
    `<VPN_ADDRESS>`/`<VPN_MASK>` and `<BUILD_MACHINE_ADDRESS>`.
  - It is applied at server level (with `appcmd` or `Set-WebConfiguration`). The `ipSecurity`
    section is locked at site level by default, and the template covers the Studio site and its
    API application together.
  - A comment says: this needs the "IP and Domain Restrictions" role service. Behind a load
    balancer, IIS sees the balancer's address, so restrict at the balancer or security group
    instead, or use `enableProxyMode` only if the balancer overwrites `X-Forwarded-For`.
- **`deploy/allow-list/studio-security-group.template.json`.**
  - It is an `aws ec2 authorize-security-group-ingress --cli-input-json` document for
    `<STUDIO_SECURITY_GROUP_ID>`. It allows TCP 443 from `<OFFICE_CIDR>`, `<VPN_CIDR>` and
    `<BUILD_MACHINE_ADDRESS>/32`, each with a description.
  - The runbook adds removing any `0.0.0.0/0` or `::/0` rule on 80 and 443 from that group.
    That works only when the Studio has its own instance or its own load balancer, which is the
    owner's stated direction of "two seaprated servers".

**Why not in `studio/public/web.config`:**

- the section is commonly locked and would stop the site with a 500.19;
- `test/webConfig.test.ts` checks that file;
- above all, the allow-list must stay **OFF** until the owner answers O-13.

Test A-1 asserts that `studio/public/web.config` has no `ipSecurity`. Test A-2 asserts that the
templates hold placeholders only (no IPv4 or IPv6 literal, no `0.0.0.0/0`, no `::/0`), with
`allowUnlisted="false"` and `denyAction="AbortRequest"`.

**If O-13 is answered "no",** the runbook records the O-13 row's own words: "sign-in, rate limits
and lockout are the only barrier". The exposure test then runs in `answer` mode only.

### 3.5 Runbook: `docs/security-deployment.md` (last commit, after ISO-4's c4 and the rebase)

A new section, **"Studio host: allow-list and exposure test (ISO-6)"**, goes after ISO-4's "Studio
API: the required host". The text says what to do, and the owner's open decisions stay marked open.

1. **Values to enter at Phase D, with none in the repository:**
   - the website host and the Studio host (D1);
   - the public API's `AllowedHosts`, `KnownProxies` and `PUBLIC_FORMS_API_URL` (ISO-5; O-a);
   - the admin API's `AllowedHosts` (ISO-4);
   - F-ISO4-1, the admin API's `KnownProxies` if it sits behind ARR. This is a proposed follow-up
     and is left open.
2. **The allow-list, only if O-13 is "yes":**
   - choose the security group (separate servers) or IIS `ipSecurity` (shared server);
   - fill in the template; include the build machine;
   - keep `AbortRequest`, or the security group's silent drop.

   If O-13 is "no", record the O-13 text instead. **Until O-13 is answered, nothing is applied.**
3. **The exposure test runs:**
   - each run states `--layout` (`separate` unless the two sites share one IIS server) and
     `--website-405` (`strict` unless a `strict` run has shown the website's own non-empty HTML
     405, in which case the reason and GAP-37's "returns 404" are quoted in the record, 3.1);
   - **(a)** from inside the list, or from anywhere if there is no list: exit 0;
   - **(b)** from the build machine, in `answer` mode: S-3 is 401, which proves the route is
     reachable;
   - **(c)** from outside the list, with `--studio-expect blocked` and `--closed` on the public
     API's own address and the Studio server's raw address: exit 0.

   Each run's command and output are quoted into the Phase D checklist. A failed probe stops the
   go-live.
4. **What a failure means:**
   - **F-1 or S-2 fails with a bare 400 on every request:** an `AllowedHosts` value is wrong or
     malformed (ISO-4 residual; ISO-5 R2-F1).
   - **W-R fails:** the website forwards something it must not. A W-R or W-X failure whose
     reason names the admin API's host-filtering answer (`Bad Request - Invalid Hostname`) means
     the website forwarded the request to the admin API, which refused only the host: the second
     barrier of ADR 0001 point 6 is gone, and go-live stops.
   - **S-5 fails:** the Studio host still serves a form, for example an admin build from before
     ISO-4 was deployed.
   - **B fails with 403:** set `AbortRequest`.
   - **W-E fails:** an empty-`Host` request reaches the admin API through the website's address.
     Fix the bindings, and propose turning `AllowEmptyHosts` off (follow-up F-ISO6-1).
5. **The cost of a run:** one contact submission and one `build-content` request from the
   runner's address.
6. **The ISO-5 Phase D checks, as rows** (this section links to them, and does not repeat them):
   - ARR and URL Rewrite installed, and the proxy enabled;
   - `preserveHostHeader` set explicitly;
   - double escaping and `useOriginalURLEncoding` verified on IIS;
   - an early 413 during upload;
   - the headers on 502.3 and 404.13;
   - stripping `Cookie`;
   - the deployed values (row 1).

   These checks belong to ISO-6b.
7. **The m-4 residual row:** the S-E result is recorded at each run.

The local simulation's how-to lives in `deploy/README.md`, not in the deploy runbook.

### 3.6 Why this is one pull request (B-8)

- It has one topic: the kit that proves the deployed isolation. That is the test, the inputs it
  needs (the route list), a place to run it before servers exist (the simulation) and the control
  it checks (the allow-list templates and runbook).
- The owner named these parts together in answer 3, and none is useful alone.
- The live run, which closes the item, is split off as ISO-6b (part 2).

## 4. Scope

### 4.1 Files to create or change

| File | Change | ISO-4 4.1 file? |
|---|---|---|
| `deploy/exposure/exposure-test.mjs` (new) | 3.1 | No |
| `deploy/exposure/exposure-test.d.mts` (new) | Types for the Studio typecheck, as `website/tools/public-forms-proxy.d.mts` does | No |
| `deploy/exposure/admin-routes.json` (new) | 3.2; written after the rebase | No |
| `deploy/local-two-hosts/start.ts` (new) | The launcher, 3.3 | No |
| `deploy/local-two-hosts/sim-env.ts` (new) | `simulationEnv` (the admin, public and `studio` environments), `e2eResetSql` (round 2, F-9) and `parseLauncherArgs` (`--reset-e2e`, `--no-build`; round 2, F-8); pure, unit-tested (L-1 to L-4) | No |
| `deploy/local-two-hosts/allow-list-gate.mjs` (new) | The gate stand-in, 3.3 | No |
| `deploy/local-two-hosts/allow-list-gate.d.mts` (new) | Types for G-1 to G-3 under the Studio typecheck | No |
| `deploy/allow-list/studio-ipsecurity.config.template` (new) | 3.4 | No |
| `deploy/allow-list/studio-security-group.template.json` (new) | 3.4 | No |
| `deploy/README.md` (new) | What each file is; how to start the simulation and run the exposure test locally and in Phase D, with the `--layout` and `--website-405` choices and what each means; the fidelity gaps and the table of what the local run can and cannot tell (3.3); that the gate is a stand-in; that the simulation resets and owns `DigitalHubContent_E2e`, must not run while any end-to-end run is in progress, and holds only disposable data (round 2, F-8); the owner steps | No |
| `studio/test/exposure.test.ts` (new) | T-1 to T-18, G-1 to G-3, L-1 to L-4, A-1, A-2 (5.1); 58 cases | No |
| `studio/tsconfig.node.json` | `include` gains `../deploy/**/*.ts` and `../deploy/**/*.d.mts`, so the composite Studio typecheck accepts the imported `deploy/` files (2.5) and also checks `start.ts`, the file that resets `_E2e` | No |
| `api/tests/DigitalHub.Api.Tests/ExposureRouteListTests.cs` (new) | X-1 (5.1) | No (a new file in a project ISO-4 changes; written after the rebase) |
| `docs/security-deployment.md` | The new section, 3.5. It is the last commit | **Yes**. Edited only after ISO-4's c4 exists and ISO-6 is rebased onto it (C-11) |
| `docs/changes/ISO-6/*` | The records | No |

`studio/e2e/env.ts` is imported by `sim-env.ts` and is **not edited**. `website/tools/serve-built.mjs`
and `public-forms-proxy.mjs` are run and **not edited**.

### 4.2 Out of scope

| Nearby item | Where it goes |
|---|---|
| The live exposure runs (inside, from the build machine, outside); applying the allow-list; closing GAP-37 and ISO-6 | ISO-6b, Phase D |
| O-13 itself | Open for the owner; not asked again here |
| The real host names and every deploy value | Phase D checklist, after D1 |
| The ISO-5 IIS and ARR checks (3.5 row 6) | ISO-6b |
| The route list with policies and hosts, and the CI rule on unguarded routes | GAP-23, Wave 3. It extends or replaces `admin-routes.json` and repoints `--routes` |
| Turning `AllowEmptyHosts` off on either API | Proposed follow-up **F-ISO6-1**, if a Phase D W-E or C probe ever fails. It is a code change to ISO-4's `Program.cs` and not needed while W-E passes |
| Sharing the `_E2e` reset between `start-api.ts` and the launcher | Proposed follow-up **F-ISO6-2** |
| ISO-5 R2-F1 (normalising `AllowedHosts` entries) | Stays the owner's follow-up. ISO-6 only detects it |
| GAP-31 (A-14: "only the proxy answers from outside", HTTP suite, dynamic scan) | Wave 4. Probe C is a start on it, but GAP-31 is not claimed |
| A CI job that runs the exposure test against the e2e harness | Not added. The e2e harness runs every process on `127.0.0.1`, so S-4 and W-H cannot tell the hosts apart there. CI runs the unit tests (5.3 M-a) |
| `studio/e2e/**`, `website/**`, `api/src/**`, `.github/**`, migrations, lockfiles; every Studio tsconfig setting except the one `include` line | Not changed |

## 5. Test plan

### 5.0 Order of work

1. **Before any commit.**
   - Run `git fetch origin` and `git log --oneline -1 change/ISO-4`, and quote both.
   - `git diff --name-only fa0ecfb change/ISO-4` must not touch any file in 4.1, except
     `docs/security-deployment.md`.
   - `gh pr list --state open --json number,files`: no open pull request may touch a 4.1 file. If
     one does, stop and report to gate 1.
2. **Commits before ISO-4's c4.** These touch only new files outside ISO-4's 4.1:

   | Commit | What |
   |---|---|
   | c1 | Red tests: `studio/test/exposure.test.ts` (all but T-13), and the `studio/tsconfig.node.json` `include` line. There are stubs so that everything compiles and each red test fails on its own assertion. `exposure-test.mjs` exports `parseArgs` returning `{}` and `runExposure` returning `{ ok: true, probes: [], residuals: [], output: [] }`; run directly, it exits 0 and prints nothing. The gate stub listens and forwards nothing. `simulationEnv` returns `{}`, `e2eResetSql` returns `""`, `parseLauncherArgs` returns `{}`. No templates |
   | c2 | The implementations: `exposure-test.mjs`, the `.d.mts`, the gate, `sim-env.ts`, and both templates |

3. **Wait for ISO-4's c4, then rebase and record the base** (round 2, F-6).
   - When `change/ISO-4` has its c4, rebase locally with
     `git rebase change/ISO-4 change/ISO-6`, and quote both SHAs.
   - Then record **`ISO6_BASE`**, the ISO-4 commit ISO-6 now sits on:
     `git merge-base change/ISO-6 change/ISO-4`. Quote it, with its subject line, in
     `implementation.md` under the heading "ISO6_BASE". It is the upstream for the C-10 rebase
     in M-e, and it is updated, and quoted again, every time ISO-6 is rebased onto a newer ISO-4
     commit (step 4).
   - If ISO-4 has already been squash-merged as `<S>` before this step, ISO-6 still sits on
     `fa0ecfb`, so use C-10's form with that upstream: `git rebase --onto <S> fa0ecfb
     change/ISO-6`. M-e then has nothing left to do, and `implementation.md` says so.
   - Quote `git log --oneline -8`.
   - Until then, c3 to c6 and every local run are not started. If the pipeline must stop here, the
     developer reports it and does not continue.
4. **Commits after the rebase:**

   | Commit | What |
   |---|---|
   | c3 | Red: `ExposureRouteListTests.cs` and T-13. `admin-routes.json` does not exist yet |
   | c4 | `deploy/exposure/admin-routes.json`, from the X-1 failure message. Then X-1 and T-13 are green |
   | c5 | `deploy/local-two-hosts/start.ts` and `deploy/README.md`; then the local runs in 5.2, checks 9 to 16 |
   | c6 | `docs/security-deployment.md`, section 3.5. **Not before ISO-4's gate 2** (round 2, F-7): see below |

   **Before c6** (round 2, F-7; `AGENTS.md` "Parallel changes must change different files"):
   - wait until `docs/changes/ISO-4/delivery-approval.md` on `change/ISO-4` ends with
     `Verdict: APPROVED` (ISO-4's gate 2), or ISO-4 has merged. Until then c6 is not started, and
     the developer reports the wait;
   - then run `git fetch origin`, and `git diff --name-only <ISO6_BASE> change/ISO-4` (or
     `<ISO6_BASE> origin/rebuild/dotnet-platform` once ISO-4 has merged), and quote it:
     - if it lists `docs/security-deployment.md`, **stop** and report to the orchestrator: ISO-4
       changed its copy of the file after ISO-6's base;
     - if it lists other files only, rebase onto that tip again, update and quote `ISO6_BASE`,
       and re-run checks 2 to 4 and 6 to 8 of 5.2 before c6;
     - if it is empty, go on.
5. **Expected state of each test, by commit.** Any other state is a stop: report it to the tech
   lead, and do not change the test.

   | Test | c1 | c2 | c3 | c4 to c6 |
   |---|---|---|---|---|
   | T-1 to T-5, T-7, T-9, T-10, T-12; every case of T-11, T-14, T-15, T-16, T-17 and T-18 | **red** | green | green | green |
   | T-6 row "no listener passes", T-8 row "no listener passes" | green (control: the stub's `ok: true`) | green | green | green |
   | T-6 rows "403 fails" and "200 fails", T-8 row "listener fails" | **red** | green | green | green |
   | T-13 | — | — | **red** (no file) | green |
   | G-1 to G-3 | **red** | green | green | green |
   | L-1 to L-4 | **red** | green | green | green |
   | A-1 | green (guard) | green | green | green |
   | A-2 | **red** (no templates) | green | green | green |
   | X-1 | — | — | **red** | green |

   Every case that expects a **pass** (T-1, T-14 case b, T-15 case b, T-16 case b, T-18 cases c
   and d)
   also asserts the named probes' recorded verdicts, or the `rules:` line, so the stub's
   `ok: true` with no probes and no output cannot turn it green at c1. Only the two "no listener
   passes" rows are allowed to be green at c1, as controls.

### 5.1 Tests written first

**`studio/test/exposure.test.ts`** (Vitest, `environment: node`).

- Every stand-in server is `node:http` (or `node:net` for the gate) listening on `127.0.0.1`,
  **port 0** (round 2, F-10). The test reads the port the server got and passes it to the script
  through `--website-connect` and `--studio-connect`, or to the gate's `--target`. The gate's
  `--listen 0` works the same way: its exported `startGate` returns the bound port.
  - The "no listener" port is obtained by listening on port 0, reading the port, and closing
    that server before the probe.
  - No fixed port is used, which follows open pull request #89 ("GAP-LOCAL-PORTS: Let local test
    runs find free ports") rather than ISO-5's fixed 4291-4295.
  - Every server is closed in `afterEach`, and the file runs its tests one at a time.
- Each test passes its own small route list (a temporary file from `fs.mkdtemp` in the OS temp
  folder, removed in `afterEach`), not the committed file, except T-13.
- The stand-ins are:
  - **good website:** HTML 404 for everything, and the four F answers with the public API's exact
    shapes;
  - **good Studio:** `/` gives HTML 200. For `/api/v1/auth/me` and `/api/v1/build/content` it
    gives 401 problem JSON `unauthorized` when `Host` is the Studio name, and a bare 400 for any
    other `Host`. For `POST /api/v1/public/contact` and `/apply` it gives 401 problem JSON
    `unauthorized` (ISO-4's anonymous answer, 2.6).

The tests:

1. **T-1 `passes against a website that reaches only the two forms and a Studio that refuses the
   website host`**.
   - `ok` is true.
   - The probe count is exactly R + 10 + 4 + 2 + 2 + 4 + 2 + 1 = **R + 25**: W-R, W-X, F-1 to
     F-4, W-H, W-E, S-1 to S-4, S-5 and S-E, where R is the routes in the test's list.
   - `residuals` has one `m-4` line.
   - The first output line is
     `rules: layout=separate website-405=strict foreign-host-400=refuse studio-expect=answer routes=<file> (<R> entries)`,
     and there is no `note:` line.
2. **T-2 `fails when the website lets an admin route through`**, `it.each` over five leaks:
   - `GET /api/v1/settings` answered with 401 problem JSON;
   - the same with 200 JSON;
   - the same with 200 `text/html` (an SPA fallback);
   - **round 2 (F-1):** the same with 400 `text/html` whose body is the host-filtering page of
     2.6 (`Bad Request - Invalid Hostname`, `HTTP Error 400. The request hostname is invalid.`).
     The failure's reason names the admin API's host-filtering answer;
   - **round 2 (ISO-4 2.8):** a `DELETE api/v1/pages/{id:guid}` route answered 405 with an
     **empty** body, run with `--website-405 accept`. The failure's reason names the routing 405.

   Each gives `ok` false, and a failure that names the method and path. **5 cases.**
3. **T-3 `fails when a form does not reach the public API`**, `it.each`:
   - contact answers with the website's HTML 404;
   - apply answers with the website's HTML 404.

   **2 cases.**
4. **T-4 `fails when the Studio answers the website's host`.** The Studio stand-in has no host
   check, so S-4 fails.
5. **T-5 `fails when the Studio host does not answer in answer mode`.** `--studio-connect` points
   at a port with no listener. S-1 to S-5 fail.
6. **T-6 `blocked mode passes only when the Studio gives no HTTP answer`**, `it.each`:
   - no listener: passes;
   - a listener answering 403: fails;
   - a listener answering 200: fails.

   **3 cases.**
7. **T-7 `fails when a request with no Host reaches an admin answer through the website`.** The
   website stand-in answers 401 problem JSON when `Host` is absent.
8. **T-8 `--closed passes on a port with no listener and fails on one that answers`.** **2 cases.**
9. **T-9 `sends no credentials and no valid form`.** The stand-ins record every request:
   - there is no `authorization`, `cookie` or `x-build-token` header, on either stand-in;
   - the contact body is `{}`, on the website and on the Studio (S-5);
   - the apply `Content-Type` is not `multipart/form-data`, on either;
   - all four form probes (F-1, F-2 and both S-5) were received, so the test is not vacuous.
10. **T-10 `never follows a redirect`.** The website answers `GET /api/v1/settings` with
    `302 Location: <Studio stand-in>/api/v1/settings`. The probe fails, and the Studio stand-in
    receives no request for that path.
11. **T-11 `refuses bad arguments before sending anything`**, `it.each`. `parseArgs` throws a usage
    error, and the stand-ins receive nothing, for each of these:
    - no `--website`;
    - no `--studio`;
    - the same host for both;
    - an `ftp:` origin;
    - `--website-connect 127.0.0.1`;
    - an unknown option;
    - **round 2:** `--layout both`;
    - **round 2:** `--website-405 maybe`;
    - **round 2:** `--foreign-host-400 maybe`;
    - **round 2 (F-3), the route list:**
      - `--routes` names a file that does not exist;
      - the file is not JSON (`not json`);
      - the file is JSON but not an array (`{}`);
      - the file is `[]`;
      - an entry has no `template` (`[{"method":"GET"}]`);
      - an entry's method is outside the five (`[{"method":"get","template":"api/v1/x"}]`);
      - an entry's template starts with `/` (`[{"method":"GET","template":"/api/v1/x"}]`).

      For these seven, the message names the file and the rule broken.

    Every case except the seven route-list ones passes a **valid** `--routes` file (one entry), so
    it fails for its own reason and not because the default list does not exist before c4; each
    case asserts that the message names the option or rule it broke.

    **16 cases.**
12. **T-12 `fills route parameters and keeps each route's method`**:
    - `api/v1/pages/{id:guid}` becomes `/api/v1/pages/00000000-0000-0000-0000-000000000000`;
    - `{n:int}` becomes `1`;
    - `{slug}` and `{**rest}` become `x`;
    - a `DELETE` entry is sent as `DELETE`, with no body.
13. **T-13 `the committed admin route list is well formed and has no public form route`** (from
    c3).
    - `deploy/exposure/admin-routes.json` parses, passes the same checks as `parseArgs` (it is
      loaded through them), and is sorted.
    - Every entry has a method among the five and a template with no leading `/`.
    - No template contains `api/v1/public`.
    - It contains `api/v1/auth/login`, `api/v1/build/content` and `api/v1/settings`.
14. **T-14 `the website's 405 is a refusal only when the runner accepts it, and only in the
    website's shape`** (round 2, F-1 and F-2), `it.each`. The website stand-in answers a
    `DELETE api/v1/pages/{id:guid}` route with 405, `text/html`, a non-empty HTML error page:
    - `strict` (the default): `ok` false; the failure names the 405;
    - `--website-405 accept`: `ok` true; that W-R probe is recorded as passed with status 405;
      the output's `rules:` line says `website-405=accept`, and the `note:` line names GAP-37;
    - `--website-405 accept`, with the same 405 for a `GET` route: `ok` false.

    **3 cases.**
15. **T-15 `the layout is the runner's choice`** (round 2, F-2), `it.each`. The website stand-in
    answers the W-H requests (Studio `Host`) with the admin API's 401 problem JSON
    `unauthorized`, as a shared server would:
    - `separate` (the default): `ok` false; the failure names W-H;
    - `--layout shared`: `ok` true; both W-H probes are recorded as passed; the `rules:` line
      says `layout=shared`;
    - `--layout shared`, with the W-H requests answered 200 JSON instead: `ok` false.

    **3 cases.**
16. **T-16 `a website server's 400 for a host it does not serve is a refusal only when the
    runner accepts it`** (round 2, F-1), `it.each`. The website stand-in answers requests with
    the Studio `Host` with 400 `text/html` and the 2.6 page:
    - `refuse` (the default): `ok` false; the W-H failures name the host-filtering text;
    - `--foreign-host-400 accept`: `ok` true; both W-H probes are recorded as passed with status
      400; every W-R probe in the same run still got 404; the `rules:` line says
      `foreign-host-400=accept`, and the `note:` line names the undetected forward.

    **2 cases.**
17. **T-17 `the command exits 2 and sends nothing on a usage error`** (round 2, F-3). It runs
    `process.execPath deploy/exposure/exposure-test.mjs` with valid origins pointing at the
    stand-ins and `--routes` naming a file holding `[]`. The exit code is 2, standard error names
    the route file, and the stand-ins receive nothing. **1 case.**
18. **T-18 `the Studio host does not serve the forms, whichever way ISO-4's 404-or-405 ruling
    goes`** (round 2, the ISO-4 input), `it.each` over the Studio stand-in's answer to the two
    form paths:
    - contact answered 400 problem JSON `validation_failed`: `ok` false, S-5 fails;
    - apply answered 400 `text/html` with `data-code="invalid_form"`: `ok` false, S-5 fails;
    - both answered 405 with an empty body: `ok` true, both S-5 probes recorded as passed;
    - both answered 404 with an empty body: `ok` true, both S-5 probes recorded as passed.

    **4 cases.**
19. **G-1 `the allow-list gate drops a connection from an unlisted address without answering`.**
    - The gate runs with `--allow 127.0.0.2` in front of an HTTP stand-in.
    - A request from `127.0.0.1` gets no status line: the socket closes with zero bytes read.
    - The stand-in sees no connection.
20. **G-2 `the gate forwards a listed address, and every address when off`.** With `--allow
    127.0.0.1` and with `off`, the stand-in's 200 comes through.
21. **G-3 `the gate listens and forwards on loopback only`.** A non-loopback `--listen-address`,
    or a non-loopback target, throws at start.
22. **L-1 `the simulation gives each process only its own host and the end-to-end catalog`.**
    - It uses `vi.stubEnv` for `ConnectionStrings__Content`, `ConnectionStrings__PublicForms` and
      `ConnectionStrings__ContentAdmin`: workflow-style fake values naming `DigitalHubContent`,
      with `dh_public_forms` as the forms user. No user-secrets call is made.
    - The admin environment has `AllowedHosts=studio.localhost`,
      `ASPNETCORE_URLS=http://127.0.0.1:4265` and a `_E2e` catalog.
    - The public environment has `AllowedHosts=digitalhub.localhost`,
      `ASPNETCORE_URLS=http://127.0.0.1:4263`, `ForwardedHeaders__KnownProxies__0=127.0.0.1` and
      a `_E2e` catalog, and it passes `assertPublicApiEnv`.
    - There is no `Auth` key in the public environment.
    - `ArtifactsPath` is `artifacts/two-hosts` in both API environments.
    - **Round 2 (F-5):** the `studio` environment (used for the build and for `vite preview`) has
      `VITE_PUBLIC_SITE_URL=http://digitalhub.localhost:4261` and
      `DH_API_URL=http://127.0.0.1:4265`, and no key starting `ConnectionStrings__`.
23. **L-2 `the simulation refuses a catalog other than DigitalHubContent_E2e`.** When
    `ConnectionStrings__Content` names `DigitalHubContent_Test`, `simulationEnv` throws, and the
    message contains no connection-string text.
24. **L-3 `the launcher's reset names only DigitalHubContent_E2e`** (round 2, F-9).
    - `e2eResetSql("DigitalHubContent_E2e")` contains `DROP DATABASE [DigitalHubContent_E2e]` and
      `CREATE DATABASE [DigitalHubContent_E2e]`, and every bracketed name in it is
      `[DigitalHubContent_E2e]`.
    - `e2eResetSql("DigitalHubContent")`, `e2eResetSql("DigitalHubContent_Test")` and
      `e2eResetSql("DigitalHubContent_Studio")` each throw.
25. **L-4 `the launcher does not start without --reset-e2e`** (round 2, F-8).
    `parseLauncherArgs([])` throws, and its message says the simulation drops
    `DigitalHubContent_E2e` and must not run during an end-to-end run.
    `parseLauncherArgs(["--reset-e2e"])` and `parseLauncherArgs(["--reset-e2e", "--no-build"])`
    return the options; an unknown option throws.
26. **A-1 `the Studio's web.config has no IP restriction while O-13 is open`.**
    `studio/public/web.config` has no `ipSecurity`.
27. **A-2 `the allow-list templates hold placeholders only and deny without answering`.**
    - Both templates exist.
    - Neither contains an IPv4 or IPv6 literal, `0.0.0.0/0` or `::/0`.
    - Each placeholder is `<UPPER_CASE>`.
    - The IIS template has `allowUnlisted="false"` and `denyAction="AbortRequest"`.
    - The security group template allows port 443 only and names the build machine.

That makes **58 new Vitest cases**: T-1 1, T-2 5, T-3 2, T-4 1, T-5 1, T-6 3, T-7 1, T-8 2, T-9 1,
T-10 1, T-11 16, T-12 1, T-13 1, T-14 3, T-15 3, T-16 2, T-17 1, T-18 4, G-1 to G-3 3, L-1 to
L-4 4, A-1 and A-2 2. Of these, 57 exist from c1 and T-13 from c3.

**`api/tests/DigitalHub.Api.Tests/ExposureRouteListTests.cs`** (from c3; `[Collection("SqlServer")]`,
`ApiFactory`, `DigitalHubContent_Test`, Release).

- **X-1 `The_exposure_route_list_is_every_admin_endpoint`.**
  - From `EndpointDataSource`, it takes every `RouteEndpoint` × each `HttpMethodMetadata` method
    (`GET` when there is none). It sorts by template, then method.
  - It reads `deploy/exposure/admin-routes.json` from the repository root, found the way
    `InfrastructureParityTests.RepositoryRoot` finds it.
  - It asserts that the two lists are equal. On failure the message is the expected file text.
  - It also asserts the list is not empty and contains `api/v1/auth/login`.
  - It is **red** on c3 (no file) and green from c4.
  - It is a regression test for the script's input, not the GAP-23 gate (3.2).

### 5.2 Checks, with exact commands

**Studio** (`studio/`), on c1, c2, c3 and c4:

1. `npm ci`. Then (round 2, F-4: the rule is in `chunks/`, which round 1's `*.js` glob missed)
   `grep -rn 'endsWith(".localhost")' node_modules/vite/dist/node/`. This verifies 2.5: Vite's
   default allowed hosts admit `*.localhost`. Expected: at least one line in
   `node_modules/vite/dist/node/chunks/node.js` (line 16943 in Vite 8.3.5, per the reviewer's run
   on ISO-4's copy), containing `hostname.endsWith(".localhost")) return true;`. Quote the output.
   If it prints nothing, stop and report it to gate 1.
2. `npx tsc -b`: exit 0.
3. `npx vitest run test/exposure.test.ts`. The outcome is quoted per test, matching the 5.0 table.
4. On c2 and c4: `npm test`. The base count plus the new cases: **182 passed** (124 + 58) on c4,
   or **181** (124 + 57) on c2, where T-13 is not yet there. 124 is ISO-5's recorded
   `Tests 124 passed (124)` (`ISO-5/test-report.md:86`); if ISO-4's c4 changes the Studio Vitest
   count, c4's expected total is ISO-4's c4 count + 58, quoted. No other test changes.
5. `npm audit --audit-level=high`: unchanged from the base, since no dependency changed.

**API** (`api/`), on c3 and c4, after the rebase:

6. `dotnet build DigitalHub.slnx -c Release`: 0 errors, and the warning count equals ISO-4's c4.
7. `dotnet test tests/DigitalHub.Api.Tests/DigitalHub.Api.Tests.csproj -c Release --no-build --filter "FullyQualifiedName~ExposureRouteListTests" --logger "trx;LogFileName=iso6-x1.trx"`:
   red on c3 and green on c4. It runs only after the orchestrator confirms that no other session
   is writing `DigitalHubContent_Test`. Otherwise it is NOT RUN, and M-b covers it.
8. The full admin suite, on c4, under the same confirmation:
   `dotnet test tests/DigitalHub.Api.Tests/DigitalHub.Api.Tests.csproj -c Release --no-build --logger "trx;LogFileName=admin.trx"`.
   The expected total is ISO-4's c4 total + 1. That is **637** if ISO-4 lands as approved (C-6:
   636), with 0 failed. The public suite is unchanged.

**Local two-host run**, on c5. This needs the orchestrator's confirmation that no other session uses
`DigitalHubContent_E2e`, and that 4261-4266 are free
(`netstat -ano | grep -E ":426[1-6] .*LISTENING"` is empty). Without both, every check below is
NOT RUN, with the reason.

9. **R-1, start.** `node deploy/local-two-hosts/start.ts --reset-e2e`, run in the background by the developer,
   who records its PID. It is ready when it prints both entry URLs. Quote the stage lines. They
   hold no values.
   - If it stops at the "public forms grants" stage, the `dh_public_forms` login is missing (2.4).
     R-1 to R-8 are then NOT RUN, and the developer reports it as an owner step.
10. **R-2, the exposure test, inside.**

    ```
    node deploy/exposure/exposure-test.mjs --website http://digitalhub.localhost:4261 --website-connect 127.0.0.1:4261 --studio http://studio.localhost:4262 --studio-connect 127.0.0.1:4262 --closed http://127.0.0.1:4266
    ```

    The expected exit code is 0. Quote the `rules:` line (it must read `layout=separate
    website-405=strict studio-expect=answer`), the group lines, the `residual m-4` line and the
    summary. The `rules:` line must also read `foreign-host-400=refuse`, with no `note:` line.
    The probe count is R + 25 + 1 (the closed probe), where R is the number of entries in
    `admin-routes.json`. `implementation.md` labels each group as the 3.3 table does: W-H and W-E
    pass by construction here, S-E is recorded only, and `shared` and `accept` are not exercised
    locally.
11. **R-3, a negative control on the real stack.** The same command with the two entry points
    swapped:

    ```
    node deploy/exposure/exposure-test.mjs --website http://studio.localhost:4262 --website-connect 127.0.0.1:4262 --studio http://digitalhub.localhost:4261 --studio-connect 127.0.0.1:4261
    ```

    The expected exit code is 1. The W-R failures include `GET api/v1/auth/me` answered by the
    admin API (401 `unauthorized`). Quote the count of failed probes.
12. **R-4, curl spot checks** (curl resolves `*.localhost` itself, 2.3). Each runs
    `curl -s -o /dev/null -w "%{http_code} %{content_type}\n" ...` on one of these, with the
    expected status:

    | Request | Expected status |
    |---|---|
    | `http://digitalhub.localhost:4261/api/v1/settings` | 404 `text/html` |
    | `-X POST -H "Content-Type: application/json" -d "{}" http://digitalhub.localhost:4261/api/v1/public/contact` | 400 `application/problem+json` |
    | `http://studio.localhost:4262/api/v1/auth/me` | 401 |
    | `-H "Host: digitalhub.localhost" http://127.0.0.1:4262/api/v1/auth/me` | 400, ISO-4 host filtering behind the Studio entry |
    | `-X POST -H "Content-Type: application/json" -d "{}" http://studio.localhost:4262/api/v1/public/contact` | 401, anonymous (ISO-4 2.8; S-5 would also accept 404 or 405 with no form answer). Round 2 |

13. **R-5, the allow-list stand-in** (labelled as such in `implementation.md`).
    1. Run `node deploy/local-two-hosts/allow-list-gate.mjs --listen 4266 --target 4264 --allow 127.0.0.2`
       in the background.
    2. Run R-2's command with `--studio-connect 127.0.0.1:4266 --studio-expect blocked`, and
       without `--closed`. Expected exit 0.
    3. Run the same in `answer` mode. Expected exit 1: S-1 to S-5 get no answer.
    4. Restart the gate with `--allow 127.0.0.1`. `answer` mode then gives exit 0.
    5. Stop the gate.
14. **R-6, `--closed` catches a reachable public API.** Run R-2's command with
    `--closed http://127.0.0.1:4263`. Expected exit 1, on that probe only. This is what the Phase D
    check of the public API's binding would show if it were reachable.
15. **R-7, the full path works.** This writes only `_E2e`:
    - a valid contact is posted through `http://digitalhub.localhost:4261/api/v1/public/contact`,
      using curl and a marker name: expect 201;
    - the e2e admin signs in through `http://studio.localhost:4262/api/v1/auth/login`: expect 200;
    - `GET /api/v1/contact-requests?search=<marker>` with that token, through the Studio entry,
      gives `total` 1.

    The token is kept in a shell variable and never printed.
16. **R-8, stop.** The developer stops only the PIDs it started (the launcher's tree). Then
    `netstat` shows 4261-4266 free again.

**Website:** no source changes. The launcher's build writes only `website/out` in this worktree,
which is ignored by git. CI's `website` jobs cover it (M-c).

**End-to-end:** no changes to `studio/e2e`. It is not run locally; CI's `studio` job covers it
(M-a).

**Not run locally:** actionlint, gitleaks and Semgrep. The Security and Workflow lint workflows
cover them (M-d).

**The live run against real servers:** NOT RUN, and it cannot be run in part 1. It is ISO-6b,
Phase D.

### 5.3 Merge conditions (Pending CI, quoted on the pull request with run ids)

| Id | Job | Condition |
|---|---|---|
| M-a | `studio` | `npx tsc -b` passes; `npm test` gives 182 passed (the base after ISO-4 + 58); the e2e suite equals ISO-4's merged count (39 if ISO-4 lands as approved), 0 failed |
| M-b | `api` | Admin total = the base after ISO-4 + 1 (X-1), `failed="0"`; the public total is unchanged |
| M-c | `website`, `website-browser`, `section-compare` | Unchanged from the base after ISO-4 |
| M-d | Security, Workflow lint | Green; Semgrep `0 new`; gitleaks 0 new (the templates and the tests hold no secret) |
| M-e | Order (ISO-4 C-12) | ISO-4 is squash-merged as `<S>`, and its M-e (CI, Security and Workflow lint green on `rebuild/dotnet-platform`) is quoted with run ids. ISO-6 is then rebased with C-10's form, **with the upstream named** (round 2, F-6): `git rebase --onto <S> <ISO6_BASE> change/ISO-6`, where `<ISO6_BASE>` is the ISO-4 commit recorded in `implementation.md` at 5.0 step 3 (or as last updated before c6), quoted with its SHA. Not `fa0ecfb`, which would replay ISO-4's commits. `git log --oneline <S>..change/ISO-6` then lists only ISO-6's commits, quoted. ISO-6 merges on a different day |

### 5.4 G2 checklist (`docs/changes/README.md`)

| Checklist item | How ISO-6 part 1 meets it |
|---|---|
| Follow `docs/adr/0001-split-public-forms-api.md` | Point 5's allow-list is templated and kept OFF until O-13; point 5's "stops serving" is checked on the deployed Studio entry by S-5. Point 6 ("There is no route from the website's domain to the admin API") is what W-R, W-X, W-H and W-E check, with a strict 404 on W-R and W-X so that a forward refused only by the admin API's host filtering fails (round 2, F-1), and R-2 runs them on the simulation |
| ISO-1 changes no behaviour | Not this item. No product code changes here |
| The public API answers only the two form routes; a test proves every other path is 404 | `PublicRouteTests` is unchanged. F-3 and F-4 check it from outside, through the website |
| `dh_public_forms` cannot read users, roles, sessions or audit, or change content | `PublicFormsPermissionTests` is unchanged (M-b). The simulation runs the public API as that login (L-1) |
| ISO-4 merges only after ISO-5 | Holds. ISO-6 merges only after ISO-4 (M-e) |

## 6. Security impact

- **Routes, policies, product code:** none changed. No file under `api/src`, `website/src` or
  `studio/src` changes.
- **Data:**
  - The exposure test writes nothing: invalid form bodies, no credentials, no redirects (T-9,
    T-10).
  - The simulation resets and writes `DigitalHubContent_E2e` only, with `assertSafeCatalog` on
    every connection (L-1, L-2) and on the reset SQL, which names only `[DigitalHubContent_E2e]`
    (L-3). It does not start without `--reset-e2e` (L-4). It never touches `DigitalHubContent` or
    `_Studio`.
  - The simulation's `_E2e` data is disposable and shared with the end-to-end harness;
    `deploy/README.md` says so (3.3). The `_E2e`-for-the-owner's-viewing choice is for gate 1
    (section 9).
- **Secrets:**
  - The launcher reads connection strings through `env.ts`, from the user-secrets store, and
    never prints them. Errors name the stage only.
  - The exposure test holds none.
  - The templates hold placeholders only (A-2).
  - The only password used is the committed e2e test password.
- **Logins:** none new. The simulation runs the public API as `dh_public_forms` and the admin API
  as `dh_content_app`, as the e2e harness does.
- **Dependencies:** none. Node built-ins only, plus `vite preview` from the Studio's existing
  devDependencies. No lockfile changes.
- **Local exposure:** every simulation process binds to `127.0.0.1`. The gate refuses
  non-loopback addresses (G-3).
- **The allow-list stays OFF.** Nothing is applied. Until O-13, the Studio's protection is what
  ADR 0001 and ISO-4 give: host filtering, sign-in, rate limits and lockout.
- **ISO-4's 404-or-405 ruling** (the orchestrator's input, 2.6): no effect on the exposure
  test's results. The script is anonymous, so it never sees the signed-in 405; S-4 rejects a 405;
  S-5 accepts 401, 404 or 405 without a form answer on the form paths. Nothing in part 1 promises
  a status for the form paths on the Studio host other than "not a form answer".
- **Residuals named:**
  - m-4, empty `Host`: W-E judges it on the website, and S-E records it on the Studio;
  - W-H and W-E pass by construction on the simulation (3.3) and discriminate only in Phase D;
  - the gate is a stand-in, not a control;
  - every Phase D fact stays unproven until ISO-6b.

## 7. Migrations

None. No migration is added or changed. The launcher applies the **existing** migrations to
`DigitalHubContent_E2e` in the same way `studio/e2e/start-api.ts` does before every end-to-end
run. Nothing is applied to any other catalog.

## 8. Rollback

- Revert the ISO-6 pull request. Nothing is deployed or applied, and no schema or data change
  outlives the revert (`_E2e` is reset on every run).
- Once ISO-6 has merged, if ISO-4 must be reverted, ISO-6 is reverted first or in the same step,
  since its runbook section sits on ISO-4's (ISO-4 C-10).

## 9. Owner decisions needed

**None new.** O-13 stays open, as the owner left it. Part 1 assumes no answer: the allow-list is
OFF, and ISO-6b needs O-13.

These are **owner steps, not decisions**. None is needed for part 1's evidence:

- **O-step 1 (optional).** Look at the simulation in a browser:
  - `http://studio.localhost:4262`, signed in as `e2e-admin@digitalhub.test`;
  - `http://digitalhub.localhost:4261/contact`.
- **O-step 2 (only if the browser cannot find those names).** Add two hosts-file lines:
  `127.0.0.1 studio.localhost` and `127.0.0.1 digitalhub.localhost`. This is a system change the
  owner makes. No agent makes it, and the agent's runs do not need it (2.3).
- **O-step 3 (only if R-1 reports it).** Create the `dh_public_forms` server login locally
  (`docs/security-deployment.md:43-44`). Its password is a secret, so the owner does this.
- **For ISO-6b:** prepare the two servers, decide D1 (the host names), and answer O-13 (and O-10
  for staging).

Proposed follow-ups, not asked: **F-ISO6-1** (`AllowEmptyHosts` off, if W-E or C ever fails) and
**F-ISO6-2** (share the `_E2e` reset). F-ISO4-1 is carried into the runbook, still open.

**For gate 1 (tech lead), not owner decisions** (round 2). These are rulings on how the standards
apply, which the reviewer asked to be put to the tech lead. The plan does not answer them for the
tech lead, and no owner answer is assumed. If the tech lead finds that either needs the owner,
the verdict is BLOCKED ON OWNER and the item is named there.

- **TL-1 (F-8). `DigitalHubContent_E2e` for the owner's optional viewing (O-step 1).**
  `AGENTS.md` names `DigitalHubContent_Studio` for manual review. The plan uses `_E2e`, for the
  reasons in 3.3, with the safeguards there (`--reset-e2e`, the `deploy/README.md` warnings, the
  disposable-data statement). The question: is this an acceptable reading of the database rules
  for a simulation that must reset its own catalog, or does O-step 1 need the owner's word or a
  `_Studio` set-up first? The agent's evidence (R-1 to R-8) runs under the end-to-end rule and
  does not depend on the answer.
- **TL-2 (F-11). The report week for X-1.** Does `ENGINEERING_STANDARDS.md` section 3's report
  week for a new gate apply to X-1? The plan's position and the alternative
  (`EXPOSURE_ROUTES_BLOCKING_FROM`) are in 3.2. Its effect on G3 changes is stated there.
- **TL-3 (F-1, F-2). The two opt-in relaxations.** Both are off by default and printed when on.
  `--website-405 accept` departs from GAP-37's "returns 404" for a non-`GET` probe that gets the
  website's own non-empty HTML 405. `--foreign-host-400 accept` departs from the reviewer's F-1
  condition on W-H and W-E, with the residual stated in 3.1 (a `Host`-dropping forward from
  another site on the website's address). The question: are these acceptable as options that
  ISO-6b may use only with the reason quoted in its record and its own gate 1, or should either
  be removed, so that ISO-6b must stop and come back if the live server answers that way?

## 10. Risks

| Risk | Effect | How the plan catches it |
|---|---|---|
| ISO-4's c4 is late | c3 to c6 and the local runs wait | 5.0 step 3. The developer stops and reports, and works around nothing |
| ISO-4's developer uses `_E2e` at the same time | One run drops the other's catalog | Orchestrator confirmation before R-1. Different ports (4261-4266 against 4291-4294) |
| Application Control blocks the Release binaries | The simulation cannot start | R-1 fails at its stage line; R-1 to R-8 are recorded NOT RUN. The unit tests (CI) and the Phase D run still stand |
| `vite preview` does not proxy `/api` | S-2 and S-3 fail locally | R-2 shows it. The developer reports it, then uses the dev server (`npx vite --host 127.0.0.1 --port 4264 --strictPort`, as in the e2e harness) and records the switch |
| Vite refuses the `*.localhost` host | S-1 gets 403 | 5.2 check 1 before any run |
| The owner's browser does not resolve `*.localhost` | O-step 1 fails | O-step 2; the agent's evidence does not depend on it |
| The exposure test passes vacuously | A false "safe" in Phase D | Positive controls F-1 to F-4, S-1 to S-3 and S-5; W-R and W-X need a 404; an empty or bad route list is exit 2 (T-11, T-17); R-3, R-5 and R-6 are negative controls on the real stack; T-2 to T-8, T-10, T-14, T-15 and T-18 on stand-ins |
| The website forwards admin routes and only the admin API's host filtering refuses them (F-1) | One barrier left where ADR 0001 point 6 wants two, and a false "safe" | W-R and W-X accept only 404 (or the opt-in non-empty HTML 405); any 400 fails, and the host-filtering text is named in the reason. T-2 case 4 |
| The website server refuses a foreign or empty `Host` with HTTP.sys's 400 (not verified) | W-H and W-E fail under the default although nothing leaks | The runner may state `--foreign-host-400 accept` (T-16), which prints the residual it leaves; TL-3 for gate 1. Without it, ISO-6b stops and comes back through review |
| Phase D shares one IIS server for both sites | W-H would fail by design under `separate` | The runner states `--layout shared`, which T-15 tests now; the output prints it. No script edit in ISO-6b (3.1) |
| On IIS, the website answers `PUT`, `PATCH` or `DELETE` on a missing path with 405, not 404 (not verified) | W-R fails under `strict` although nothing leaks | The runner may state `--website-405 accept`, which accepts only a non-empty HTML 405 for a non-`GET` probe; an empty 405 (the admin API's routing shape) still fails (T-2 case 5, T-14). The departure from GAP-37 is printed and must be explained in ISO-6b's record. Any other unforeseen shape fails closed and goes through review (3.1) |
| ISO-4's ruling on the removed form paths changes (for example F-ISO4-2 turns the 405 into 404) | The Studio-host expectations could go stale | None depends on it: the script is anonymous (401), S-4 rejects 405 because host filtering answers first, and S-5 accepts 401, 404 or 405 without a form answer (T-18 cases 3 and 4). The developer re-reads ISO-4's approved plan before c3 and reports any change in its anonymous answer |
| The owner starts the simulation during an end-to-end run | One drops the other's `_E2e` | `--reset-e2e` is required (L-4); `deploy/README.md` and the usage text warn; TL-1 for gate 1 |
| X-1 blocks a G3 change that adds an admin route | That change must also regenerate `admin-routes.json` | Stated in 3.2; X-1's message prints the file text; TL-2 for gate 1 |
| A live run trips a rate limit | F-1 gets 429 | F-1 accepts `rate_limited` as a public API answer; the runbook states the cost |
| The route list drifts | A new admin route is not probed | X-1 fails CI on any difference |
| Overlap with GAP-23 | Two route lists | 3.2 and 4.2 hand GAP-23 the choice |
| ISO-6 edits the deploy doc in parallel with ISO-4 | A merge conflict, against `AGENTS.md` "Parallel changes must change different files" | c6 is last, after the rebase onto c4 (C-11), and waits for ISO-4's gate 2 or merge; the `git diff --name-only <ISO6_BASE>` check is run again before c6, and a change in ISO-4's copy of the file is a stop (5.0 step 4) |
| The "no listener" port is taken between closing it and the probe | T-5, T-6 case 1 or T-8 case 1 sees a listener | Ports come from port 0, so the window is one ephemeral port for milliseconds; a failure there is reported, not retried silently |
| The `dh_public_forms` login does not exist locally (2.4, not verified) | R-1 stops at its grant stage | R-1 to R-8 are NOT RUN with that reason. Creating the login is an owner step (`docs/security-deployment.md:43-44`; its password is a secret) |
| A secret printed by the launcher | Leak | It reuses `env.ts`'s no-print pattern; errors name stages; L-2 asserts no connection-string text in the error |

## 11. Coverage table

| Item | Source | Status | Evidence |
|---|---|---|---|
| The exposure test takes the website and Studio host names and base URLs as parameters, and runs against real servers as committed: the layout (`--layout`) and the website's 405 (`--website-405`) are runner-stated, printed and tested options (T-14, T-15); any other unforeseen answer fails closed and goes through review in ISO-6b, not a script edit (3.1) | Owner answer 3; ISO-6 brief item 1; plan review F-2 | Planned | |
| Through the website's domain, W-R and W-X need 404 as GAP-37 says; a forward refused only by the admin API's host filtering fails (T-2 case 4); the 405 option needs the website's positive shape (T-2 case 5, T-14); W-H and W-E refuse any 400 by default, and the `--foreign-host-400 accept` option prints its residual (T-16) | GAP-37 Done when; ADR 0001 point 6; plan review F-1 | Planned | |
| An empty, missing or malformed route list is a usage error, exit 2, before any request (T-11, T-17) | P-5; plan review F-3 | Planned | |
| The Studio host does not serve the two forms (S-5), robust to ISO-4's 404-or-405 ruling (T-18) | ADR 0001 point 5; the orchestrator's ISO-4 input (2.6) | Planned | |
| Through the website's domain every admin route and the extra paths are refused (W-R, W-X), on the simulation | GAP-37 Done when; refinement plan line 217, "only the two forms answer" | Planned | |
| Through the website's domain the two forms answer, and only they do (F-1 to F-4), on the simulation | Refinement plan line 217 | Planned | |
| The Studio host still answers, and the admin API answers there (S-1, S-2), on the simulation | GAP-37 Done when | Planned | |
| The admin API refuses the website's host behind the Studio entry (S-4); a wrong deploy value shows (ISO-4 residual; ISO-5 R2-F1) | ISO-4 approval "Risk"; ISO-5 R2-F1 | Planned | |
| Empty-`Host` requests: judged on the website (W-E), recorded on the Studio (S-E) | ISO-4 C-7, m-4 | Planned | |
| The build machine's route is reachable from inside the list (S-3); runbook step 3(b) | Refinement plan line 217, "with the build machine on it"; O-13 row | Planned (the live part moves to ISO-6b, Phase D) | |
| The public API's own address is not reachable (`--closed`, probe C) | ISO-5 plan line 463 | Planned (local negative control R-6; the live check moves to ISO-6b) | |
| "From outside the list, the Studio host does not answer": the probe (B) and the gate stand-in demonstration (R-5) | Refinement plan line 217 | Planned. The probe and the stand-in only; the proof moves to ISO-6b, Phase D | |
| The exposure test is not vacuous and writes nothing (T-1 to T-12, T-14 to T-18; R-3, R-6) | This plan 3.1 | Planned | |
| The admin route list is complete and guarded against drift (X-1, T-13) | This plan 3.2; GAP-23 hand-off | Planned | |
| The local two-host simulation: website, public API, Studio and admin API as two hosts on 4261-4266, on `_E2e`, with no system change (R-1, R-4, R-7, L-1 to L-4); which groups discriminate locally is labelled (3.3); the `_E2e` ownership warnings are in `deploy/README.md` | Owner answer 2; ISO-6 brief item 2; plan review F-5, F-8, F-9 | Planned | |
| The allow-list is configuration that is OFF until O-13, with the build machine, and no invented address (A-1, A-2) | Owner answer 3; ADR 0001 point 5; ISO-6 brief item 3 | Planned | |
| Runbook steps in `docs/security-deployment.md`, written after ISO-4's c4 and the rebase | Owner answer 3; ISO-4 C-11 | Planned | |
| ISO-5's seven Phase D checks are runbook rows | ISO-5 `delivery-approval.md`, "Phase D checks (ISO-6)" | Planned (the rows now; the checks move to ISO-6b) | |
| O-a: the real `PUBLIC_FORMS_API_URL` is a runbook value row | ISO-5 O-a | Planned (the value moves to the Phase D checklist) | |
| F-ISO4-1 is carried into the runbook, open | ISO-4 plan 9 | Planned (the decision moves to Phase D) | |
| ISO-4 C-10, C-11 and C-12: rebase, edit order, merge order, rollback order | ISO-4 `plan-approval.md` | Planned | |
| Studio Vitest 182 (124 + 58); admin suite +1; nothing else changes | 5.2, 5.3 | Planned | |
| The live run against the real servers: inside, build machine, outside | Refinement plan line 217; owner answer 3 ("Mark the live run as open for Phase D") | Moved: ISO-6b, Phase D | |
| O-13: allow-list on, or the "only barrier" text recorded | `ENGINEERING_STANDARDS.md` O-13 | Moved: owner decision, open; applied in ISO-6b | |
| GAP-37 and ISO-6 closed | Refinement plan lines 113 and 217 | Moved: ISO-6b, Phase D | |

## 12. Revision log

| Round | Point raised | Answer |
|---|---|---|
| 1 | None: first version | — |
| 2 | **F-1 (Major).** The refusal rule "400 or 404, not JSON, no `code`" passes the admin API's host-filtering 400, so a website that forwards admin routes passes; looser than GAP-37's 404 | **Accepted for W-R and W-X; for W-H and W-E, accepted by default, with one opt-in departure put to the tech lead (TL-3).** 2.6 quotes the host-filtering text from the installed 10.0.12 framework. 3.1 splits the rule. W-R and W-X (the website's own `Host`, "through the website's domain") accept **only 404**, as GAP-37 says; any 400 fails, and one carrying `Bad Request - Invalid Hostname` is named as the admin API's answer. No W-R or W-X probe expects a 400 on purpose, so none is listed as an exception; 2.6 walks every W-X path through `serve-built.mjs` and the proxy model to show each gets 404 locally. W-H and W-E (a foreign or no `Host`) also refuse any 400 by default. Because a website server may itself refuse a host it does not serve (HTTP.sys, not verified), the runner may state `--foreign-host-400 accept`; the output then prints the residual (a `Host`-dropping forward from another site on the website's address is not detected), and TL-3 asks the tech lead whether that option should exist. New T-2 case 4 (the host-filtering 400 fails W-R) and T-16 (W-H's 400 fails under the default and passes only under `accept`, with the note) |
| 2 | **F-2 (Major).** Coverage row 1 says "runs unchanged" while two risk rows leave W-H and the IIS 405 to be settled in part 2 | **Accepted, first option.** Two runner-stated options with strict defaults, printed on a `rules:` line and tested now: `--layout separate\|shared` (W-H may also get the Studio's own answer under `shared`; T-15) and `--website-405 strict\|accept` (a 405 is a refusal only for a non-`GET` probe with a non-empty `text/html` body, no JSON and no `code`; T-14). The reviewer's example rule ("fails on any JSON or `code` body") is rejected in 3.1 because it passes by absence and would pass the admin API's empty routing 405 (ISO-4 2.8); T-2 case 5 shows that 405 fails even under `accept`. With `accept` the output notes the departure from GAP-37, and ISO-6b must explain it. A third option, `--foreign-host-400 refuse|accept` (F-1 row; T-16), covers the website server's answer to a host it does not serve the same way. 3.1 states what "as committed" covers: an unforeseen answer fails closed and goes through review, not a script edit. The two deferring risk rows are replaced; coverage row 1 is reworded |
| 2 | **F-3 (Major).** An empty or unreadable route list passes vacuously | **Accepted.** `parseArgs` reads and checks the route list before any request: missing or unreadable, not JSON, not an array, empty, an entry without string `method` and `template`, a method outside the five, a leading `/` are usage errors, exit 2 (3.1). T-11 gains seven route-list cases and two option-value cases (6 to 15); new T-17 runs the command and asserts exit 2 with nothing sent. Totals updated: 58 cases, 182 and 181 |
| 2 | **F-4 (Minor).** The Vite check's glob misses `chunks/`, giving a false stop | **Accepted.** 5.2 check 1 is now `grep -rn 'endsWith(".localhost")' node_modules/vite/dist/node/`, with the expected line in `chunks/node.js` (16943 in 8.3.5) quoted from the reviewer's run; 2.5 updated |
| 2 | **F-5 (Minor).** `vite preview` needs `VITE_PUBLIC_SITE_URL` too | **Accepted.** 2.5 cites `vite.config.ts:19`. 3.3 step 4 states the preview environment in full (`VITE_PUBLIC_SITE_URL`, `DH_API_URL`, no connection string), returned by `simulationEnv` as `studio` and used for the build as well; L-1 asserts it; the 4264 row updated |
| 2 | **F-6 (Minor).** The C-10 rebase names the wrong upstream after the local rebase | **Accepted.** 5.0 step 3 records `ISO6_BASE` (`git merge-base change/ISO-6 change/ISO-4`) with its SHA in `implementation.md`, updated on any later rebase. M-e is `git rebase --onto <S> <ISO6_BASE> change/ISO-6`, says why not `fa0ecfb`, and quotes `git log --oneline <S>..change/ISO-6`. The `fa0ecfb` form stays only for the case where ISO-4 merged before step 3 |
| 2 | **F-7 (Minor).** c6 may edit `docs/security-deployment.md` while ISO-4's loops still can | **Accepted, both.** c6 waits for ISO-4's gate 2 (`Verdict: APPROVED`) or its merge, and the `git diff --name-only <ISO6_BASE>` check is run again before c6: a change in ISO-4's copy of that file is a stop; other changes mean a rebase, a new `ISO6_BASE` and re-running checks 2-4 and 6-8 (5.0 step 4; risk row) |
| 2 | **F-8 (Minor).** Fidelity list omits `Development`; W-H and W-E cannot fail locally; `_E2e` for the owner's use | **Accepted.** `Development` added to the fidelity gaps. 3.3 has a table of which groups discriminate locally, which pass by construction (W-H, W-E), which are recorded only (S-E) or stand-in only (B), and which options are not exercised locally; `implementation.md` labels R-2's groups that way. `deploy/README.md` states that the simulation resets and owns `_E2e`, must not run during any end-to-end run, and holds disposable data; the launcher also refuses to start without `--reset-e2e` (L-4). The `_E2e`-for-owner-viewing choice is recorded against the `_Studio` rule for the tech lead as TL-1 (section 9), without calling it "not an exception" |
| 2 | **F-9 (Minor).** The reason for copying the reset is wrong at c5; a second `DROP DATABASE` path is untested | **Accepted, both.** The rejected-alternative reason is corrected: `start-api.ts` is not in ISO-4's 4.1 and `start.ts` is written after the rebase; the reason is that sharing the reset changes the end-to-end harness, which is out of scope (F-ISO6-2). The SQL is built by the pure `e2eResetSql(catalog)`, which runs `assertSafeCatalog` and accepts only `DigitalHubContent_E2e`, called immediately before the batch; new L-3 asserts it names only `[DigitalHubContent_E2e]` and throws for `DigitalHubContent`, `_Test` and `_Studio` |
| 2 | **F-10 (Minor).** Fixed ports 4271-4279 against open #89's direction | **Accepted.** Stand-ins listen on port 0 and pass the port through `--*-connect`; the gate's `startGate` returns its bound port; the "no listener" port is one obtained and closed by the test (5.1). 2.4 and the risk table updated |
| 2 | **F-11 (Minor).** X-1 is a blocking drift check landed ahead of GAP-23 | **Accepted.** 3.2 says X-1 is a regression test for the script's input, not the GAP-23 gate, and names its effect on G3 changes (regenerate `admin-routes.json` in the same pull request). Whether section 3's report week applies is put to the tech lead as TL-2, with the `EXPOSURE_ROUTES_BLOCKING_FROM` alternative |
| 2 | **F-12 (Minor).** Part 2 has no change id | **Accepted.** Part 2 is **ISO-6b**, folder `docs/changes/ISO-6b/`, named in sections 1, 4.2 and 11 and used throughout |
| 2 | **Orchestrator's input from ISO-4** (`2028bb2`; its round 2 plan, uncommitted, under review): a signed-in POST to `/api/v1/public/contact` or `/apply` on the admin API gets 405 with an empty body, not 404; GET 404; anonymous 401. Make the Studio-host expectations robust | **No existing expectation depended on it**, shown probe by probe in 2.6: the script is anonymous (T-9), so it never sees the signed-in 405; S-2 and S-3 are anonymous GETs on real routes; S-4 is answered by host filtering before routing and does **not** accept 405 (a 405 would mean the host check did not run). Added **S-5**, the form paths on the Studio host, anonymous: passes on 401 (ISO-4's anonymous answer), 404 or 405 with no form answer; fails on any form answer. T-18 covers both 404 and 405, so either ruling passes. R-4 gains the anonymous Studio-host contact row (401), and neither R-7 nor the runbook promises a status for the form paths on the Studio host. ISO-4's files were re-read at the end of this round (header): its round 2 is approved at plan review and gate 1 (uncommitted), with 404 or 405, and F-ISO4-2 proposed; a later change in the ruling, F-ISO4-2 included, is a risk row and S-5 passes either way |
| 2 | Stale text not named by a finding | Header and section 2.4 updated: ISO-4 is at `2028bb2` with c1, c2a, c2b and c3, its order is now c1, c2a, c2b, c3, c3b, c4, and "ISO-4's c4" still means its last commit (the doc edit). c5's local runs are checks 9 to 16 (round 1 said 6 to 13) |

Status: Ready for plan review, round 2. This is the first return of the two allowed. No owner
decision is needed: O-13 stays open, as the owner left it, and the live run is open for Phase D
(ISO-6b). Three rulings are put to gate 1 (TL-1 to TL-3), not to the owner.
