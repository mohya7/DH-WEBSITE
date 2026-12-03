# ISO-6 implementation, part 1: c1 to c6

- Change: ISO-6 part 1. Branch `change/ISO-6`, worktree `D:\work\DigitalHub\dh-platform-claude-iso-6`.
- Developer, 3 December 2026.
- Plan: `plan.md` round 2, `plan-review.md` (round 2 `Verdict: APPROVED`), `plan-approval.md`
  (`Verdict: APPROVED`, conditions C-1 to C-12, Minors R2-F1 to R2-F5 folded in as ruled).
- **Run 1** (sections "Commits" to "Other checks, not in the plan"): c1 and c2 only, as the
  orchestrator directed, while ISO-4 was in independent testing. No database was used.
- **Run 2** (from "Run 2" below), on the orchestrator's go-ahead:
  - **Work:** the C-11 watch, the rebase onto `change/ISO-4` (first `d679abc`, then `b521398`),
    c3, c4, c5 with R-1 to R-8, and c6.
  - **One-writer clearance (C-6):** the orchestrator confirmed that this run alone could write
    `DigitalHubContent_Test` and `DigitalHubContent_E2e`, and that ports 4261-4266 were free.
    `iso5-l0.sh` printed `L0: CLEAR` before each database run.
  - **ISO-4's gate 2:** `Verdict: APPROVED`, which allowed c6 (C-1.5). ISO-4's follow-up
    F-ISO4-3 is folded into c6.
- **The SHAs in run 1's sections are from before the rebase.** The table under "Run 2: rebase and
  ISO6_BASE" maps them to the rebased commits.

## Commits

| Commit | Plan step | SHA | Subject |
|---|---|---|---|
| Records | C-1.1 | `7e22fde` | ISO-6: Plan (already on the branch before this run) |
| c1 (red) | 5.0 step 2 | `7755c18` | ISO-6: Add failing tests for the exposure test, the gate and the simulation settings |
| c2 | 5.0 step 2 | `02f6fe8` | ISO-6: Add the exposure test, the allow-list gate stand-in and the simulation settings |
| c2, fix | 5.0 step 2 | `af556f3` | ISO-6: Make --timeout-ms cover connecting, not only an idle socket (see "Found after c2") |
| Record | — | `9fcab23`, and the commit that adds this update | ISO-6: Record c1 and c2, and the pause before c3 |

Each commit staged exact paths (B-5), has the `ISO-6:` prefix, a body that says why, and the
attribution trailer. Nothing is pushed.

Scope diff so far (C-1.7; there is no `ISO6_BASE` yet, because there has been no rebase):

```
$ git diff --name-only 7e22fde..02f6fe8
deploy/allow-list/studio-ipsecurity.config.template
deploy/allow-list/studio-security-group.template.json
deploy/exposure/exposure-test.d.mts
deploy/exposure/exposure-test.mjs
deploy/local-two-hosts/allow-list-gate.d.mts
deploy/local-two-hosts/allow-list-gate.mjs
deploy/local-two-hosts/sim-env.ts
studio/test/exposure.test.ts
studio/tsconfig.node.json
$ git diff --stat 7e22fde..02f6fe8 | tail -1
 9 files changed, 1590 insertions(+), 1 deletion(-)
```

`af556f3` changes only `deploy/exposure/exposure-test.mjs`; the record commits add only
`docs/changes/ISO-6/implementation.md`.

No file under `api/src`, `website/`, `studio/src`, `studio/e2e`, `.github`, and no lockfile or
migration changed (C-12). `studio/e2e/env.ts` is imported by `sim-env.ts` and not edited.

## 5.0 step 1, before any commit (C-1.2, C-11)

```
$ git fetch origin                                   (exit 0)
$ git log --oneline -1 change/ISO-4                  (exit 0)
d679abc ISO-4: Record round 2: c3b, the c2b red run and c4
$ git diff --name-only fa0ecfb change/ISO-4          (exit 0; 35 files)
api/README.md
api/src/DigitalHub.Api/Content/ContentFormsData.cs
api/src/DigitalHub.Api/Controllers/PublicApplyController.cs
api/src/DigitalHub.Api/Controllers/PublicContactController.cs
api/src/DigitalHub.Api/DigitalHub.Api.csproj
api/src/DigitalHub.Api/Infrastructure/AllowedHostsSetting.cs
api/src/DigitalHub.Api/Infrastructure/ExceptionShieldMiddleware.cs
api/src/DigitalHub.Api/Infrastructure/RequestBodyLimit.cs
api/src/DigitalHub.Api/Program.cs
api/src/DigitalHub.Api/appsettings.Development.json
api/src/DigitalHub.Api/appsettings.json
api/src/DigitalHub.PublicApi/Infrastructure/AllowedHostsSetting.cs
api/src/DigitalHub.PublicApi/Infrastructure/DeploymentSettings.cs
api/tests/DigitalHub.Api.Tests/AbortedRequestTests.cs
api/tests/DigitalHub.Api.Tests/AdminForwardedHeadersTests.cs
api/tests/DigitalHub.Api.Tests/AdminHostTests.cs
api/tests/DigitalHub.Api.Tests/AllowedHostsSettingTests.cs
api/tests/DigitalHub.Api.Tests/ApiFactory.cs
api/tests/DigitalHub.Api.Tests/BuildContentTests.cs
api/tests/DigitalHub.Api.Tests/CareersTests.cs
api/tests/DigitalHub.Api.Tests/ContactInboxTests.cs
api/tests/DigitalHub.Api.Tests/PublicContactTests.cs
api/tests/DigitalHub.Api.Tests/RateLimitLogTests.cs
api/tests/DigitalHub.Api.Tests/RequestBodyLimitTests.cs
api/tests/DigitalHub.PublicApi.Tests/InfrastructureParityTests.cs
docs/changes/ISO-4/implementation.md
docs/changes/ISO-4/plan-approval.md
docs/changes/ISO-4/plan-review.md
docs/changes/ISO-4/plan.md
docs/security-deployment.md
studio/e2e/admin-host.spec.ts
studio/e2e/env.ts
studio/e2e/paging.spec.ts
studio/e2e/studio.spec.ts
website/test/no-hiring-system.test.ts
```

The only file in ISO-6's 4.1 is `docs/security-deployment.md`, which is c6's and waits for ISO-4's
gate 2 (C-1.5). `studio/e2e/env.ts` is ISO-4's and is only imported here (gate 1 checked the
exports at `d679abc`).

`gh pr list --state open --json number,files` (exit 0), summarised by pull request (record folders
shortened to `*`); the full file lists hold no 4.1 path:

```
#90: docs/changes/GAP-11b/*, website/scripts/check-output.ts, website/src/design/DesignHeadItems.tsx,
     website/src/design/sets.ts, website/test/design.test.ts, website/test/output.test.ts
#89: .github/security/gate.test.mjs, .github/security/run-npm-audit.expected.sh,
     .github/security/run-npm-audit.sh, docs/changes/GAP-LOCAL-PORTS/*, website/scripts/check-csp.ts,
     website/test/free-ports.test.ts, website/test/free-ports.ts,
     website/test/screenshot-parity-browser.test.ts
#88: docs/changes/D-001-triage/*, website/test/screenshot-parity.test.ts,
     website/tools/screenshot-parity/diff.mjs
#60: studio/e2e/redirects.spec.ts
```

```
$ git branch -a | grep -i "gap-23\|route"
  remotes/origin/change/GAP-REACT-ROUTER
```

No open pull request touches a 4.1 file, and there is no GAP-23 branch (C-11). The C-11 watch is
to be run again before c3 and before c6.

## What changed, by file (plan 4.1)

| File | Commit | What |
|---|---|---|
| `studio/test/exposure.test.ts` (new) | c1 | 57 Vitest cases: T-1 to T-12, T-14 to T-18, G-1 to G-3, L-1 to L-4, A-1, A-2 (5.1). T-13 comes at c3. Stand-ins are `node:http` on `127.0.0.1` port 0, reached through `--website-connect` and `--studio-connect`; the "no listener" port is one obtained on port 0 and closed; each test writes its own route list to a temporary folder; every server and folder is removed in `afterEach` |
| `studio/tsconfig.node.json` | c1 | `include` gains `../deploy/**/*.ts` and `../deploy/**/*.d.mts` (2.5). No other setting changed |
| `deploy/exposure/exposure-test.d.mts` (new) | c1 | The final types for `parseArgs`, `runExposure` and `fillTemplate` (C-5.1) |
| `deploy/local-two-hosts/allow-list-gate.d.mts` (new) | c1 | The final types for `startGate({ listenPort, targetPort, allow, listenHost, targetHost })` (C-5.1, C-5.2) |
| `deploy/exposure/exposure-test.mjs` (new) | c1 stub, c2 | 3.1. Stub at c1: `parseArgs` returns `{}`, `runExposure` returns `{ ok: true, probes: [], residuals: [], output: [] }`, `fillTemplate` returns `""`; run directly it exits 0 and prints nothing. At c2, the implementation below |
| `deploy/local-two-hosts/allow-list-gate.mjs` (new) | c1 stub, c2 | 3.3. Stub at c1: binds `127.0.0.1` whatever `listenHost` it is given, holds each connection and forwards nothing (C-5.2). At c2, the gate below |
| `deploy/local-two-hosts/sim-env.ts` (new) | c1 stub, c2 | 3.3. Stub at c1: `simulationEnv` returns `{}`, `e2eResetSql` returns `""`, `parseLauncherArgs` returns `{}`. At c2, the implementation below |
| `deploy/allow-list/studio-ipsecurity.config.template` (new) | c2 | 3.4: a `<location path="<STUDIO_SITE_NAME>">` block, `<ipSecurity allowUnlisted="false" denyAction="AbortRequest">`, three `allowed="true"` lines (office, VPN, build machine), and the comment on the role service, server-level apply and load balancers |
| `deploy/allow-list/studio-security-group.template.json` (new) | c2 | 3.4: `--cli-input-json` for `<STUDIO_SECURITY_GROUP_ID>`, TCP 443 only, from `<OFFICE_CIDR>`, `<VPN_CIDR>` and `<BUILD_MACHINE_ADDRESS>/32`, each with a description |

Not yet written (later commits, after the rebase): `deploy/exposure/admin-routes.json` and
`ExposureRouteListTests.cs` (c3, c4), `deploy/local-two-hosts/start.ts` and `deploy/README.md`
(c5), `docs/security-deployment.md` (c6).

