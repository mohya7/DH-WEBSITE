# deploy/: the deployed-isolation kit (ISO-6, part 1)

This folder holds what proves, from outside, that the public website and the Studio are kept apart
as ADR 0001 says. It has four parts:

- the **exposure test**, which runs against any two host names;
- the **admin route list** it probes;
- a **local two-host simulation**, which stands in for the two servers before they exist;
- the **allow-list templates**, which stay **OFF** until the owner answers O-13.

Part 1 (ISO-6) closes nothing. The live run against the real servers, closing GAP-37 and ISO-6, is
**ISO-6b, Phase D**. Nothing here is deployed or applied by any script.

| File | What it is |
|---|---|
| `exposure/exposure-test.mjs` | The exposure test. Node 22 or later, built-ins only, no install |
| `exposure/exposure-test.d.mts` | Its types, for the Studio typecheck |
| `exposure/admin-routes.json` | Every admin API `(method, template)`, sorted. Guarded by `ExposureRouteListTests` (X-1) |
| `local-two-hosts/start.ts` | The simulation's launcher |
| `local-two-hosts/sim-env.ts` | The simulation's process environments, its `_E2e` reset and its arguments |
| `local-two-hosts/allow-list-gate.mjs` | A TCP gate that **stands in** for the Studio's network edge |
| `allow-list/studio-ipsecurity.config.template` | IIS `ipSecurity` for the Studio site. Placeholders only |
| `allow-list/studio-security-group.template.json` | An AWS security-group ingress document. Placeholders only |

