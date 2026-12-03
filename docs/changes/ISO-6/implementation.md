# ISO-6 implementation, part 1: c1 and c2 (paused before c3)

- Change: ISO-6 part 1. Branch `change/ISO-6`, worktree `D:\work\DigitalHub\dh-platform-claude-iso-6`.
- Developer, 3 December 2026.
- Plan: `plan.md` round 2, `plan-review.md` (round 2 `Verdict: APPROVED`), `plan-approval.md`
  (`Verdict: APPROVED`, conditions C-1 to C-12, Minors R2-F1 to R2-F5 folded in as ruled).
- This run: **c1 and c2 only**, as the orchestrator directed. They touch only new files and the one
  `studio/tsconfig.node.json` `include` line, and need no database.
- **Paused before c3** (the rebase onto `change/ISO-4`). ISO-4 is in independent testing at
  `d679abc` in `dh-platform-claude-iso-4-test`, and its tester may be using
  `DigitalHubContent_Test` and `DigitalHubContent_E2e`. So no rebase was done, and nothing that
  touches either database was run.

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

## NOT RUN in this run, with the reason and what covers it

| Check | Why not run | Covered by |
|---|---|---|
| 5.0 step 3: rebase onto `change/ISO-4`, record `ISO6_BASE` | The orchestrator's instruction: pause before c3. ISO-4 is in independent testing at `d679abc` | The next run, on the orchestrator's go-ahead (C-1.3) |
| C-11 watch before c3 | Run at step 1 above; to be run again before c3 | The next run |
| T-13 and X-1 (red at c3, green at c4) | c3 and c4 come after the rebase | The next run; CI `studio` (M-a) and `api` (M-b) |
| 5.2 checks 6 to 8 (Release build, X-1, admin suite on `DigitalHubContent_Test`) | After the rebase, and only with the orchestrator's confirmation that no other session writes `_Test` (C-6); ISO-4's tester may be using it now | The next run under C-6; CI `api` (M-b) |
| 5.2 checks 9 to 16, R-1 to R-8 (the local two-host run on `DigitalHubContent_E2e`, ports 4261-4266) | c5 is not written; and only with the orchestrator's confirmation that no other session uses `_E2e` and that 4261-4266 are free (C-6) | The next run under C-6. No CI job runs the simulation (4.2) |
| End-to-end (Playwright) | No `studio/e2e` change; and `_E2e` may be in use by ISO-4's tester | CI `studio` (M-a) |
| Website builds and checks | No `website/` change | CI `website`, `website-browser`, `section-compare` (M-c) |
| actionlint, gitleaks, Semgrep | Not run locally (5.2) | Security and Workflow lint (M-d) |
| The live run against real servers | Part 1 cannot run it | ISO-6b, Phase D |

No process was left running: the stand-ins and gates in the tests listen on port 0 and are closed
in `afterEach`, and the scratch run closed its own two servers. No 42xx port was used.

## Hand-offs (C-9), as they stand now

- **TL-2, `admin-routes.json` regeneration.** After ISO-6 merges, any change that adds, removes or
  re-templates an admin route regenerates `deploy/exposure/admin-routes.json` in its own pull
  request, from X-1's failure message (which prints the expected file text). A change already in
  flight does it at its B-3 rebase. X-1 blocks at once; there is no `EXPOSURE_ROUTES_BLOCKING_FROM`.
  (X-1 and the file arrive at c3 and c4.)
- **GAP-23** extends or replaces `admin-routes.json` and repoints `--routes` (4.2).
- **Proposed follow-ups:** F-ISO6-1 (turn `AllowEmptyHosts` off, if a Phase D W-E or C probe ever
  fails) and F-ISO6-2 (share the `_E2e` reset between `start-api.ts` and the launcher).