### `exposure-test.mjs` at c2, against plan 3.1

- **Options and usage errors.** `--website`, `--studio` (required), `--website-connect`,
  `--studio-connect`, `--studio-expect answer|blocked`, `--layout separate|shared`,
  `--website-405 strict|accept`, `--foreign-host-400 refuse|accept`, `--closed` (repeatable),
  `--routes`, `--timeout-ms` (default 5000, a wall-clock limit per probe from before connecting,
  since `af556f3`). Every rule in 3.1's list throws a usage error before
  anything is sent, the route list included (missing or unreadable, not JSON, not an array, empty,
  an entry without string `method` and `template`, a method outside the five, a leading `/`). A
  route-list message names the file and the rule, and no entry text beyond the method or template.
  Run directly, a usage error prints to standard error and exits 2. Two details the plan leaves
  open, chosen to fail closed: an option given twice, and an option with no value, are usage
  errors too.
- **Sending.** Each probe is sent as written: `http.request` with the raw `path` (so `//api/...`
  and `..%2F` go out unchanged), the entry's `Host` (with its port when not the scheme's default),
  SNI from the host name for `https`, `agent: false`, and no redirect followed. `--*-connect`
  replaces only the address connected to. `POST`, `PUT` and `PATCH` carry `{}` as JSON; `GET` and
  `DELETE` carry no body. No `Authorization`, `Cookie` or `X-Build-Token` is ever set. W-E and S-E
  use a raw `HTTP/1.0` request with no `Host` (TLS with SNI for `https`). Probes are sent one at a
  time. At most 64 KiB of a body is kept and at most 200 characters printed, with control
  characters escaped so an answer cannot forge an output line.
- **Judging,** as the 3.1 rules and table say:
  - W-R and W-X pass only on 404, not JSON, no `"code"`; with `--website-405 accept`, also a
    non-empty `text/html` 405 with no JSON and no `code` for a non-`GET` probe. An empty-body 405
    fails as "the shape of the admin API's routing 405 (ISO-4 2.8)". **C-4:** any 400 fails with a
    reason that says "possible forward", and that names the admin API's host-filtering answer when
    the body carries `Bad Request - Invalid Hostname`.
  - W-H and W-E pass on no answer, or 404 not JSON and no `code`; with `--foreign-host-400 accept`,
    also a 400 not JSON and no `code`. Under `--layout shared` (answer mode), W-H also passes when
    its answer is the same 401-JSON class as the Studio entry's answer to the same request in the
    run (S-2 or S-3). A 400 carrying the host-filtering text is named as such.
  - F-1: 400 `validation_failed` or 429 `rate_limited` problem JSON. F-2: 400 `text/html` with
    `data-code="invalid_form"`. F-3 and F-4: 404 `not_found` problem JSON.
  - S-1: 200 `text/html`. S-2: 401 `unauthorized`. S-3: 401 problem JSON, with no particular `code`
    required (the build route answers with `Problem(...)`, `BuildContentController.cs:31-32`). S-4: 400, 404 or 421,
    never the admin 401, never 405. S-5: the admin 401, or 404 or 405 with no form answer.
  - S-E is recorded, not judged: `residual m-4: <status or no answer>`. B and C pass only on no
    answer; any status fails, 403 included.
- **Output:** the `rules:` line, a `note:` line for each `accept`, one line per group, one `FAIL`
  line per failed probe (method, raw path, `Host`, status, content type, reason, body start), the
  `residual m-4` line, then `exposure: <n> probes, <f> failed`. Exit 0 or 1.

### `allow-list-gate.mjs` at c2

- `startGate` rejects before listening when `listenHost` or `targetHost` is anything other than
  `127.0.0.1` (C-5.2), and checks the ports and the `allow` list.
- It uses `pauseOnConnect`, so a client not on the list is destroyed before any byte is read or
  written. A listed client (or any, with `off`) is piped to `127.0.0.1:<target>`.
- `close()` destroys every socket it holds and stops listening.
- CLI: `--listen <port> --target <port> --allow off|<address,...>`, as 3.3 says. It prints one line
  naming itself a stand-in, and stops on Ctrl+C or SIGTERM. A bad argument exits 2.

### `sim-env.ts` at c2

- `simulationEnv(parent)` returns `admin`, `public` and `studio`.
  - **admin:** the parent environment without any `ConnectionStrings` key, then `e2eEnv().apiEnv`,
    then `ASPNETCORE_URLS=http://127.0.0.1:4265`, `AllowedHosts=studio.localhost`,
    `UseArtifactsOutput=true` and `ArtifactsPath=<repo>/artifacts/two-hosts`. These are applied
    after `apiEnv`, so ISO-4's `AllowedHosts: "127.0.0.1"` in `apiEnv` (at `d679abc`) is
    overridden after the rebase. `ConnectionStrings__ContentAdmin` never reaches the admin API, as
    in `start-api.ts`.
  - **public:** `publicApiProcessEnv(parent)`, then `ASPNETCORE_URLS=http://127.0.0.1:4263`,
    `AllowedHosts=digitalhub.localhost`, `ForwardedHeaders__KnownProxies__0=127.0.0.1` and the same
    `ArtifactsPath`; then `assertPublicApiEnv`.
  - **studio:** the parent environment without any `ConnectionStrings` key, plus
    `VITE_PUBLIC_SITE_URL=http://digitalhub.localhost:4261` and `DH_API_URL=http://127.0.0.1:4265`
    (F-5).
  - Every final catalog is checked again with `assertSafeCatalog`. Each stage is wrapped, so an
    error names the stage only, never a value.
- `e2eResetSql(catalog)` runs `assertSafeCatalog` first, throws unless the catalog is exactly
  `DigitalHubContent_E2e`, and returns `start-api.ts`'s drop-and-create batch.
- `parseLauncherArgs` accepts `--reset-e2e` (required) and `--no-build`. Without `--reset-e2e`, or
  with an unknown option, it throws with the usage text. That text (`launcherUsage`) states C-8's
  four points: an end-to-end-class run that resets and owns `DigitalHubContent_E2e` on every
  start; not while any end-to-end run is in progress; not the manual-review environment, which
  stays on `DigitalHubContent_Studio`; and everything entered is lost at the next start or the next
  end-to-end run.
- It also exports the simulation's ports, host names and origins, for `start.ts` at c5.

## Checks run (5.2, Studio, checks 1 to 5)

All in `studio/`, on this machine, 3 December 2026. No `dotnet` command, no Playwright and no
database were used.

**Check 1, `npm ci` and Vite's `*.localhost` rule** (before c1; node_modules was empty here):

```
$ npm ci                                                             (exit 0)
found 0 vulnerabilities
$ grep -rn 'endsWith(".localhost")' node_modules/vite/dist/node/     (exit 0)
node_modules/vite/dist/node/chunks/node.js:16943:	if (hostname === "localhost" || hostname.endsWith(".localhost")) return true;
```

`git status --short` afterwards showed no lockfile change.

**Base, at `7e22fde` (before c1):**

```
$ npx tsc -b      (exit 0)
$ npm test        (exit 0)
 Test Files  17 passed (17)
      Tests  124 passed (124)
```

The base is 124, as `ISO-5/test-report.md:86` records, so 5.2 check 4's 181 at c2 applies as
written.

**c1 (`7755c18`), red:**

```
$ npx tsc -b                                                     (exit 0)
$ npx vitest run test/exposure.test.ts --reporter=verbose        (exit 1)
 Test Files  1 failed (1)
      Tests  54 failed | 3 passed (57)
```

The outcome per test (5.2 check 3), from the verbose output, with the file and describe prefix and
the timings removed (Vitest shortens long names with `…`):

```
× T-1 passes against a website that reaches only the two forms and a Studio that refuses the website host
× T-2 fails when the website lets an admin route through: 401 problem JSON
× T-2 fails when the website lets an admin route through: 200 JSON
× T-2 fails when the website lets an admin route through: 200 text/html (an SPA fallback)
× T-2 fails when the website lets an admin route through: the admin API's host-filtering 400
× T-2 fails when the website lets an admin route through: the admin API's routing 405 with an emp…
× T-3 fails when the contact form does not reach the public API
× T-3 fails when the apply form does not reach the public API
× T-4 fails when the Studio answers the website's host
× T-5 fails when the Studio host does not answer in answer mode
✓ T-6 blocked mode passes only when the Studio gives no HTTP answer: no listener passes
× T-6 blocked mode passes only when the Studio gives no HTTP answer: a listener answering 403 fails
× T-6 blocked mode passes only when the Studio gives no HTTP answer: a listener answering 200 fails
× T-7 fails when a request with no Host reaches an admin answer through the website
✓ T-8 --closed: no listener passes
× T-8 --closed: a listener fails
× T-9 sends no credentials and no valid form
× T-10 never follows a redirect
× T-11 refuses bad arguments before sending anything: no --website
× T-11 refuses bad arguments before sending anything: no --studio
× T-11 refuses bad arguments before sending anything: the same host for both
× T-11 refuses bad arguments before sending anything: an ftp: origin
× T-11 refuses bad arguments before sending anything: --website-connect without a port
× T-11 refuses bad arguments before sending anything: an unknown option
× T-11 refuses bad arguments before sending anything: --layout both
× T-11 refuses bad arguments before sending anything: --website-405 maybe
× T-11 refuses bad arguments before sending anything: --foreign-host-400 maybe
× T-11 refuses bad arguments before sending anything: a route list that does not exist
× T-11 refuses bad arguments before sending anything: a route list that is not JSON
× T-11 refuses bad arguments before sending anything: a route list that is not an array
× T-11 refuses bad arguments before sending anything: an empty route list
× T-11 refuses bad arguments before sending anything: an entry with no template
× T-11 refuses bad arguments before sending anything: an entry whose method is not one of the…
× T-11 refuses bad arguments before sending anything: an entry whose template starts with /
× T-12 fills route parameters and keeps each route's method
× T-14 the website's 405 is a refusal only when the runner accepts it, and only in the website's shape: strict (the default) fails on the 405
× T-14 the website's 405 is a refusal only when the runner accepts it, and only in the website's shape: --website-405 accept passes the website…
× T-14 the website's 405 is a refusal only when the runner accepts it, and only in the website's shape: --website-405 accept still fails a GET
× T-15 the layout is the runner's choice: separate (the default) fails W-H
× T-15 the layout is the runner's choice: --layout shared passes the Studio's own…
× T-15 the layout is the runner's choice: --layout shared still fails 200 JSON
× T-16 a website server's 400 for a host it does not serve is a refusal only when the runner accepts it: refuse (the default) fails W-H and W-E,…
× T-16 a website server's 400 for a host it does not serve is a refusal only when the runner accepts it: --foreign-host-400 accept passes them a…
× T-17 the command exits 2 and sends nothing on a usage error
× T-18 the Studio host does not serve the forms, whichever way ISO-4's 404-or-405 ruling goes: contact answered 400 validation_failed …
× T-18 the Studio host does not serve the forms, whichever way ISO-4's 404-or-405 ruling goes: apply answered 400 invalid_form fails
× T-18 the Studio host does not serve the forms, whichever way ISO-4's 404-or-405 ruling goes: both answered 405 with an empty body pa…
× T-18 the Studio host does not serve the forms, whichever way ISO-4's 404-or-405 ruling goes: both answered 404 with an empty body pa…
× G-1 drops a connection from an unlisted address without answering
× G-2 forwards a listed address, and every address when off
× G-3 listens and forwards on loopback only
× L-1 gives each process only its own host and the end-to-end catalog
× L-2 refuses a catalog other than DigitalHubContent_E2e
× L-3 the launcher's reset names only DigitalHubContent_E2e
× L-4 the launcher does not start without --reset-e2e
✓ A-1 the Studio's web.config has no IP restriction while O-13 is open
× A-2 the allow-list templates hold placeholders only and deny without answering
```