Tests: `studio/test/exposure.test.ts` (Vitest, in the Studio's `npm test`) and
`api/tests/DigitalHub.Api.Tests/ExposureRouteListTests.cs`.

## The admin route list

`exposure/admin-routes.json` must equal the admin API's endpoints. X-1 fails on any difference, and
its failure message prints the file's new text. **A change that adds, removes or re-templates an
admin route regenerates this file from X-1's message, in its own pull request**. A change already in
flight does it when it rebases. GAP-23 may later extend this file or replace it, and repoint
`--routes`.

## The exposure test

```
node deploy/exposure/exposure-test.mjs --website <url> --studio <url> [options]
```

| Option | Meaning |
|---|---|
| `--website <url>`, `--studio <url>` | Required. Each origin as visitors use it: scheme, host name, optional port, nothing else. The host name is sent as `Host`, and as SNI for `https`. The two host names must differ |
| `--website-connect <address:port>`, `--studio-connect <address:port>` | Connect here instead of resolving the host name, as `curl --connect-to` does. Used locally; left out in Phase D, where DNS decides |
| `--studio-expect answer\|blocked` | `answer` (default): run from inside the allow-list, or where there is none. `blocked`: run from outside the list; the Studio host must give no HTTP answer at all |
| `--layout separate\|shared` | `separate` (default): the two sites are on different servers, so the website's address must refuse the Studio host. `shared`: one IIS server holds both, so W-H may also get the Studio's own answer |
| `--website-405 strict\|accept` | `strict` (default): every admin route through the website's domain must get 404, as GAP-37 says. `accept`: for a non-`GET` probe, the website's own non-empty HTML 405 is also a refusal. **This departs from GAP-37** |
| `--foreign-host-400 refuse\|accept` | `refuse` (default): a request with the Studio's `Host`, or with no `Host`, on the website's address must get 404 or no answer. `accept`: a 400 that is not JSON is also a refusal. **This leaves a residual** (below) |
| `--closed <url>` | Repeatable. An address that must give no HTTP answer: in Phase D, the public API's own binding, and the Studio server's raw address if O-13 is on |
| `--routes <file>` | The route list. Default `exposure/admin-routes.json` |
| `--timeout-ms <n>` | Per probe, from before connecting. Default 5000 |

Exit 0: every probe passed. Exit 1: a probe failed. Exit 2: a usage error, and nothing was sent. An
empty, missing or malformed route list is a usage error.

**What it sends.** It never sends `Authorization`, `Cookie` or `X-Build-Token`, and it posts only
invalid form bodies, so nothing is stored or mailed. It never follows a redirect. Its probes are:

- **W-R:** every admin route, through the website's domain.
- **W-X:** ten extra paths: `/health`, sign-in, the build route, a missing `/media` file,
  `//api/v1/settings`, and four tricky spellings of the form path.
- **F-1 to F-4:** the two forms answer through the website, and other verbs and words stop at the
  public API.
- **W-H:** the Studio's `Host` on the website's address.
- **W-E:** `HTTP/1.0` with **no `Host` header**, on the website's address.
- **S-1 to S-5:** the Studio answers, the admin API answers there, the build route is reachable, the
  admin API refuses the website's host, and the Studio host serves no form.
- **S-E:** no `Host` on the Studio, recorded and not judged.
- **B** (blocked mode) and **C** (`--closed`): no answer at all.

"No answer" means only this: the connection was refused, reset, or closed with no status line, or
the timeout ran out. A TLS failure, such as a certificate the runner cannot verify or one that names
another host, is **not** "no answer". The server accepted the connection, so the probe fails. This
matters for `--closed https://<address>`, where a certificate names the host and not the address.

**The empty-`Host` residual (m-4, F-ISO4-3).** Host filtering on both APIs lets through a request
with **no `Host` header, or an empty one**. An `HTTP/1.1` request with an empty `Host:` header
passes host filtering too, and gets 200 on `/health`. The exposure test probes only the first
form: `HTTP/1.0` with no `Host` header (W-E, S-E). It does not send `HTTP/1.1` with an empty
`Host:`. Phase D reads the W-E result as covering the missing header only. Follow-up F-ISO6-1
(turning `AllowEmptyHosts` off) covers both forms.

**The options' departures, for ISO-6b.**

- `--website-405 accept` rests on this: the admin API answers an anonymous request with 401 from
  its fallback policy, before routing could give a 405. ISO-4's H-3 evidence is "anonymous contact
  -> 401; anonymous apply -> 401". The empty-body check that tells the admin API's routing 405 from
  the website's HTML 405 is a **stand-in check only**. On IIS, `existingResponse="Replace"` would
  replace a forwarded body. If ISO-6b closes GAP-37 on a run that used `accept`, that needs the
  owner's words and a D-NNN entry, not only ISO-6b's gate 1.
- `--foreign-host-400 accept` in ISO-6b needs its gate 1, with the IIS site and binding list quoted.
  Under `accept`, a second site on the website's address that forwards to the admin API **without**
  keeping `Host` would get the admin API's host-filtering 400. W-H and W-E would then pass. The run
  prints this as its `note:` line.
- Any 400 on a W-R or W-X probe, with or without the host-filtering text
  (`Bad Request - Invalid Hostname`), is reported as a **possible forward**. It stops go-live.

**The cost of a run**, from the runner's address:

- one contact submission against the contact limit (10 an hour);
- one `build-content` request against its limit;
- under `--layout shared`, W-H's `GET /api/v1/build/content` may also reach the admin API's
  `build-content` limit;
- on a Studio entry still running an admin build from before ISO-4, S-5's contact `POST` reaches
  the old handler's limiter (and S-5 fails).

### In Phase D (ISO-6b)

Each run states `--layout`, `--website-405` and `--foreign-host-400`, and its command and whole
output go into the Phase D checklist. A failed probe stops go-live. A result none of the options
foresees is a finding for review, not a reason to edit the script or to pick an option. The runbook
is `docs/security-deployment.md`, section "Studio host: allow-list and exposure test (ISO-6)".

## The local two-host simulation

> **Read first.** The simulation is an **end-to-end-class run**. On every start it **drops and
> recreates `DigitalHubContent_E2e`** and owns it while it runs.
>
> - **Do not start it while any end-to-end run is in progress**, whether local Playwright or an
>   agent's.
> - It is **not** the manual-review environment. Manual review stays on
>   `DigitalHubContent_Studio`, which the simulation never touches.
> - **Everything entered in it is disposable.** It is lost at the next start or the next
>   end-to-end run.
>
> The launcher refuses to start without `--reset-e2e`.

```
node deploy/local-two-hosts/start.ts --reset-e2e            # build everything, reset _E2e, start
node deploy/local-two-hosts/start.ts --reset-e2e --no-build # reuse the last builds
```

It needs what the end-to-end harness needs:

- `npm ci` in `website/` and `studio/`;
- the API's user-secrets connection (`ConnectionStrings:Content`, and `ConnectionStrings:PublicForms`
  for the `dh_public_forms` login);
- `sqlcmd`, and Windows sign-in with the elevated rights the harness uses;
- the `dh_public_forms` server login, which the owner creates (`docs/security-deployment.md`).

It builds the two APIs into `artifacts/two-hosts`, the website into `website/out`, and the Studio
into `studio/dist`. Then it resets `_E2e` as `studio/e2e/start-api.ts` does, and starts:

| Port | Process | Stands for |
|---|---|---|
| 4261 | `website/tools/serve-built.mjs` | The website server, `http://digitalhub.localhost:4261` |
| 4262 | `allow-list-gate.mjs`, list **off** | The Studio server's edge, `http://studio.localhost:4262` |
| 4263 | Public forms API, Production, `AllowedHosts=digitalhub.localhost` | The public API behind ARR |
| 4264 | `vite preview` of the built Studio | The Studio site on IIS, passing `/api` and `/media` to the API |
| 4265 | Admin API, `AllowedHosts=studio.localhost` | The admin API in the Studio site |

Every process binds to `127.0.0.1`. Each one's output goes to `artifacts/two-hosts/logs/`. The
launcher prints stage names only, never a connection string or password. Ctrl+C stops every process
it started, and nothing else.

Sign in to the Studio as `e2e-admin@digitalhub.test`, with the end-to-end test password in
`studio/e2e/env.ts`. If your browser does not find `*.localhost` names, add two hosts-file lines
(`127.0.0.1 studio.localhost` and `127.0.0.1 digitalhub.localhost`). That is a system change for you
to make; the exposure test does not need it.

The exposure test against the simulation:

```
node deploy/exposure/exposure-test.mjs --website http://digitalhub.localhost:4261 --website-connect 127.0.0.1:4261 --studio http://studio.localhost:4262 --studio-connect 127.0.0.1:4262 --closed http://127.0.0.1:4266
```

### What the local run can and cannot tell

| Group | Locally |
|---|---|
| W-R, W-X, F-1 to F-4, S-1 to S-5, C | **Discriminating.** A real misrouting on the simulation fails them. Swapping the two entry points fails, and so does `--closed` on the public API's port |
| W-H, W-E | **Pass by construction.** `serve-built.mjs` ignores `Host`, so they cannot fail here. They discriminate only in Phase D (and on the unit-test stand-ins) |
| S-E | Recorded only, by design |
| B | Only against the gate, which is a **stand-in**: it is not IIS `ipSecurity` or a security group, and it is not GAP-37 evidence |
| `--layout shared`, `--website-405 accept`, `--foreign-host-400 accept` | **Not exercised locally.** Tested on unit-test stand-ins only |

**Fidelity gaps:**

- Vite preview is not IIS.
- `public-forms-proxy.mjs` is not ARR.
- It is one machine, so the public API's port is reachable on loopback. Probe C proves the
  opposite only from outside, in Phase D.
- The website's canonical links point at `https://digitalhub.com.eg`, because the website build
  accepts `http` only for `localhost` and `127.0.0.1`.
- It uses `http`, not `https`, so there is no TLS and no SNI.
- The admin API runs as `Development`, for its user-secrets signing key, as in the end-to-end
  harness. ISO-4's Production-only start check is therefore not exercised. `AllowedHosts` is set
  explicitly instead.
- `//api/v1/settings` reaches a different path on `serve-built.mjs` than on IIS.
- There is no HTTP.sys, no real DNS, no second machine and no build machine.

## The allow-list templates (OFF until O-13)

The allow-list is **off**. Until the owner answers O-13, nothing is applied, and the Studio's
protection is host filtering, sign-in, rate limits and lockout. If O-13 is "yes", ISO-6b fills in
one template on the server. Never fill it in here.

- Choose the security group when the servers are separate, or IIS `ipSecurity` when one server is
  shared.
- Include the build machine.
- Keep `denyAction="AbortRequest"`, or the security group's silent drop. A 403 is an answer, and
  probe B fails on it.

The IIS template needs the "IP and Domain Restrictions" role service, and it is applied at server
level. Behind a load balancer, restrict at the balancer or security group instead. The
security-group template works only when the Studio has its own instance or load balancer. Also
remove any open rule on ports 80 and 443 from that group. `studio/public/web.config` must not carry
`ipSecurity` (test A-1).

## Owner steps (none needed for part 1's evidence)

- **Optional:** look at the simulation at `http://studio.localhost:4262` and
  `http://digitalhub.localhost:4261/contact`. Read the box above first.
- **Only if your browser cannot find those names:** add the two hosts-file lines above.
- **Only if the launcher stops at "public forms grants":** create the `dh_public_forms` server
  login.
- **After the simulation:** `website/out/web.config` forwards the forms to port 4263. Before the
  next local end-to-end run, rebuild the website as `studio/e2e/start-website.ts` says. The
  harness stops with that instruction until you do.
- **For ISO-6b:**
  - prepare the two servers;
  - decide the host names (D1);
  - answer O-13;
  - answer O-10, for staging.