- **F-ISO4-1** (the admin API's `KnownProxies` behind ARR) is still open; it goes into the runbook
  at c6.
- **The C-7 list** comes from R-3, at c5. Not yet measured.

## Notes for the tester

- The 5.0 table's c1 and c2 columns hold: 54 red and 3 green at `7755c18`, 57 green at `02f6fe8`
  and at `af556f3`.
  To see the red run, check out `7755c18` and run
  `npx vitest run test/exposure.test.ts --reporter=verbose` in `studio/`.
- G-1 and G-2 wait 1.5 s each at c1, by design: the stub holds the socket, and the tests assert on
  what arrived within that wait.
- A few assertions go beyond the plan's wording, inside the planned cases (no case added): L-1 also
  asserts that `ConnectionStrings__ContentAdmin` does not reach the admin API; T-4, T-5, T-7, T-8
  case b, T-15 cases a and c, and T-16 case a assert the exact set of failed groups, not only that
  the named group failed; T-16 case a asserts all four W-H and W-E reasons name the host-filtering
  text.
- A-2's placeholder rule: every `<...>` inside a quoted value must be one `<UPPER_CASE>` token, and
  nothing else in that value may be `<` or `>`. That is how `"<BUILD_MACHINE_ADDRESS>/32"` passes.
- `sim-env.ts` is unit-tested only. The launcher that uses it, `start.ts`, comes at c5.

## Coverage table

| Item | Source | Status | Evidence |
|---|---|---|---|
| The exposure test takes the website and Studio host names and base URLs as parameters, and runs against real servers as committed: `--layout`, `--website-405` and `--foreign-host-400` are runner-stated, printed and tested options (T-14, T-15, T-16); any other unforeseen answer fails closed and goes through review in ISO-6b, not a script edit (3.1) | Owner answer 3; ISO-6 brief item 1; plan review F-2; R2-F5 | In progress: script and stand-in tests done | `02f6fe8`; T-1, T-14, T-15, T-16 green at c2 (57 passed), red at c1 (`7755c18`). The run against the simulation is c5 (R-2) |
| Through the website's domain, W-R and W-X need 404 as GAP-37 says; a forward refused only by the admin API's host filtering fails, and any W-R or W-X 400 reads "possible forward" (T-2 case 4, C-4); the 405 option needs the website's positive shape (T-2 case 5, T-14); W-H and W-E refuse any 400 by default, and `--foreign-host-400 accept` prints its residual (T-16, with W-E and W-X asserted, C-5.3) | GAP-37 Done when; ADR 0001 point 6; plan review F-1; R2-F2, R2-F5 | Done on stand-ins | T-2 (5 cases), T-14 (3), T-16 (2): red at `7755c18`, green at `02f6fe8` |
| An empty, missing or malformed route list is a usage error, exit 2, before any request (T-11, T-17) | P-5; plan review F-3 | Done on stand-ins | T-11 (16 cases) and T-17: red at `7755c18`, green at `02f6fe8`; the by-hand run above exits 2 |
| The Studio host does not serve the two forms (S-5), robust to ISO-4's 404-or-405 ruling (T-18) | ADR 0001 point 5; the orchestrator's ISO-4 input (2.6) | Done on stand-ins; on the simulation at c5 | T-18 (4 cases): red at `7755c18`, green at `02f6fe8`. R-2 and R-4 pending (c5) |
| Through the website's domain every admin route and the extra paths are refused (W-R, W-X), on the simulation | GAP-37 Done when; refinement plan line 217 | Planned (c5, R-2) | Needs `admin-routes.json` (c4) and the simulation (c5) |
| Through the website's domain the two forms answer, and only they do (F-1 to F-4), on the simulation | Refinement plan line 217 | Planned (c5, R-2) | Stand-in tests T-1 and T-3 green at `02f6fe8` |
| The Studio host still answers, and the admin API answers there (S-1, S-2), on the simulation | GAP-37 Done when | Planned (c5, R-2) | Stand-in tests T-1 and T-5 green at `02f6fe8` |
| The admin API refuses the website's host behind the Studio entry (S-4); a wrong deploy value shows | ISO-4 approval "Risk"; ISO-5 R2-F1 | Planned (c5, R-2, R-4) | Stand-in test T-4 green at `02f6fe8` |
| Empty-`Host` requests: judged on the website (W-E), recorded on the Studio (S-E) | ISO-4 C-7, m-4 | Done on stand-ins; on the simulation at c5 | T-7, T-16 and T-1 (`residual m-4` line) green at `02f6fe8` |
| The build machine's route is reachable from inside the list (S-3); runbook step 3(b) | Refinement plan line 217; O-13 row | Planned (S-3 on the simulation at c5; the live part moves to ISO-6b, Phase D) | S-3 in T-1 green at `02f6fe8` |
| The public API's own address is not reachable (`--closed`, probe C) | ISO-5 plan line 463 | Planned (local negative control R-6 at c5; the live check moves to ISO-6b) | T-8 green at `02f6fe8` |
| "From outside the list, the Studio host does not answer": the probe (B) and the gate stand-in demonstration (R-5) | Refinement plan line 217 | Planned. The probe and the stand-in only; the proof moves to ISO-6b, Phase D | T-6 and G-1 to G-3 green at `02f6fe8` (a stand-in, not GAP-37 evidence). R-5 at c5 |
| The exposure test is not vacuous and writes nothing (T-1 to T-12, T-14 to T-18; R-3, R-6) | This plan 3.1 | Stand-in part done; R-3 and R-6 planned (c5) | T-9, T-10 and every fail case red at `7755c18`, green at `02f6fe8` |
| The admin route list is complete and guarded against drift (X-1, T-13) | This plan 3.2; GAP-23 hand-off | Planned (c3, c4, after the rebase) | NOT RUN: paused before c3 |
| The local two-host simulation: website, public API, Studio and admin API as two hosts on 4261-4266, on `_E2e`, with no system change (R-1, R-4, R-7, L-1 to L-4); which groups discriminate locally is labelled (3.3); the `_E2e` ownership warnings are in `deploy/README.md` | Owner answer 2; ISO-6 brief item 2; plan review F-5, F-8, F-9 | Settings done (L-1 to L-4); launcher, README and runs planned (c5) | L-1 to L-4 red at `7755c18`, green at `02f6fe8`. `launcherUsage` carries C-8's four points |
| The allow-list is configuration that is OFF until O-13, with the build machine, and no invented address (A-1, A-2) | Owner answer 3; ADR 0001 point 5; ISO-6 brief item 3 | Templates committed, placeholders only; nothing applied; the allow-list stays OFF (O-13 open) | A-1 green throughout; A-2 red at `7755c18`, green at `02f6fe8`; both templates at `02f6fe8` |
| Runbook steps in `docs/security-deployment.md`, written after ISO-4's c4 and the rebase | Owner answer 3; ISO-4 C-11 | Planned (c6, after ISO-4's gate 2, C-1.5) | — |
| ISO-5's seven Phase D checks are runbook rows | ISO-5 `delivery-approval.md`, "Phase D checks (ISO-6)" | Planned (the rows at c6; the checks move to ISO-6b) | — |
| O-a: the real `PUBLIC_FORMS_API_URL` is a runbook value row | ISO-5 O-a | Planned (c6; the value moves to the Phase D checklist) | — |
| F-ISO4-1 is carried into the runbook, open | ISO-4 plan 9 | Planned (c6; the decision moves to Phase D) | — |
| ISO-4 C-10, C-11 and C-12: rebase, edit order, merge order, rollback order | ISO-4 `plan-approval.md` | In progress: c1 and c2 touch no ISO-4 file; the rebase is paused | 5.0 step 1 output above |
| Studio Vitest 182 (124 + 58); admin suite +1; nothing else changes | 5.2, 5.3 | 181 at c2 (124 + 57), as planned for c2; 182 and the admin +1 come at c4 | `npm test`: `Tests 181 passed (181)` at `02f6fe8`. M-a and M-b Pending CI |
| The live run against the real servers: inside, build machine, outside | Refinement plan line 217; owner answer 3 ("Mark the live run as open for Phase D") | Moved: ISO-6b, Phase D | — |
| O-13: allow-list on, or the "only barrier" text recorded | `ENGINEERING_STANDARDS.md` O-13 | Moved: owner decision, open; applied in ISO-6b | — |
| GAP-37 and ISO-6 closed | Refinement plan lines 113 and 217 | Moved: ISO-6b, Phase D | — |

Nothing here says, or implies, that GAP-37, ISO-6, the allow-list or "the build machine on the
list" is met (C-10).

## Next, on the orchestrator's go-ahead

1. C-11 watch again; then `git rebase change/ISO-4 change/ISO-6` (C-1.3); record and quote
   `ISO6_BASE` from `git merge-base` with its subject; quote `git log --oneline -8`.
2. Re-run 5.2 checks 2 to 4 on the rebased head.
3. c3 (red X-1 and T-13), c4 (`admin-routes.json`), under C-6 for `_Test`.
4. c5 (`start.ts`, `deploy/README.md`) and R-1 to R-8, under C-6 for `_E2e` and ports 4261-4266.
5. c6 only after ISO-4's gate 2 (C-1.5).

Status: PAUSED BEFORE c3, awaiting the orchestrator's go-ahead (c1 and c2 done; no rebase; no database touched)