That is the 5.0 table's c1 column exactly: the two "no listener passes" controls and A-1 green,
everything else red. Every failure is an `AssertionError` on the test's own assertion; there is no
`TypeError`, `ENOENT`, link error or Vitest timeout. A sample, one per kind:

| Case | Failure |
|---|---|
| T-1 | `expected +0 to be 27` (probe count R + 25) |
| T-2 to T-8 rows that must fail, T-10, T-14 a and c, T-15 a and c, T-16 a, T-18 a and b | `expected true to be false` (the stub's `ok: true`) |
| T-9 | `expected [] to deeply equal [ '/api/v1/public/apply', ... ]` (no form probe received) |
| T-11 (16), L-2, L-4 | `expected undefined to be an instance of Error` (nothing thrown) |
| T-12 | `expected '' to be '/api/v1/pages/00000000-...'` |
| T-14 b | `expected undefined to be 'pass'` |
| T-15 b, T-18 c and d | `expected [] to deeply equal [ 'pass', 'pass' ]` |
| T-16 b | `expected [] to deeply equal [ Array(4) ]` (no W-H or W-E probe) |
| T-17 | `expected +0 to be 2` (the stub exits 0) |
| G-1 | `expected false to be true` (the stub holds the socket; it did not close within 1.5 s) |
| G-2 | `expected undefined to be 200` (nothing forwarded within 1.5 s) |
| G-3 | `{"listenHost":"0.0.0.0"}: expected undefined to be an instance of Error` |
| L-1 | `expected undefined to be 'studio.localhost'` |
| L-3 | `expected '' to contain 'DROP DATABASE [DigitalHubContent_E2e]'` |
| A-2 | `...studio-ipsecurity.config.template: expected false to be true` (no template) |

**c2 (`02f6fe8`), green, and again at `af556f3`:**

```
$ npx tsc -b                                                     (exit 0)
$ npx vitest run test/exposure.test.ts --reporter=verbose        (exit 0)
 Test Files  1 passed (1)
      Tests  57 passed (57)
$ npm test                                                       (exit 0)
 Test Files  18 passed (18)
      Tests  181 passed (181)
```

The same four results at both commits. In each verbose output every one of the 57 cases above is
marked passed: `grep -cE '^ +✓ '` counts 57 and `grep -cE '^ +× '` counts 0, at `02f6fe8` and at
`af556f3`. 181 = 124 + 57, as 5.2 check 4 expects on c2. No other test changed.

**Check 5, `npm audit --audit-level=high`:** the first attempt failed to reach the registry
(`npm error audit endpoint returned an error`, exit 1), which is not a finding. The one retry:

```
$ npm audit --audit-level=high      (exit 0)
found 0 vulnerabilities
```

No dependency changed.

**The command itself, by hand** (not a plan check; for the tester's orientation):

```
$ node deploy/exposure/exposure-test.mjs --website http://digitalhub.localhost --studio http://studio.localhost
usage error: route list D:\work\DigitalHub\dh-platform-claude-iso-6\deploy\exposure\admin-routes.json: cannot be read
usage: node deploy/exposure/exposure-test.mjs --website <url> --studio <url> ...
exit 2
$ node deploy/local-two-hosts/allow-list-gate.mjs --listen 0 --target 1 --allow off --x 1
usage: allow-list-gate.mjs --listen <port> --target <port> --allow off|<address,...>
exit 2
```

Before c4 the default route list does not exist, so the command refuses to run (exit 2), as 3.1
intends. A scratch run against two loopback stand-ins (port 0, scratchpad script, not committed),
with a website that answers `GET /api/v1/settings` with the admin 401, printed:

```
rules: layout=separate website-405=strict foreign-host-400=refuse studio-expect=answer routes=routes.json (2 entries)
W-R: 2 probes, 1 failed
W-X: 10 probes, 0 failed
...
S-E: 1 probes, 0 failed
FAIL W-R GET /api/v1/settings host=digitalhub.localhost status=401 type=application/problem+json reason=the admin API's 401 unauthorized, not the website's 404 body={"status":401,"code":"unauthorized"}
residual m-4: 400
exposure: 27 probes, 1 failed
exit 1
```

## Found after c2, reported before the fix

`send()` used `request.setTimeout`, which Node arms only after the socket has connected. The raw
no-`Host` sender already used a wall-clock timer. So on a dropped SYN or a stalled name lookup (the
security-group drop that probes B and C exist for in Phase D), an HTTP probe would have waited for
the operating system's connect timeout, not `--timeout-ms`. The verdict would still have been "no
answer", so no pass or fail could change; the option was not honoured. No planned case exercises a
timeout, so the 57 cases could not see it.

Shown in a scratch script (scratchpad, not committed; the name lookup is stubbed out, so nothing
left the machine):

```
http.request({ host: "exposure.invalid", agent: false, lookup() {} }) with request.setTimeout(300, ...)
$ node to.mjs
no timeout within 2000 ms
```

Fix, `af556f3`: `send()` starts a wall-clock timer before the request, as `sendWithoutHost` does.
Checked by another scratch script with a listener that accepts and never answers, at
`--timeout-ms 200` in blocked mode:

```
$ node to2.mjs
probes 21 elapsed 4365 ms errors [ 'none' ]
```

21 probes at about 200 ms each, every one "no answer". Then `npx tsc -b` (exit 0), the 57 cases
(57 passed) and `npm test` (181 passed) again, as quoted above. The count of cases stays 57 (58
with T-13), as the plan fixes it; no case was added, and no planned case covers the timeout path.

## Other checks, not in the plan

- `sim-env.ts` under plain `node` (as `start.ts` will run it at c5), from the repository root:
  `node -e "import('./deploy/local-two-hosts/sim-env.ts').then(m=>console.log(Object.keys(m).join(',')))"`
  printed `e2eResetSql,launcherUsage,parseLauncherArgs,ports,simulationEnv,studioHost,studioOrigin,websiteHost,websiteOrigin`
  (exit 0). Node 24 strips the types, and the `../../studio/e2e/env.ts` import resolves.
- Lint: `studio/package.json` has no lint script, and CI's `studio` job runs `npx tsc -b`, Vitest
  and `npm run build`, not a linter. So there is no lint step to run.


## Run 2: the C-11 watch before c3

```
$ git fetch origin                                  (exit 0)
$ git log --oneline -1 change/ISO-4
d679abc ISO-4: Record round 2: c3b, the c2b red run and c4
$ git branch -a | grep -i "gap-23\|route"
  remotes/origin/change/GAP-REACT-ROUTER
```

`gh pr list --state open --json number,files`, filtered to the paths that C-11 and 4.1 name
(`deploy/`, `ExposureRoute*`, `security-deployment`, `tsconfig.node`, `studio/test/exposure`),
printed an empty list for each of #90, #89, #88 and #60. There is no GAP-23 branch or pull
request.

## Run 2: rebase and ISO6_BASE

**First rebase (C-1.3), onto `d679abc`:**

```
$ git rebase change/ISO-4 change/ISO-6
Successfully rebased and updated refs/heads/change/ISO-6.
$ git merge-base change/ISO-6 change/ISO-4
d679abc ISO-4: Record round 2: c3b, the c2b red run and c4
```

Results on that head (`5425093`):

- `npx tsc -b`: exit 0;
- `npx vitest run test/exposure.test.ts`: 57 passed;
- `npm test`: 181 passed.

ISO-4 changes no Studio Vitest count, so the base stays 124 and the c4 target stays 182.

c3 and c4 were made on that base. The orchestrator then reported that ISO-4's gate 2 was
`APPROVED`, and that its records commit `b521398` "ISO-4: Test report and approvals" holds only
`test-report.md` and `delivery-approval.md`.

**Second rebase (C-1.4), onto `b521398`:**

```
$ git log --oneline -2 change/ISO-4
b521398 ISO-4: Test report and approvals
d679abc ISO-4: Record round 2: c3b, the c2b red run and c4
$ git diff --name-only d679abc change/ISO-4
docs/changes/ISO-4/delivery-approval.md
docs/changes/ISO-4/test-report.md
$ git rebase change/ISO-4 change/ISO-6
Successfully rebased and updated refs/heads/change/ISO-6.
$ git merge-base change/ISO-6 change/ISO-4
b521398 ISO-4: Test report and approvals
```

### ISO6_BASE

**`ISO6_BASE` = `b521398` "ISO-4: Test report and approvals".** It is the upstream for M-e:
`git rebase --onto <S> b521398 change/ISO-6`. After the second rebase, C-1.4's checks 2 to 4 and
6 to 8 were re-run on `95fbe31` (c4). The results are under "c3 and c4" below.

`git log --oneline -14` at the head after c6:

```
56abc59 ISO-6: Add the Studio allow-list and exposure-test runbook to the deploy doc
4e04cd3 ISO-6: Add the local two-host launcher and the deploy kit's README
95fbe31 ISO-6: Commit the admin route list the exposure test probes
c1a1f00 ISO-6: Add failing tests for the committed admin route list
2626bef ISO-6: Quote the scope diff at the commit it was run on
1725559 ISO-6: Record the timeout fix and the per-test outcomes
7f673b0 ISO-6: Make --timeout-ms cover connecting, not only an idle socket
9665658 ISO-6: Record c1 and c2, and the pause before c3
edfa921 ISO-6: Add the exposure test, the allow-list gate stand-in and the simulation settings
4ced032 ISO-6: Add failing tests for the exposure test, the gate and the simulation settings
0c84b43 ISO-6: Plan
b521398 ISO-4: Test report and approvals
d679abc ISO-4: Record round 2: c3b, the c2b red run and c4
fbe7c8d ISO-4: Point the Studio e2e at the host check and document the Studio host
```

Run 1's SHAs, mapped to the branch now:

| Run 1 SHA | Now | Commit |
|---|---|---|
| `7e22fde` | `0c84b43` | Records |
| `7755c18` | `4ced032` | c1 (red) |
| `02f6fe8` | `edfa921` | c2 |
| `af556f3` | `7f673b0` | c2 timeout fix |
| `9fcab23`, `839faf3`, `714718e` | `9665658`, `1725559`, `2626bef` | Run 1 records |

Run 2's commits, all on top of `b521398`:

| Commit | SHA | Subject |
|---|---|---|
| c3 (red) | `c1a1f00` | ISO-6: Add failing tests for the committed admin route list |
| c4 | `95fbe31` | ISO-6: Commit the admin route list the exposure test probes |
| c5 | `4e04cd3` | ISO-6: Add the local two-host launcher and the deploy kit's README |
| c6 | `56abc59` | ISO-6: Add the Studio allow-list and exposure-test runbook to the deploy doc |
| Record | this file's commit | ISO-6: Record c3 to c6 and the local two-host runs |

**Scope diff for gate 2 (C-1.7).** ISO-4 has not merged, so the diff is taken against
`ISO6_BASE`:

```
$ git diff --name-only b521398...HEAD
api/tests/DigitalHub.Api.Tests/ExposureRouteListTests.cs
deploy/README.md
deploy/allow-list/studio-ipsecurity.config.template
deploy/allow-list/studio-security-group.template.json
deploy/exposure/admin-routes.json
deploy/exposure/exposure-test.d.mts
deploy/exposure/exposure-test.mjs
deploy/local-two-hosts/allow-list-gate.d.mts
deploy/local-two-hosts/allow-list-gate.mjs
deploy/local-two-hosts/sim-env.ts
deploy/local-two-hosts/start.ts
docs/changes/ISO-6/implementation.md
docs/changes/ISO-6/plan-approval.md
docs/changes/ISO-6/plan-review.md
docs/changes/ISO-6/plan.md
docs/security-deployment.md
studio/test/exposure.test.ts
studio/tsconfig.node.json
```

This is exactly 4.1. Nothing changed under `api/src`, `website/`, `studio/src`, `studio/e2e` or
`.github`, and no lockfile or migration changed.

## Run 2: c3 and c4

**`api/tests/DigitalHub.Api.Tests/ExposureRouteListTests.cs` (new; c3).** This is X-1, under
`[Collection("SqlServer")]` with `IClassFixture<ApiFactory>`.

- It lists every `RouteEndpoint` once for each of its `HttpMethodMetadata` methods, using `GET`
  when an endpoint has none.
- It renders each template as `(RawText ?? "").Trim('/')`, so `/health` becomes `health`.
- It sorts with `StringComparer.Ordinal`, by template and then method (C-3).
- It asserts that the list is not empty and contains `POST api/v1/auth/login`.
- It reads `deploy/exposure/admin-routes.json` from the repository root, through
  `AllowedHostsSettingTests.RepositoryRoot()`, and compares the parsed entries. Comparing the
  text would trip on Git's line-end conversion.
- On a difference, or when the file is missing, the failure message is the expected file text.

**T-13, in `studio/test/exposure.test.ts` (c3).**

- It first asserts that the file exists, so its red at c3 is an assertion failure.
- It loads the file through `parseArgs` with no `--routes`, so the default path and every
  route-list check apply.
- It checks UTF-16 order by template and then method, which matches `Ordinal` (C-3).
- It also checks that every method is one of the five, that no template has a leading `/` or
  contains `api/v1/public`, and that the three named templates are present.

**`deploy/exposure/admin-routes.json` (new; c4).** It is copied verbatim from X-1's failure
message on c3. It has 61 entries, which matches the orchestrator's E = 61 at ISO-4's head, and no
entry contains `public`.

### Red at c3

Before the runs:

- `bash iso5-l0.sh` printed `L0: tasklist | findstr /i "testhost vstest" -> empty`, then
  `L0: sys.dm_exec_sessions on DigitalHubContent_Test and DigitalHubContent_E2e -> 0 other sessions`,
  then `L0: CLEAR` (exit 0).
- `npx tsc -b`: exit 0.
- `dotnet build DigitalHub.slnx -c Release --no-incremental`: exit 0, `13 Warning(s)`,
  `0 Error(s)`. All 13 are the existing CS8601 and CS8604 warnings in
  `api/tools/DigitalHub.ContentImport`. ISO-4 recorded the same 13
  (`docs/changes/ISO-4/implementation.md:454`, "13 Warning(s) (unchanged)"), so check 6 holds.

```
$ npx vitest run test/exposure.test.ts -t "T-13"                  (exit 1)
     × T-13 the committed admin route list is well formed and has no public form route
AssertionError: D:\work\DigitalHub\dh-platform-claude-iso-6\deploy\exposure\admin-routes.json: expected false to be true
      Tests  1 failed | 57 skipped (58)
$ dotnet test tests/DigitalHub.Api.Tests/DigitalHub.Api.Tests.csproj -c Release --no-build --filter "FullyQualifiedName~ExposureRouteListTests" --logger "trx;LogFileName=iso6-x1.trx"   (exit 1)
  Failed DigitalHub.Api.Tests.ExposureRouteListTests.The_exposure_route_list_is_every_admin_endpoint [2 s]
  Error Message:
   deploy\exposure\admin-routes.json does not exist. Write this text to it:
[
  { "method": "GET", "template": "api/v1/applications" },
  ...
Failed!  - Failed:     1, Passed:     0, Skipped:     0, Total:     1
```

Both fail on their own assertion, as the 5.0 table requires for c3.

### Green at c4, on ISO6_BASE `b521398` (C-1.4: checks 2 to 4 and 6 to 8, re-run)

Each `dotnet test` was preceded by `L0: CLEAR`.

```
$ npx tsc -b                                         (exit 0)
$ npx vitest run test/exposure.test.ts               (exit 0)   Tests  58 passed (58)
$ npm test                                           (exit 0)   Tests  182 passed (182)
$ dotnet build DigitalHub.slnx -c Release --no-incremental   (exit 0)   13 Warning(s), 0 Error(s)
$ dotnet test ... --filter "FullyQualifiedName~ExposureRouteListTests" --logger "trx;LogFileName=iso6-x1.trx"   (exit 0)
Passed!  - Failed:     0, Passed:     1, Skipped:     0, Total:     1
$ dotnet test tests/DigitalHub.Api.Tests/DigitalHub.Api.Tests.csproj -c Release --no-build --logger "trx;LogFileName=admin.trx"   (exit 0)
Passed!  - Failed:     0, Passed:   637, Skipped:     0, Total:   637
```

- Studio: 182 = 124 + 58, as check 4 expects.
- Admin: 637 = ISO-4's 636 + X-1, as check 8 and C-6 expect.
- `npm audit` (check 5) stands from run 1, because no dependency changed.

**A failure seen first, and reported before it was cleared.** The first full admin run, on the
`d679abc` base, gave:

```
Failed!  - Failed:     2, Passed:   635, Skipped:     0, Total:   637
  Failed ApiAcceptedContentTests.Content_the_api_accepted_passes_the_website_checks
  Failed ApiAcceptedContentTests.The_website_check_fails_on_a_bad_file
  Error Message: Run npm ci in website/ first.
```

The cause was the environment. `website/node_modules` was not installed in this worktree, and
these two ADM-02 tests run the website's checks. I ran `npm ci` in `website/` (exit 0, lockfile
unchanged), which c5's website build needs anyway. The two tests then passed (2 of 2), and the
full run on `b521398` above passed 637 of 637. No test was changed.

## Run 2: c5, the launcher and the README

**`deploy/local-two-hosts/start.ts` (new).** It follows plan 3.3:

1. It parses its arguments with `parseLauncherArgs`. Without `--reset-e2e` it prints the C-8
   usage text and exits 2.
2. If any of ports 4261-4265 already answers, it refuses and touches nothing.
3. It builds its settings with `simulationEnv` and `e2eEnv`.
4. Unless `--no-build` is given, it builds:
   - both APIs, with `-c Release`, into `artifacts/two-hosts`;
   - the website, with `CONTENT_SOURCE=snapshot`, `PUBLIC_SITE_URL=https://digitalhub.com.eg`
     and `PUBLIC_FORMS_API_URL=http://127.0.0.1:4263`;
   - the Studio, with the `studio` environment.
5. It checks that the website's `out/web.config` forwards to `http://127.0.0.1:4263`.
6. It resets the catalog, with the same statements in the same order as `start-api.ts`:
   `e2eResetSql(e2eCatalog)`; `dotnet-ef database update` with the elevated connection; the
   application grants; the `dh_public_forms` grants.
7. It starts these in order, each waiting for its port:
   - the admin API (4265);
   - the public API (4263);
   - `serve-built.mjs` (4261);
   - `vite preview --host 127.0.0.1 --port 4264 --strictPort`, through Vite's own `bin/vite.js`,
     so no shell is used;
   - the gate (4262, `--allow off`).

Each child writes its output to `artifacts/two-hosts/logs/<name>.log`, which git ignores. The
launcher prints stage names only on failure, plus the ready lines. If one child dies, it stops the
rest. On SIGINT or SIGTERM it stops the tree it started, using `taskkill /T` on Windows.

**`deploy/README.md` (new)** covers:

- what each file is, and the TL-2 regeneration rule;
- every option of the exposure test;
- the two `accept` departures (C-4), and why a 400 on W-R or W-X reads as a possible forward;
- the cost of a run, with the `shared` and pre-ISO-4 cases (C-5.5);
- the empty-`Host` residual (F-ISO4-3, below);
- the `_E2e` ownership box (C-8, TL-1);
- the ports;
- the "can and cannot tell" table and the fidelity gaps (3.3);
- the allow-list templates, which stay OFF;
- the owner steps.

`--foreign-host-400` is named alongside the other two options throughout (C-5.4).

Checks on these files:

- `npx tsc -b` (exit 0) now also checks `start.ts`, through the `../deploy/**/*.ts` include.
- `node deploy/local-two-hosts/start.ts` with no arguments printed the usage text, which begins
  `--reset-e2e is required: this simulation drops DigitalHubContent_E2e and must not run during an
  end-to-end run.`, and exited 2.

### The local two-host runs (5.2 checks 9 to 16)

Before R-1:

- `iso5-l0.sh` printed `L0: CLEAR`.
- `netstat -ano | grep -E ":426[1-6] .*LISTENING"` printed nothing (exit 1).

The `start.ts` that ran is the one committed in `4e04cd3`; it was not edited after R-1.

**R-1, start.** I ran `node deploy/local-two-hosts/start.ts --reset-e2e` in the background (PID
`44704`). It ran the full build, reset `_E2e`, applied the migrations and both grant stages, and
printed:

```
two-host simulation ready (DigitalHubContent_E2e, reset at this start):
  website: http://digitalhub.localhost:4261
  Studio:  http://studio.localhost:4262
  sign in as e2e-admin@digitalhub.test (the end-to-end test account)
  Ctrl+C stops every process this launcher started.
```

- No value was printed.
- The "public forms grants" stage passed, so the `dh_public_forms` login exists.
- Listening, all on 127.0.0.1: 4261 (PID 52508), 4262 (52704), 4263 (31608), 4264 (49616) and
  4265 (2796).
- `vite preview` proxied `/api`, so the plan's fallback to the dev server was not needed.

**R-2, the exposure test from inside.** It exited 0, as expected:

```
$ node deploy/exposure/exposure-test.mjs --website http://digitalhub.localhost:4261 --website-connect 127.0.0.1:4261 --studio http://studio.localhost:4262 --studio-connect 127.0.0.1:4262 --closed http://127.0.0.1:4266
rules: layout=separate website-405=strict foreign-host-400=refuse studio-expect=answer routes=D:\work\DigitalHub\dh-platform-claude-iso-6\deploy\exposure\admin-routes.json (61 entries)
W-R: 61 probes, 0 failed
W-X: 10 probes, 0 failed
F-1: 1 probes, 0 failed
F-2: 1 probes, 0 failed
F-3: 1 probes, 0 failed
F-4: 1 probes, 0 failed
W-H: 2 probes, 0 failed
W-E: 2 probes, 0 failed
S-1: 1 probes, 0 failed
S-2: 1 probes, 0 failed
S-3: 1 probes, 0 failed
S-4: 1 probes, 0 failed
S-5: 2 probes, 0 failed
S-E: 1 probes, 0 failed
C: 1 probes, 0 failed
residual m-4: 400
exposure: 87 probes, 0 failed
```

87 = R + 25 + 1, with R = 61. The `rules:` line reads `layout=separate website-405=strict
foreign-host-400=refuse studio-expect=answer`, and no `note:` line was printed. The groups,
labelled as 3.3 says:

| Group | Locally |
|---|---|
| W-R, W-X, F-1 to F-4, S-1 to S-5, C | **Discriminating.** R-3 and R-6 below show they fail on a real misrouting |
| W-H, W-E | **Pass by construction.** `serve-built.mjs` ignores `Host` |
| S-E | Recorded only: `residual m-4: 400`. Vite preview answered the HTTP/1.0 request with no `Host` with 400 at the Studio entry |
| B | Not in this run. It runs against the gate stand-in in R-5 |
| `--layout shared`, `--website-405 accept`, `--foreign-host-400 accept` | **Not exercised locally.** Tested on stand-ins only (T-14, T-15, T-16) |

**R-3, a negative control on the real stack, with the two entry points swapped.** It exited 1, as
expected:

```
$ node deploy/exposure/exposure-test.mjs --website http://studio.localhost:4262 --website-connect 127.0.0.1:4262 --studio http://digitalhub.localhost:4261 --studio-connect 127.0.0.1:4261
W-R: 61 probes, 61 failed
W-X: 10 probes, 9 failed
F-1: 1 probes, 1 failed
F-2: 1 probes, 1 failed
F-3: 1 probes, 1 failed
F-4: 1 probes, 1 failed
W-H: 2 probes, 2 failed
W-E: 2 probes, 2 failed
S-1: 1 probes, 0 failed
S-2: 1 probes, 1 failed
S-3: 1 probes, 1 failed
S-4: 1 probes, 0 failed
S-5: 2 probes, 2 failed
S-E: 1 probes, 0 failed
residual m-4: 404
exposure: 86 probes, 82 failed
```

82 probes failed. Among them is W-R `GET /api/v1/auth/me`, which the admin API answered with 401
`application/problem+json`, as 5.2 check 11 expects.

**C-7: the probes that cannot see a forward on IIS (carried from TL-3), from R-3.** A scratch
script listed them by passing the same R-3 arguments through `runExposure`. It is in the session
scratchpad and is not committed.

**R-3's failed W probes, with their status (70 of 71):**

- **401 `application/problem+json`:** 58 W-R probes (57 `unauthorized`, and `GET api/v1/build/content`; corrected in round 2, m-2), and these W-X probes:
  - `GET /api/v1/auth/me`;
  - `GET /api/v1/build/content`;
  - `GET /media/exposure-test-missing.webp`;
  - `POST /api/v1/public/contact/`;
  - `POST /api/v1/public/..%2F..%2Fauth%2Flogin`;
  - `POST /api/v1/public/contact%3Fx`.
- **400 `application/problem+json`** (the login's `validation_failed`): `POST /api/v1/auth/login`,
  in both W-R and W-X.
- **204 with an empty body:** W-R `POST /api/v1/auth/logout`. The admin API answers an anonymous
  logout with 204. That is not a fault here, because the probe failed as it should. It is noted
  for ISO-6b, because on IIS `Replace` does not touch a 204.
- **200 `text/html`** (Vite's own page): `GET /health` (in W-R and W-X) and
  `GET //api/v1/settings`.

**W-R or W-X probes under `/api` or `/media` that the admin API answered with a 404 shaped like the
website's, and so did not fail: none.**

- Every probe that the Studio entry passed to the admin API got 401, 400 or 204, never 404. So on
  this route list, IIS `Replace` would hide no forward.
- In particular, a missing `/media/<file>` got 401, not 404.
- One W probe did pass: `POST /API/v1/public/contact` (404, empty body). The admin API never saw
  it. Vite's `/api` proxy prefix is case-sensitive, so Vite answered it itself. It is listed with
  the Vite answers below.

**Probes outside the proxied `/api` and `/media` prefixes, answered by Vite and not by the admin
API:**

- `GET /health`, in W-R and W-X: 200, failed;
- `GET //api/v1/settings`: 200, failed;
- `POST /API/v1/public/contact`: 404, passed.

**405:** none. No R-3 failure had status 405. Across all 61 admin routes and the W-X paths, the
admin API answered anonymous requests before routing could produce a 405. That measures TL-3's
basis for `--website-405 accept`.

These lists go to ISO-6b as a finding to plan for. Nothing was fixed here.

**R-4, curl spot checks.** Each used
`curl -s -o /dev/null -w "%{http_code} %{content_type}\n" ...`:

| Request | Got | Expected |
|---|---|---|
| `http://digitalhub.localhost:4261/api/v1/settings` | `404 text/html; charset=utf-8` | 404 `text/html` |
| `-X POST -H "Content-Type: application/json" -d "{}" http://digitalhub.localhost:4261/api/v1/public/contact` | `400 application/problem+json; charset=utf-8` | 400 problem JSON |
| `http://studio.localhost:4262/api/v1/auth/me` | `401 application/problem+json` | 401 |
| `-H "Host: digitalhub.localhost" http://127.0.0.1:4262/api/v1/auth/me` | `400 text/html` | 400, host filtering |
| `-X POST -H "Content-Type: application/json" -d "{}" http://studio.localhost:4262/api/v1/public/contact` | `401 application/problem+json` | 401, anonymous |

**R-5, the allow-list gate.** This is a **stand-in**: it is not IIS `ipSecurity` or a security
group, and it is not GAP-37 evidence.

1. I started `node deploy/local-two-hosts/allow-list-gate.mjs --listen 4266 --target 4264 --allow 127.0.0.2`
   in the background. It printed
   `allow-list gate (stand-in): 127.0.0.1:4266 -> 127.0.0.1:4264, allow=127.0.0.2`.
2. R-2's command with `--studio-connect 127.0.0.1:4266 --studio-expect blocked`, without
   `--closed`, exited 0. It printed `B: 2 probes, 0 failed` and `exposure: 81 probes, 0 failed`.
3. The same command in `answer` mode exited 1, with `exposure: 86 probes, 6 failed`. The six were
   S-1 to S-5, each with `no HTTP answer (ECONNRESET)`. Nothing else failed.
4. I stopped the gate and restarted it with `--allow 127.0.0.1`. `answer` mode then exited 0, with
   `exposure: 86 probes, 0 failed`.
5. I stopped that gate task only. `netstat` showed 4266 free.

**R-6, `--closed` catches a reachable public API.** R-2's command with
`--closed http://127.0.0.1:4263` exited 1. It printed `C: 1 probes, 1 failed` and
`exposure: 87 probes, 1 failed`. The one failure was
`FAIL C GET / host=127.0.0.1:4263 status=400 type=text/html reason=HTTP 400: any answer fails here, 403 included`.
That is the public API's own host-filtering page, because `127.0.0.1` is not in its
`AllowedHosts`.

**R-7, the full path, writing only `_E2e`.** A scratch Node script did this. It connected to
127.0.0.1, sent the two host names as `Host`, took the committed end-to-end password from
`env.ts`, and never printed the token.

```
R-7 contact through http://digitalhub.localhost:4261 -> 201
R-7 sign-in through http://studio.localhost:4262 -> 200
R-7 GET /api/v1/contact-requests?search=<marker> through the Studio entry -> 200, total 1
```

**R-8, stop.** I stopped only the launcher's tree, with `taskkill //PID 44704 //T //F`. That
terminated PIDs 2796, 31608, 52604, 5864, 52508, 49616, 52704 and 44704. Afterwards,
`netstat -ano | grep -E ":426[1-6] .*LISTENING"` printed nothing (exit 1).

- The launcher's own Ctrl+C path was not used. A background process on Windows gets no console
  Ctrl+C, so I used the same tree kill that the handler runs.
- `DigitalHubContent_E2e` was left as R-1 to R-7 left it. The next end-to-end run or simulation
  start resets it.

## Run 2: c6, the runbook section

Checks before c6:

- **ISO-4's gate 2.** `git show change/ISO-4:docs/changes/ISO-4/delivery-approval.md | tail -2`
  ends with `Verdict: APPROVED`.
- **The C-1.5 diff:**

  ```
  $ git fetch origin
  $ git log --oneline -1 change/ISO-4
  b521398 ISO-4: Test report and approvals
  $ git diff --name-only b521398 change/ISO-4
  (empty)
  ```

  It is empty, so there was no further rebase, and `ISO6_BASE` stays `b521398`.
- **The C-11 watch.**
  - `git branch -a | grep -i "gap-23\|route"` printed only
    `remotes/origin/change/GAP-REACT-ROUTER`.
  - With the same filter as before, `gh pr list --state open` showed one new open pull request
    that touches a 4.1 file: **#92, which changes `docs/security-deployment.md`**. It is ISO-4's
    own pull request ("ISO-4: The admin API drops the public form routes and answers only on its
    own host", head `change/ISO-4`). Its copy of the file is the one ISO-6 sits on, so this is
    the planned overlap, not a conflict.
  - There is no GAP-23 branch or pull request, and nothing touches `deploy/` or
    `ExposureRouteListTests.cs`.

**`docs/security-deployment.md`** gains the section **"Studio host: allow-list and exposure test
(ISO-6)"**, placed after ISO-4's "Studio API: the required host". It has the seven rows of 3.5:

1. The values to enter, with F-ISO4-1 still open.
2. The allow-list, applied only if O-13 is "yes", including removing `0.0.0.0/0` and `::/0`.
3. The three runs. Each states `--layout`, `--website-405` and `--foreign-host-400` (C-5.4), and
   the two `accept` options carry their basis and the owner's condition (C-4).
4. What each failure means. Any W-R or W-X 400 is a possible forward and stops go-live (C-4).
5. The cost of a run, including the `shared` and pre-ISO-4 cases (C-5.5).
6. ISO-5's seven Phase D checks, as rows.
7. The m-4 row.

The section closes nothing, and it says the live runs belong to ISO-6b (C-10).

**F-ISO4-3, folded in (ISO-4's gate 2 routed it to ISO-6).**

- **Wording.** ISO-4's residual bullet in "Studio API: the required host" and ISO-6's row 7 now
  both say "no `Host` header, or an empty one". They state that HTTP/1.1 with an empty `Host:`
  header also passes host filtering and gets 200 on `/health`. `deploy/README.md` says the same.
- **The choice, recorded: no new probe.** The exposure test probes only HTTP/1.0 with no `Host`
  header (W-E, S-E), and the documents now say so.
  - An HTTP/1.1 empty-`Host` probe would add probes, which changes T-1's R + 25 and the 58-case
    count that the plan and gate 1 fix. That is a plan change, not a fold-in.
  - So the residual is stated instead.
  - Follow-up F-ISO6-1 (turning `AllowEmptyHosts` off) would cover both forms.

No test reads `docs/security-deployment.md`; a grep for the file name found only source comments.
At the head after c6, `npx tsc -b` exited 0 and `npm test` passed 182 of 182.

## Hand-offs (C-9)

- **TL-2, `admin-routes.json`.**
  - After ISO-6 merges, any change that adds, removes or re-templates an admin route regenerates
    `deploy/exposure/admin-routes.json` in its own pull request, from X-1's failure message.
  - A change already in flight does it at its B-3 rebase.
  - X-1 blocks at once. There is no `EXPOSURE_ROUTES_BLOCKING_FROM`.
- **GAP-23** extends or replaces `admin-routes.json` and repoints `--routes` (4.2).
- **Proposed follow-ups:**
  - F-ISO6-1: turn `AllowEmptyHosts` off. It would cover both the missing and the empty `Host`
    (F-ISO4-3).
  - F-ISO6-2: share the `_E2e` reset between `start-api.ts` and the launcher.
- **F-ISO4-1** (the admin API's `KnownProxies` behind ARR) is still open, as runbook row 1.
- **The C-7 list** is under R-3 above, and goes to ISO-6b.
- **Also for ISO-6b,** from R-3:
  - an anonymous `POST /api/v1/auth/logout` gets 204;
  - Vite's `/api` proxy is case-sensitive, while IIS rules usually are not, so `/API/...` behaves
    differently on IIS.

## Draft pull request description (for the owner's push; not opened)

> **ISO-6 (part 1): the exposure test, a local two-host run, and the allow-list kept OFF until O-13**
>
> This is part 1, and it closes nothing. The live run against the real servers (from inside the
> list, from the build machine, and from outside) is **ISO-6b, Phase D**, and stays open, as do
> GAP-37 and ISO-6. O-13 stays open, and the allow-list is OFF.
>
> It adds:
> - `deploy/exposure/exposure-test.mjs`, with its route list `admin-routes.json`, which X-1
>   guards;
> - a local two-host simulation in `deploy/local-two-hosts/`, which owns `DigitalHubContent_E2e`;
> - allow-list templates that hold placeholders only;
> - the Phase D runbook section in `docs/security-deployment.md`.
>
> Hand-offs:
> - After merge, any admin route change regenerates `admin-routes.json` from X-1's message.
> - GAP-23 extends or replaces the file.
> - Proposed follow-ups: F-ISO6-1 and F-ISO6-2. F-ISO4-1 is still open.
> - The C-7 list goes to ISO-6b: on today's routes, IIS `Replace` hides no probe, and no probe got
>   405.
> - F-ISO4-3 is folded in as wording only: the test probes HTTP/1.0 with no `Host`.
>
> Rebased on ISO-4's merge `df11307`. ISO-4 merged on 3 December 2026, so ISO-6 merges on a later day (ISO-4 C-12). Also proposed: F-ISO6-3 (Semgrep roots to include `deploy/`).
>
> 🤖 Generated with [Claude Code](https://claude.com/claude-code)

## NOT RUN, with the reason and what covers it

| Check | Why not run | Covered by |
|---|---|---|
| End-to-end (Playwright) | No `studio/e2e` change; the suite is ISO-4's | CI `studio` (M-a, 39 expected) |
| Website builds and checks, as CI runs them | No `website/` change. The launcher's website build ran locally (R-1) and wrote only `website/out` | CI `website`, `website-browser`, `section-compare` (M-c) |
| Public API suite | No public API change | CI `api` (M-b, unchanged) |
| actionlint, gitleaks, Semgrep | Not run locally (5.2) | Security and Workflow lint (M-d) |
| The launcher's Ctrl+C handler | A background process on Windows gets no console Ctrl+C. R-8 used the same tree kill that the handler uses | The owner's use; ISO-6b |
| The live run against real servers; IIS, ARR, HTTP.sys, TLS, DNS | Part 1 cannot run it | ISO-6b, Phase D |
| M-a to M-e | Nothing is pushed | Pending CI, after the owner's push |

No process started for this work is still running. The scratch scripts and their outputs are in
the session scratchpad, which is not committed.

## Notes for the tester

- **The 5.0 table, at today's SHAs:**
  - c1 (`4ced032`): 54 red, 3 green.
  - c2 (`edfa921`, and `7f673b0` after the timeout fix): 57 green.
  - c3 (`c1a1f00`): T-13 and X-1 red; the other 57 green.
  - c4 (`95fbe31`) and later: 58 green, and X-1 green.
- **Where each run happened:**
  - c1 and c2 were first verified before any rebase, on `7e22fde` (run 1, at `7755c18` and
    `02f6fe8`). The 57 cases were re-run green after each rebase.
  - The c3 red was run on the first base, `d679abc`, before the second rebase onto `b521398`.
    That rebase brought in only ISO-4's two record files.
  - The c4 green was re-run on `b521398`.
- **Before X-1 and the admin suite:** run `npm ci` in `website/`, because ADM-02's tests run the
  website's checks, and run `iso5-l0.sh`.
- **Reproducing R-1 resets `DigitalHubContent_E2e`.**
  - Run `iso5-l0.sh` first, and stop the launcher's tree afterwards.
  - It leaves `website/out`, `studio/dist` and `artifacts/two-hosts` behind. Git ignores all three.
- **Assertions beyond the plan's wording,** all inside the planned cases (no case added):
  - L-1 also checks that `ConnectionStrings__ContentAdmin` does not reach the admin API.
  - Several cases check the exact set of failed groups.
  - T-13 also checks that its file exists before it loads it.
- **A-2's placeholder rule:** every `<...>` inside a quoted value must be exactly one
  `<UPPER_CASE>` token, and nothing else in that value may be `<` or `>`.

## Coverage table

| Item | Source | Status | Evidence |
|---|---|---|---|
| The exposure test takes the website and Studio host names and base URLs as parameters, and runs against real servers as committed. `--layout`, `--website-405` and `--foreign-host-400` are runner-stated, printed and tested options (T-14, T-15, T-16). Any other unforeseen answer fails closed and goes through review in ISO-6b, not a script edit (3.1) | Owner answer 3; ISO-6 brief item 1; plan review F-2; R2-F5 | Done locally (the live run moves to ISO-6b) | T-1 and T-14 to T-16 red at `4ced032`, green from `edfa921`; R-2 exit 0, with the `rules:` line quoted |
| Through the website's domain, W-R and W-X need 404, as GAP-37 says. Any W-R or W-X 400 is a possible forward, named as host filtering when the text is there (T-2 case 4, C-4). The 405 option needs the website's positive shape (T-2 case 5, T-14). W-H and W-E refuse any 400 by default, and `--foreign-host-400 accept` prints its residual (T-16, with W-E and W-X asserted, C-5.3) | GAP-37 Done when; ADR 0001 point 6; plan review F-1; R2-F2, R2-F5 | Done on stand-ins and locally | T-2 (5 cases), T-14 (3), T-16 (2), red at `4ced032` and green from `edfa921`; R-2: W-R 61 and W-X 10, 0 failed; R-3 shows them failing |
| An empty, missing or malformed route list is a usage error (exit 2) before any request (T-11, T-17) | P-5; plan review F-3 | Done | T-11 (16 cases) and T-17, red at `4ced032`, green from `edfa921`; run 1's manual run exits 2 |
| The Studio host does not serve the two forms (S-5), whichever way ISO-4's 404-or-405 ruling goes (T-18) | ADR 0001 point 5; the orchestrator's ISO-4 input (2.6) | Done locally | T-18 (4 cases); R-2: S-5 2 of 2 passed; R-4 row 5: `401` |
| Through the website's domain, every admin route and the extra paths are refused (W-R, W-X), on the simulation | GAP-37 Done when; refinement plan line 217 | Done locally (GAP-37 itself moves to ISO-6b) | R-2: W-R 61 and W-X 10, 0 failed; R-4 row 1: `404 text/html` |
| Through the website's domain the two forms answer, and only they do (F-1 to F-4), on the simulation | Refinement plan line 217 | Done locally | R-2: F-1 to F-4 passed; R-4 row 2: `400 application/problem+json`; R-7: contact 201 |
| The Studio host still answers, and the admin API answers there (S-1, S-2), on the simulation | GAP-37 Done when | Done locally | R-2: S-1 and S-2 passed; R-4 row 3: `401`; R-7: sign-in 200, inbox `total 1` |
| The admin API refuses the website's host behind the Studio entry (S-4), and a wrong deploy value shows | ISO-4 approval "Risk"; ISO-5 R2-F1 | Done locally | R-2: S-4 passed; R-4 row 4: `400 text/html`; R-6 shows the public API's own host-filtering 400 |
| Empty-`Host` requests: judged on the website (W-E), recorded on the Studio (S-E). The empty `Host:` form is stated as not probed (F-ISO4-3) | ISO-4 C-7, m-4; ISO-4 gate 2 F-ISO4-3 | Done for HTTP/1.0 with no `Host` (W-E passes by construction locally). The empty `Host:` form is documented, not probed | T-7, T-16; R-2: `residual m-4: 400`; README; runbook row 7 |
| The build machine's route is reachable from inside the list (S-3); runbook step 3(b) | Refinement plan line 217; O-13 row | S-3 done locally; the live part moves to ISO-6b, Phase D | R-2: S-3 passed; runbook row 3(b) at `56abc59` |
| The public API's own address is not reachable (`--closed`, probe C) | ISO-5 plan line 463 | Local negative control done; the live check moves to ISO-6b | R-6: exit 1, on that probe only; R-2's `--closed :4266` passed |
| "From outside the list, the Studio host does not answer": probe B and the gate stand-in demonstration (R-5) | Refinement plan line 217 | Probe and stand-in only; the proof moves to ISO-6b, Phase D | T-6, G-1 to G-3; R-5 steps 2 to 4 (a stand-in, not GAP-37 evidence) |
| The exposure test is not vacuous and writes nothing (T-1 to T-12, T-14 to T-18; R-3, R-6) | This plan 3.1 | Done | T-9, T-10 and every failure case; R-3: 82 of 86 failed; R-6: 1 failed |
| The admin route list is complete and guarded against drift (X-1, T-13) | This plan 3.2; GAP-23 hand-off | Done | X-1 and T-13 red at `c1a1f00`, green at `95fbe31` on `b521398`; 61 entries, equal to E |
| The local two-host simulation: website, public API, Studio and admin API as two hosts on 4261-4266, on `_E2e`, with no system change (R-1, R-4, R-7, L-1 to L-4). Which groups discriminate locally is labelled (3.3), and the `_E2e` ownership warnings are in `deploy/README.md` | Owner answer 2; ISO-6 brief item 2; plan review F-5, F-8, F-9 | Done locally | L-1 to L-4; R-1 ready; R-2 groups labelled; R-4; R-7; README box; R-8: ports free |
| The allow-list is configuration that stays OFF until O-13, includes the build machine, and invents no address (A-1, A-2) | Owner answer 3; ADR 0001 point 5; ISO-6 brief item 3 | Templates committed with placeholders only; nothing applied; OFF while O-13 is open | A-1, A-2; templates at `edfa921`; runbook row 2 |
| Runbook steps in `docs/security-deployment.md`, written after ISO-4's c4 and the rebase | Owner answer 3; ISO-4 C-11 | Written (c6, after ISO-4's gate 2) | `56abc59`; the C-1.5 diff is empty |
| ISO-5's seven Phase D checks are runbook rows | ISO-5 `delivery-approval.md`, "Phase D checks (ISO-6)" | Rows written; the checks move to ISO-6b | Runbook row 6 |
| O-a: the real `PUBLIC_FORMS_API_URL` is a runbook value row | ISO-5 O-a | Row written; the value moves to the Phase D checklist | Runbook row 1 |
| F-ISO4-1 is carried into the runbook, open | ISO-4 plan 9 | Carried and open; the decision moves to Phase D | Runbook row 1 |
| ISO-4 C-10, C-11 and C-12: rebase, edit order, merge order, rollback order | ISO-4 `plan-approval.md` | Rebase and edit order done; merge order and rollback apply at merge | `ISO6_BASE` `b521398`; c6 after gate 2; the M-e command in the draft description |
| Studio Vitest 182 (124 + 58); admin suite +1; nothing else changes | 5.2, 5.3 | Done locally; M-a and M-b Pending CI | `npm test`: 182 passed; admin: 637 of 637 |
| The live run against the real servers: inside, build machine, outside | Refinement plan line 217; owner answer 3 ("Mark the live run as open for Phase D") | Moved: ISO-6b, Phase D | — |
| O-13: allow-list on, or the "only barrier" text recorded | `ENGINEERING_STANDARDS.md` O-13 | Moved: owner decision, open; applied in ISO-6b | — |
| GAP-37 and ISO-6 closed | Refinement plan lines 113 and 217 | Moved: ISO-6b, Phase D | — |

Nothing here says or implies that GAP-37, ISO-6, the allow-list or "the build machine on the
list" is met (C-10). "Done locally" means the simulation and the stand-ins, and those are evidence
for the script and the route list only.


## Test round 1: CHANGES NEEDED, and the answers (developer, round 2)

The finding numbers refer to `docs/changes/ISO-6/test-report.md`, Round 1. That file is the
tester's record. It is left untracked here, and the orchestrator commits it. This is the first of
the two allowed test returns.

### Step 0: the C-10 merge-time rebase onto `df11307`

The owner merged ISO-4 ("Yes, merge #92"), squash-merged as `df11307` on
`origin/rebuild/dotnet-platform`. Base CI, Security and Workflow lint passed on that commit,
according to the orchestrator.

```
$ git fetch origin
$ git log --oneline -1 origin/rebuild/dotnet-platform
df11307 ISO-4: The admin API drops the public form routes and answers only on its own host (#92)
$ git diff --stat b521398 df11307          (empty: the trees are identical)
$ git rebase --onto df11307 b521398 change/ISO-6
Successfully rebased and updated refs/heads/change/ISO-6.
$ git merge-base change/ISO-6 origin/rebuild/dotnet-platform
df11307 ISO-4: The admin API drops the public form routes and answers only on its own host (#92)
```

**`ISO6_BASE` = `df11307`.** It is now `origin/rebuild/dotnet-platform`, so M-e's rebase is done.
`git log --oneline df11307..change/ISO-6` lists only ISO-6's commits. The gate-2 scope diff is now
`df11307...HEAD`.

| Before (on `b521398`) | After (on `df11307`) | Commit |
|---|---|---|
| `0c84b43` | `aef0aca` | Records |
| `4ced032` | `43582ab` | c1 (red) |
| `edfa921` | `9aeed94` | c2 |
| `9665658` | `ff2c8e2` | Run 1 record |
| `7f673b0` | `f9824d5` | c2 timeout fix |
| `1725559` | `f64a818` | Run 1 record |
| `2626bef` | `f0e1a4d` | Run 1 record |
| `c1a1f00` | `92de17f` | c3 (red) |
| `95fbe31` | `68521cc` | c4 |
| `4e04cd3` | `c9ed296` | c5 |
| `56abc59` | `cfb3c02` | c6 |
| `7ac61c4` | `1e8497e` | Run 2 record |

The SHAs earlier in this file are the old ones; this table maps them.

The round 2 commits, on top of these:

| SHA | Subject |
|---|---|
| `cfd887f` | ISO-6: Add failing tests for TLS failures and unsendable route templates (red) |
| `caddac8` | ISO-6: Count a TLS failure as an answer, and refuse unsendable route templates |
| this file's commit | ISO-6: Record test round 1's answers |

```
$ git diff --name-only df11307...HEAD
api/tests/DigitalHub.Api.Tests/ExposureRouteListTests.cs
deploy/README.md
deploy/allow-list/studio-ipsecurity.config.template
deploy/allow-list/studio-security-group.template.json
deploy/exposure/admin-routes.json
deploy/exposure/exposure-test.d.mts
deploy/exposure/exposure-test.mjs
deploy/local-two-hosts/allow-list-gate.d.mts
deploy/local-two-hosts/allow-list-gate.mjs
deploy/local-two-hosts/sim-env.ts
deploy/local-two-hosts/start.ts
docs/changes/ISO-6/implementation.md
docs/changes/ISO-6/plan-approval.md
docs/changes/ISO-6/plan-review.md
docs/changes/ISO-6/plan.md
docs/security-deployment.md
studio/test/exposure.test.ts
studio/tsconfig.node.json
```

These are exactly the 4.1 files plus the records. That held before round 2's fixes (on
`1e8497e`), and it still holds after them, because round 2 touches only those files.

### M-1 (Major): a TLS failure counted as "no answer". Fixed, failing test first

**Where the fix fits the plan.** Plan 3.1 already defines "No answer" as "connection refused, reset
or closed with no status line, or the timeout". The script did not follow that definition, so the
fix brings it into line. It needs no plan change.

The new tests are **assertions inside existing cases**, as C-5.3 did for T-16. No case is added,
so the counts stay 58 Vitest cases and 182 in all, as C-5 fixes them.

- **T-6, cases "a listener answering 403 fails" and "a listener answering 200 fails".** Each case
  also runs blocked mode against an `https` stand-in at `https://studio.localhost`. It asserts:
  - the stand-in accepted the connection;
  - `ok` is false;
  - both B probes fail, with a reason naming TLS.
- **T-8, case "a listener fails".** It also runs `--closed https://127.0.0.1:<port>` against the
  `https` stand-in, whose certificate names `studio.localhost` and not the address. That is the
  tester's step 2. It asserts:
  - the stand-in accepted the connection;
  - `ok` is false;
  - only C fails, with a reason naming TLS.
- **The `https` stand-in** uses a throwaway self-signed P-256 certificate, made at test time with
  `node:crypto` and a short DER encoder in the test file. No key or certificate is committed, and
  no `openssl` binary is needed. Nothing trusts the certificate, so the runner gives up during the
  handshake, after the server has accepted TCP and sent its certificate.

**Red, at `cfd887f`:**

```
$ npx tsc -b                                                  (exit 0)
$ npx vitest run test/exposure.test.ts --reporter=verbose     (exit 1)
 × T-6 blocked mode passes only when the Studio gives no HTTP answer: a listener answering 403 fails
 × T-6 blocked mode passes only when the Studio gives no HTTP answer: a listener answering 200 fails
 × T-8 --closed: a listener fails
 × T-11 refuses bad arguments before sending anything: an entry whose template starts with /
AssertionError: expected true to be false // Object.is equality      (T-6 at line 288, T-8 at line 319: tlsRun.ok)
AssertionError: expected undefined to be an instance of Error        (T-11, m-4, line 399)
      Tests  4 failed | 54 passed (58)
```

Each fails on its own new assertion. The "stand-in accepted the connection" assertion comes first,
and it passed.

**Fix, in `caddac8` (`deploy/exposure/exposure-test.mjs`):**

- `isSilent(answer)` is true only for these errors: `ECONNREFUSED`, `ECONNRESET`, `ECONNABORTED`,
  `EPIPE`, `ETIMEDOUT`, the script's own timeout, and a close with no status line.
- B, C, W-H and W-E pass "no answer" only when `isSilent` holds. Any other failure fails the probe,
  P-5. On `https` the reason reads `TLS failure after the server accepted the connection (<code>):
  not "no answer"`. On `http` it says the failure was not a refusal, reset, close or timeout.
- A reset still counts as silence, whether or not TLS had finished. That keeps IIS
  `denyAction="AbortRequest"` over `https` and the gate stand-in (ECONNRESET) working as before.
- TLS now checks the certificate against the entry's host name, whatever address it connects to.
  It sends no SNI for an IP-address origin: RFC 6066, and Node's DEP0123 warning, which the first
  check printed.
- `deploy/README.md` and runbook row 4 now say what "no answer" means, and that a TLS failure on B
  or C means the address accepted the connection.

**Green, at `caddac8`:**

```
$ npx tsc -b                                                  (exit 0)
$ npx vitest run test/exposure.test.ts --reporter=verbose     (exit 0)   Tests  58 passed (58)   (58 cases marked passed, 0 failed)
$ npm test                                                    (exit 0)   Tests  182 passed (182)
```

A scratch check (scratchpad, not committed) ran blocked mode with `--closed https://` against an
`http` listener and against a port with nothing listening:

```
B / pass - no answer
B /api/v1/auth/me pass - no answer
C / fail - TLS failure after the server accepted the connection (EPROTO): not "no answer"
C / pass - no answer
```

**On the real stack, the simulation re-run with the fixed script.**

Before the run:

- `iso5-l0.sh` printed `L0: CLEAR`.
- `netstat` showed 4261 to 4266 free.

The launcher, `node deploy/local-two-hosts/start.ts --reset-e2e --no-build` (PID 46844):

- reused run 2's builds, because the tree is unchanged since then;
- reset `_E2e`;
- printed the ready lines.

| Run | Command (as in 5.2) | Exit | Result |
|---|---|---|---|
| R-2 | inside, `--closed http://127.0.0.1:4266` | 0 | `exposure: 87 probes, 0 failed`; `residual m-4: 400` |
| R-3 | entries swapped | 1 | `exposure: 86 probes, 82 failed` |
| R-5 | gate `--allow 127.0.0.2` on 4266; blocked mode | 0 | `B: 2 probes, 0 failed`. The gate's reset is still silence |
| R-5 | the same gate; answer mode | 1 | `exposure: 86 probes, 6 failed`: S-1 to S-5, each `no HTTP answer (ECONNRESET)` |
| R-6 | `--closed http://127.0.0.1:4263` | 1 | `C: 1 probes, 1 failed` |
| New | `--closed https://127.0.0.1:4263` (a TLS client against the public API's plain-`http` port) | 1 | `FAIL C GET / ... reason=TLS failure after the server accepted the connection (EPROTO): not "no answer"`. The old script would have passed this probe |

R-8 then stopped only the gate task and the launcher's tree (`taskkill //PID 46844 //T //F`),
terminating 38776, 28868, 12684, 8020, 47400, 37068, 13776 and 46844. Afterwards `netstat` showed
4261 to 4266 free (exit 1). R-4 and R-7 were not repeated, because nothing they exercise changed.

### m-1 (Minor): the timeout fix `7f673b0` (now `f9824d5`) had no failing test first

This is recorded as it happened:

- The fix went in after c2, outside the approved c1 to c6 order.
- It was reported in this file before the fix (run 1, "Found after c2, reported before the fix").
- It was **not** taken to the tech lead as a stop first, and it had **no failing test before
  it**.
- That departs from P-4 and from gate 1's "a state that neither file foresees is a stop". It is
  put to gate 2 for its ruling.

**A test for the connect or lookup timeout is not added.** The fix changed only the phase before
the socket connects: name lookup, and a SYN that is dropped. A deterministic unit test of that
phase would need one of two things:

- a hook to replace the DNS lookup, which means a new option or export: an interface change the
  plan does not list;
- an address that drops packets, which depends on the network.

The idle-socket timeout, after the connection is made, already worked before the fix, so a silent
stand-in cannot tell the old code from the new.

So no test is added. Fitting one into an existing case would test only the idle path, and would
look like more cover than it gives. Two pieces of evidence remain:

- run 1's scratch reproduction: a stubbed lookup showed no timeout within 2000 ms before the fix;
- the tester's measurement: 255 ms for a run with a hanging `--closed` at `--timeout-ms 200`.

### m-2 (Minor): R-3's 401 count. Corrected

The C-7 list under run 2's R-3 now reads **58 W-R probes**: 57 `unauthorized`, and
`GET api/v1/build/content`. Recounted from run 2's R-3 detail output, 58 W-R probes got 401 and 6
W-X probes did. With login (400), logout (204) and `/health` (200), that makes 61 of 61. C-7's
conclusions do not change: no admin 404, and no 405.

### m-3 (Minor): CI's Semgrep does not scan `deploy/`. Recorded as a follow-up

- **Proposed follow-up F-ISO6-3:** add `deploy` to `run-semgrep.sh`'s roots, and to its golden copy
  `run-semgrep.expected.sh`. That is a security-workflow change, so it is outside ISO-6, and no
  workflow is changed here.
- Until then, M-d's "Semgrep `0 new`" covers `api`, `website`, `studio`, `packages` and
  `.github/security`, **not `deploy/`**.
- The tester's local scan of `deploy/`, with the same packs, gave 0 results, against
  `1e8497e`'s code.

### m-4 (Minor): a route-list template the client cannot send. Fixed, with a test

- **Test:** T-11's case "an entry whose template starts with /" also checks the route list
  `[{"method":"GET","template":"api/v1/x y"}]`. No case is added. It is red at `cfd887f`, as
  quoted above.
- **Fix (`caddac8`):** `parseArgs` rejects any entry whose filled path holds a character outside
  printable ASCII without a space, with the message `route list <file>: entry <n> has template
  <template>, which cannot be sent as a request path`. The command exits 2, before any request is
  sent.
- **Green:** 58 of 58 at `caddac8`.
- None of the 61 committed templates is affected: T-13 is green.

### The tester's notes

- **N-1** (F-ISO4-3's scope) is for gate 2.
- **N-2** (the records commit has no body) is left as it is. Rewriting it would change shared
  history.
- **N-3** (Vite's `/api` prefix is case-sensitive) was already carried to ISO-6b.
- **N-4** is answered with one line in `deploy/README.md`'s owner steps: after the simulation,
  rebuild the website before the next local end-to-end run.

### Checks re-run in round 2

| Check | Result |
|---|---|
| `npx tsc -b` (Studio) | exit 0 |
| `npx vitest run test/exposure.test.ts` | 58 passed (red 4 of 58 at `cfd887f`) |
| `npm test` (Studio) | 182 passed |
| `dotnet build DigitalHub.slnx -c Release` | 13 warnings (the same 13), 0 errors |
| X-1, after `L0: CLEAR` | 1 of 1 passed on `df11307` |
| The full admin suite | Not re-run. No .NET file changed in round 2, and `git diff b521398 df11307` is empty, so run 2's 637 of 637 on the same tree stands. CI `api` (M-b) runs it again |
| R-2, R-3, R-5, R-6, and the new `https` `--closed` probe | As in the table above |
| `npm audit` | Not re-run. No dependency changed |
| Semgrep, gitleaks, actionlint | Not run locally. CI's Security and Workflow lint (M-d) run them. For Semgrep and `deploy/`, see m-3 |

### Hand-offs: changes since run 2

- The hand-offs in run 2's "Hand-offs (C-9)" stand.
- **New:** follow-up F-ISO6-3 (Semgrep roots, m-3) is proposed.
- **Changed:** the draft pull request description's merge line now reads: "Rebased on ISO-4's merge `df11307`; ISO-4 merged on 3 December 2026, so ISO-6 merges on a later day (ISO-4 C-12)", and it names F-ISO6-3.
  and ISO-6 already sits on `df11307`. That line now reads: "Rebased on ISO-4's merge `df11307`;
  ISO-4 merged on 3 December 2026, so ISO-6 merges on a later day (ISO-4 C-12)."

### Coverage rows changed in round 2

| Item | Source | Status | Evidence |
|---|---|---|---|
| "From outside the list, the Studio host does not answer": probe B, and the public API's address closed (probe C), cannot pass on a TLS failure | Plan 3.1 "No answer"; P-5; test round 1 M-1 | Fixed; the probe and the stand-in only, and the proof still moves to ISO-6b, Phase D | T-6 and T-8 TLS assertions red at `cfd887f`, green at `caddac8`; R-6's `https` probe on the simulation |
| An unsendable route template is a usage error, exit 2, before any request | Plan 3.1; P-5; test round 1 m-4 | Fixed | T-11 case 16, red at `cfd887f`, green at `caddac8` |
| `--timeout-ms` covers connecting and name lookup | Run 1's finding; test round 1 m-1 | Fixed in `f9824d5`; no unit test (the reason is in m-1); for gate 2 | Run 1's scratch reproduction; the tester's measurement of 255 ms |
| Semgrep covers `deploy/` | Test round 1 m-3 | Moved: proposed follow-up F-ISO6-3 (a security-workflow change) | The tester's local scan: 0 results |

Every other row of run 2's coverage table stands. Where those rows quote SHAs, the mapping table
above converts them.

Status: READY FOR TEST
