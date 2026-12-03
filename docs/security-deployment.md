# Security settings the deployment must apply

The API and the Studio set what they can in code. These items live outside the
application and the deployment has to apply them. Hosting is AWS, run by the dev
team.

## Database: the application login

The API connects with its own SQL login (`dh_content_app` locally), never with an
elevated account. In every content catalog the login uses, the elevated account
runs:

```sql
IF NOT EXISTS (SELECT 1 FROM sys.database_principals WHERE name = N'dh_content_app')
    CREATE USER [dh_content_app] FOR LOGIN [dh_content_app];
ALTER ROLE db_datareader ADD MEMBER [dh_content_app];
ALTER ROLE db_datawriter ADD MEMBER [dh_content_app];
DENY UPDATE, DELETE ON dbo.audit_log TO [dh_content_app];
```

- Read and write rows, no DDL (no `db_owner`, no `db_ddladmin`).
- **The audit log is append-only for this login.** The API only ever adds audit
  rows, so this DENY costs nothing, and someone who takes over the API host
  cannot erase what they did.
- The same lines run in CI (`.github/workflows/ci.yml`), the Studio end-to-end
  harness (`studio/e2e/start-api.ts`) and the parity tool
  (`api/tools/parity-snapshot.mjs`). `AuditLogPermissionTests` fails on a
  catalog where the DENY is missing.
- **Local catalogs that already exist** (`DigitalHubContent`,
  `DigitalHubContent_Test`, `DigitalHubContent_Studio`) need the `DENY` line run
  once with the elevated account. Until then `AuditLogPermissionTests` fails there.

## Database: the public forms login

The public forms API (`src/DigitalHub.PublicApi`, ADR 0001) connects with its own SQL
login, `dh_public_forms`. Its grants come from the migration
`AddPublicFormsRole`, which creates the role `dh_public_forms_role` with exactly:
INSERT on `contact_requests`; SELECT, INSERT, UPDATE on `application_counts`; SELECT on
`vacancies` and `site_settings`. The login and its membership are not in a migration,
because the password is a secret. After the migration, the elevated account runs:

```sql
-- master, once per server; the password comes from the server's secret store
CREATE LOGIN [dh_public_forms] WITH PASSWORD = N'<from the secret store>', CHECK_POLICY = ON;
-- each catalog the public forms API uses
CREATE USER [dh_public_forms] FOR LOGIN [dh_public_forms];
ALTER ROLE [dh_public_forms_role] ADD MEMBER [dh_public_forms];
```

- **Never** add this login to `db_datareader`, `db_datawriter` or any other role. Its
  only role is `dh_public_forms_role`.
- **What `PublicFormsPermissionTests` checks**, as the login the public API runs on.
  It proves these checks, and only these:
  - **Object grants.** The object-level permissions on every user object, in any schema,
    are exactly the six above. Objects that have a parent object, such as constraints and
    triggers, are not measured.
  - **Schema and database permissions.** The permissions on schema `dbo` and on the
    database are the same as those of a fresh user created without a login.
  - **Roles.** The login is not `sysadmin`. It is not in `db_owner`, `db_datareader`,
    `db_datawriter`, `db_ddladmin`, `db_securityadmin` or `db_accessadmin`. Its only
    database role is `dh_public_forms_role`.
  - **Every other table operation is refused.** SELECT, INSERT, UPDATE and DELETE on
    every `dbo` table, outside the six granted pairs, fail with error 229.
  - **Schema changes probed.** CREATE TABLE is refused with error 262. ALTER TABLE is
    refused on one table, `vacancies`, and TRUNCATE on one table, `contact_requests`.
- **What it does not check.** The test proves only the checks above. An administrator must
  not make any grant beyond the six, because many mistaken grants would leave the test
  green. These are examples, not a complete list:
  - IMPERSONATE grants on a user or a login;
  - ALTER, CONTROL or TAKE OWNERSHIP on a user or a role. CONTROL on a user reaches as
    far as impersonating it, for example CONTROL on `dh_content_app`;
  - grants on securables that are not objects: types, XML schema collections,
    assemblies, certificates and keys;
  - server roles other than `sysadmin`;
  - server-level permissions;
  - permissions on schemas other than `dbo`;
  - column-level grants. The object check ignores them, and it is not verified whether
    the table-wide probes catch a column-only grant.

  Follow-up F-ISO3-2 widens the test. Its exact assertion of the login's permissions would
  replace these examples.
- CI (`.github/workflows/ci.yml`, job `api`) runs the same statements, with two
  differences: a workflow-only password, and `CHECK_POLICY = OFF` on `CREATE LOGIN`,
  for its throwaway container. Locally the test login lives in `DigitalHubContent_Test`
  only, and its connection string is the user-secret `ConnectionStrings:PublicForms`.
- **Re-applying the migration after its `Down`:** `Down` removes the role's members and
  drops the role; the user `dh_public_forms` stays, with no permissions, which is
  harmless. A later `Up` creates the role with no member, so every form fails on that
  catalog until the elevated account runs the `ALTER ROLE ... ADD MEMBER` line again.
- Since ISO-4 the admin API serves neither form route and does not reference the
  forms library: the contact and apply forms run only in the public forms API, on
  `dh_public_forms`. `dh_content_app` takes no form writes from the internet.

## Sessions and passwords

Configuration (`appsettings.json`, override per environment):

| Setting | Default | Meaning |
|---|---|---|
| `Auth:AccessTokenMinutes` | 10 | Lifetime of an access token. |
| `Auth:RefreshTokenDays` | 14 | A session unused this long ends. Each refresh starts it again (the sliding idle window). |
| `Auth:SessionMaxDays` | 30 | A session ends this many days after its sign-in, however often it was refreshed. The user signs in again. |
| `Auth:ChangePasswordFailurePermitLimit` | 5 | Wrong current passwords per user per hour on change-password. |

- A password is refused if it is common: on the list in
  `api/src/DigitalHub.Api/Identity/common-passwords.txt` (10,001 entries, embedded
  in the API; source and licence in `common-passwords.LICENSE.txt`), a variant of
  one (case, trailing digits and symbols, leetspeak), or if it contains the
  user's email name or "digitalhub". This also applies to
  `Auth:InitialAdminPassword`: the API will not create the first admin with a
  common password. The length and character rules are unchanged.

Two behaviours are known and kept as they are:

- **A removed role keeps working for up to 10 minutes.** There is no endpoint
  that changes a user's role; if someone removes a role in the database, the
  user's current access token still carries it until it expires
  (`Auth:AccessTokenMinutes`). The next refresh reads the roles again and the
  new token no longer has it. Every request already checks that the user is
  active, the security stamp and the session (`SessionCheck`); to cut a user
  off at once, deactivate them or reset their password, which both end every
  session.
- **The change-password limit is per user, not per address.** After five wrong
  current passwords in an hour, change-password answers 429 for that user for
  the rest of the hour. Someone who already holds the user's access token can
  use that to stop the real user changing their password for up to an hour.
  An admin reset still works, and it ends that stolen session.

## API: response headers

- **No `Server` header from the API.** Kestrel's own `Server: Kestrel` banner
  is turned off in `Program.cs` (`AddServerHeader = false`, GAP-12, finding 9).
  This also covers the 400s Kestrel writes itself for malformed requests.
  `ServerHeaderTests` runs the API on real Kestrel and checks it.
- **The dev team, Phase D:** under IIS, IIS adds its own
  `Server: Microsoft-IIS/10.0` whatever Kestrel does. Remove it for the API
  site, for example with `<requestFiltering removeServerHeader="true" />` in the
  API's `web.config`, and confirm with the Phase D black-box probes that no API
  response carries a `Server` header.

## Studio: headers and routing

The Studio is a static build served by IIS on its own subdomain, with the API on
the same origin (`docs/phase-b-studio.md`, Hosting). `studio/public/web.config`
is copied into `studio/dist/` by the build and must be deployed with it. It sets,
on every Studio response:

| Header | Value |
|---|---|
| `Content-Security-Policy` | `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net; font-src 'self' data: https://fonts.gstatic.com https://cdn.jsdelivr.net; img-src 'self' data: blob:; connect-src 'self'; frame-src 'self'; child-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'` |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `X-Frame-Options` | `DENY` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), payment=()` |

- `style-src 'unsafe-inline'` is for Ant Design, which writes its styles at run
  time. Scripts stay `'self'` only.
- The draft preview is a `srcdoc` iframe sandboxed without scripts. It inherits
  this policy, so it loads only the website's stylesheets (Google Fonts, jsDelivr
  for the Tabler icon font, and the design files on the Studio's own origin). Its
  links point at the website because the preview writes absolute URLs, not
  because of `<base href>`, which `base-uri 'none'` refuses.
- Routing: client routes, including `/media` (the media library screen), load
  `index.html`; `/api/...` and uploaded files under `/media/...` are left to the
  API application. The rules are in a `<location inheritInChildApplications="false">`
  so they do not reach the API.
- Caching: `/assets/` and `/website-design/` are content-hashed and cached for a
  year (`immutable`); `index.html` is revalidated on every load.
- **The dev team:** if the Studio is served by something other than IIS (for
  example CloudFront in front of S3), set the same headers and the same routing
  there. HSTS is set where TLS ends, as for the API.

## Studio API: the required host

ISO-4 (ADR 0001, point 5). The admin API, which serves the Studio, answers only on
the Studio host.

- **`AllowedHosts` is must-set on the Studio API site.** Outside the `Development`
  and `Testing` environments the API refuses to start without it, and the message
  names the key. There is no default and no `*`; an unset environment is
  `Production` and is strict. The rule is the public forms API's, from the same
  shared check (`AllowedHostsSetting`): `;`-separated exact hosts, no blank entry,
  no spaces around an entry, no `*`, and no `0.0.0.0`, `[::]` or other unspecified
  address.
- **The value, for the layout described above** (the Studio and its API on the
  Studio's own origin, `/api/...` left to the API application): the API receives
  the Studio host directly, so `AllowedHosts` is the Studio host (decision D1).
- **If the Studio API is instead put behind ARR,** set `preserveHostHeader`
  explicitly, as for the public forms API above: with it on, the API receives the
  Studio host; with it off, the host in the proxy's target URL. `AllowedHosts` must
  be the host the API actually receives.
- **The build machine** calls `GET /api/v1/build/content` with that same host
  (O-13). A build that addresses the API by another name, or by IP address, is
  refused.
- **What is refused.**
  - A request whose `Host` is not in `AllowedHosts` gets 400, before routing,
    authentication or rate limiting. `X-Forwarded-Host` is not trusted, so it cannot
    change the host that is checked.
  - *Residual:* a request with no `Host` header, or an empty one, passes host
    filtering, because ASP.NET Core's `AllowEmptyHosts` is on by default: HTTP/1.0
    with no `Host` header, and HTTP/1.1 with an empty `Host:` header (which gets 200
    on `/health`). ISO-6's exposure test probes only the first form (W-E, S-E; see
    the next section); turning it off is not part of ISO-4 (follow-up F-ISO6-1).
  - On the Studio host, `/api/v1/public/contact` and `/api/v1/public/apply` are not
    served. They answer as any unknown path does: 401 without a session; with one,
    404 or 405 (a 405 has an empty body), or 403 `password_change_required` until a
    temporary password is changed.
- **`ForwardedHeaders:KnownProxies` is unchanged** on the Studio API: it may be
  empty, and an empty list trusts no `X-Forwarded-For`. Behind a proxy that list
  must name the proxy, or every sign-in shares one address bucket. Whether to
  require it is follow-up **F-ISO4-1**, decided with the Phase D server layout.
- The real value of `AllowedHosts` is entered in the Phase D deploy checklist
  (ISO-6). Nothing in the repository holds it; `appsettings.Development.json` holds
  `*` for local runs only.

## Studio host: allow-list and exposure test (ISO-6)

ISO-6 part 1 (ADR 0001, points 5 and 6). The exposure test
(`deploy/exposure/exposure-test.mjs`) proves from outside that the website's domain reaches
only the two forms, and that the Studio host answers only where it should. The allow-list
templates are in `deploy/allow-list/`. `deploy/README.md` explains the options and the local
two-host simulation.

The live runs below, applying the allow-list, and closing GAP-37 and ISO-6 are **ISO-6b,
Phase D**. **The allow-list is OFF until the owner answers O-13.** Nothing here has been run
against a real server.

1. **Values to enter at Phase D.** None of them is in the repository.
   - The website host and the Studio host (decision D1).
   - For the public forms API: `AllowedHosts`, `ForwardedHeaders:KnownProxies` and the website
     build's `PUBLIC_FORMS_API_URL` (previous section; ISO-5 O-a).
   - For the admin API: `AllowedHosts` (previous section, ISO-4).
   - **F-ISO4-1, open:** the admin API's `KnownProxies`, if it sits behind ARR. This is a proposed
     follow-up, decided with the server layout.
2. **The allow-list, only if O-13 is "yes".**
   - Choose the security group if the servers are separate, or IIS `ipSecurity` if one server
     is shared.
   - Fill in the matching template on the server, never in the repository, and include the
     build machine.
   - Keep `denyAction="AbortRequest"`, or the security group's silent drop. A 403 is an answer.
   - With the security group, also remove any `0.0.0.0/0` or `::/0` rule on ports 80 and 443
     from that group. This works only when the Studio has its own instance or load balancer.
   - If O-13 is "no", record the O-13 row's words instead: "sign-in, rate limits and lockout
     are the only barrier". The exposure test then runs in `answer` mode only.
   - **Until O-13 is answered, nothing is applied.**
3. **The exposure test runs.** Each run states three options, and its command and whole output
   are quoted into the Phase D checklist:
   - `--layout`: `separate`, unless the two sites share one IIS server;
   - `--website-405`: `strict`, unless a `strict` run has shown the website's own non-empty HTML
     405;
   - `--foreign-host-400`: `refuse`, unless a `refuse` run has shown the website server's own
     400 for a host it does not serve.

   The runs are:
   - **(a)** from inside the list, or from anywhere if there is no list: exit 0;
   - **(b)** from the build machine, in `answer` mode: S-3 is 401, which shows the build route
     is reachable;
   - **(c)** from outside the list, with `--studio-expect blocked`, and `--closed` on the public
     API's own address and on the Studio server's raw address: exit 0.

   A failed probe stops go-live. An answer that no option foresees is a finding for review, not
   a reason to edit the script or to switch an option.

   About the two `accept` options:
   - **`--website-405 accept`.** Its basis is that the admin API answers an anonymous request
     with 401 from its fallback policy, before routing could give a 405. ISO-4's H-3 evidence:
     "anonymous contact -> 401; anonymous apply -> 401". The empty-body test that tells the
     admin API's routing 405 apart is a stand-in check only, because `existingResponse="Replace"`
     on the website's site would replace a forwarded body. If GAP-37 is to be closed on a run
     that used `accept`, that needs the owner's words and a D-NNN entry, not only ISO-6b's
     gate 1.
   - **`--foreign-host-400 accept`.** It needs ISO-6b's gate 1, with this server's IIS site and
     binding list quoted. It leaves a residual, which the run prints: a second site on the
     website's address that forwards to the admin API without keeping `Host` would pass W-H and
     W-E.
4. **What a failure means.**
   - **F-1 or S-2 fails with a bare 400 on every request:** an `AllowedHosts` value is wrong or
     malformed (ISO-4 residual; ISO-5 R2-F1).
   - **Any W-R or W-X probe gets a 400, with or without the host-filtering text
     (`Bad Request - Invalid Hostname`):** read it as a possible forward, and go-live stops. When
     the text is there, the website forwarded the request to the admin API, which refused only
     the host. The second barrier of ADR 0001 point 6 is then gone.
   - **Any other W-R failure:** the website forwards something it must not.
   - **S-5 fails:** the Studio host still serves a form, for example because an admin build
     from before ISO-4 is deployed.
   - **B fails with 403:** set `AbortRequest`.
   - **B or C fails with a TLS failure** (for example, a certificate that names the host and not
     the address): the address accepted the connection, so it is not closed. A TLS failure is
     never counted as "no answer".
   - **W-E fails:** a request with no `Host` header reaches the admin API through the website's
     address. Fix the bindings, and propose turning `AllowEmptyHosts` off (follow-up F-ISO6-1).
5. **The cost of a run,** from the runner's address:
   - one contact submission against the contact limit (10 an hour);
   - one `build-content` request against its limit;
   - under `--layout shared`, W-H's `GET /api/v1/build/content` may also count against the admin
     API's `build-content` limit;
   - on a Studio entry still running an admin build from before ISO-4, S-5's contact `POST`
     reaches the old handler's limiter.
6. **The ISO-5 Phase D checks** (previous section) are rows of the same checklist. They belong to
   ISO-6b:
   - ARR and URL Rewrite installed, and the proxy on;
   - `preserveHostHeader` set explicitly;
   - double escaping and `useOriginalURLEncoding` verified on IIS;
   - an early 413 during upload;
   - the headers on 502.3 and 404.13;
   - stripping `Cookie`;
   - the deployed values (row 1).
7. **The empty-`Host` residual (m-4) row.** Record the result of S-E (`residual m-4: ...`) at each
   run.
   - Host filtering on both APIs lets through a request with **no `Host` header, or an empty
     one**.
   - The exposure test probes only `HTTP/1.0` with no `Host` header: W-E judges it on the
     website, and S-E records it on the Studio. It does not send `HTTP/1.1` with an empty
     `Host:` header, which also passes host filtering (200 on `/health`; F-ISO4-3).
   - So a passing W-E covers the missing header, not the empty one. Follow-up F-ISO6-1
     (`AllowEmptyHosts` off) would cover both.

## Careers applications

An application is an email to the careers mailbox. The database keeps a count
(`application_counts`: vacancy, UTC date, count) and nothing about the person
or the CV. Deleting a vacancy removes its counts. Ending one does not. There is no candidate table.

Production SMTP is required or the form tells the person to email the careers
address directly and does not count the attempt. Set these on the **public forms
API site only**, outside the repo (environment or user-secrets), never in a
committed file. The admin (Studio) API does not read them since ISO-4, so do not
put the SMTP password there:

- `Email__Host`, `Email__Port` (587), `Email__From`, `Email__User`, `Email__Password`
- An empty host is a local run. The public forms API logs `email not sent (local)`
  and does not log the message.

The migration `20261020113912_AddApplicationCounts` creates that table and deletes the unused
`marketing` and `interviewer` roles, including any user assignments to them.
Those users are left with no role and cannot sign in to the Studio until an
admin assigns `admin`, `editor`, or `hr`. The application does not migrate at
startup. On the production catalog the elevated account applies this migration
before the new API starts. Do not run it against a catalog from a test.

The audit-log DENY above still applies. Applications do not write an audit row,
because an audit row would have to name the person.

`hr` can sign in, change their own password, read application counts, and end a
published vacancy. `admin` creates HR users the same way as any other user.
Counts are not visible to `admin` or `editor`.

The public form posts to `/api/v1/public/apply` on the website's origin. The
website's `web.config` proxies it to the public forms API, and the request body
limit, `AllowedHosts` and `ForwardedHeaders:KnownProxies` must be set for it: see
"Public forms API: the website proxy and its required settings" below.

`Email:TimeoutSeconds` defaults to 15 and is clamped between 1 and 120. A mail
server that accepts the connection and never answers returns the friendly page
within that time instead of holding the request.

A CV is checked for a PDF or Word signature and a size limit only. Macro-enabled
Word files and nested archives are accepted by design. HR's mail scanner must
treat the attachment as untrusted.

## Public forms API: the website proxy and its required settings

ISO-5 (ADR 0001, point 6). The website's generated `web.config` has exactly one
proxy rule, first in `<rules>`: `^api/v1/public/([a-z]+)$` is rewritten to
`<PUBLIC_FORMS_API_URL>/api/v1/public/{R:1}`. Nothing else on the website's domain
is proxied, and there is no route to the admin API. The capture is lower-case
letters only, so no encoded `/`, ``, `?`, `#`, `%` or dot segment can change the
upstream path.

On the web server (Phase D, checked by ISO-6):

- **Install ARR and URL Rewrite**, and turn the proxy on at server level
  (Application Request Routing, Server Proxy Settings, Enable proxy). Without it
  the rule cannot forward.
- **`PUBLIC_FORMS_API_URL`**, a build setting, is the public forms API origin the
  rule forwards to: an absolute `http` or `https` origin with no user, path, query
  or fragment, and not the website's own origin. The build stops without it. Bind
  the public forms API site to loopback or a private address, so it is reached
  only through this rule.
- **Set `preserveHostHeader` explicitly** in the ARR settings. With it on, the API
  receives the website's host; with it off, the host in `PUBLIC_FORMS_API_URL`.
  `AllowedHosts` below must be that host.
- **`useOriginalURLEncoding` and `allowDoubleEscaping`: verify.** The location
  block for `api/v1/public` writes `allowDoubleEscaping="false"`. Check on the
  server that IIS matches the rule as configured and refuses double escaping; the
  narrow capture is the protection either way, and this is not claimed without IIS.
- **Request size.** The same block sets `maxAllowedContentLength` to 10,616,832
  bytes, twice the API's CV limit (`CvFile.BodyLimit`, 5,308,416 bytes), so a CV
  body over the limit still reaches the API and gets its own 413 page.
  *Residual:* a body over 10 MiB is refused by IIS (404.13) before ARR, and the
  visitor sees the website's 404 page (follow-up F-ISO5-1). An early 413 while ARR
  is still uploading may reset the connection; check it at Phase D.
- **Answers pass through.** `httpErrors existingResponse="PassThrough"` keeps the
  API's own 400, 404, 413, 429 and 503 bodies. `Cache-Control` is `no-store`, and
  the site's `X-Content-Type-Options`, `Referrer-Policy` and `X-Frame-Options` are
  removed on this path because the API sends its own.
- **Phase D checks for headers and cookies.** Errors that IIS or ARR generate on
  this path (502.3, 404.13) carry none of those three headers. ARR forwards the
  website's cookies to the public API, which ignores them; stripping `Cookie` needs
  `allowedServerVariables` at server level and goes with the ARR setup.

On the public forms API site, both of these are **must-set**. Outside the
`Development` and `Testing` environments the API refuses to start without them
(`DeploymentSettings`, ISO-5). There is no default and no `*`; an unset
environment is `Production` and is strict.

- **`AllowedHosts`**: the exact host the API receives behind ARR, `;`-separated if
  there is more than one. That is the website's domain (decision D1) if ARR keeps
  `Host`. Refused at startup: a blank entry, spaces around an entry, any `*`, and
  `0.0.0.0`, `[::]` or any other unspecified address. ASP.NET Core host filtering
  reads `*`, `[::]` and `0.0.0.0` as "any host", so none of them can be used to
  get around the check.
- **`ForwardedHeaders__KnownProxies__0..n`**: the address ARR connects to the API
  from, written in canonical form: dotted-quad IPv4 such as `10.0.0.5`, or IPv6 as
  .NET prints it, lower case and compressed, such as `::1`. Shorthand (`127.1`),
  hexadecimal (`0x7f.0.0.1`) and zero-padded (`010.0.0.1`, which .NET reads as
  `8.0.0.1`) entries, ranges and anything else that is not such an address stop
  the API.

What goes wrong otherwise:

- A missing value stops the API at startup, and the message names the key.
- An empty proxy list would put every visitor in one rate-limit bucket (10 contact
  messages and 10 applications an hour for everyone), so it is refused.
- A proxy list that is too wide lets a forged `X-Forwarded-For` get around the
  contact and apply limits. List only the proxy's own address.

The real values of `PUBLIC_FORMS_API_URL`, `AllowedHosts` and `KnownProxies` are
entered in the Phase D deploy checklist (ISO-6), once D1 and the server layout are
decided. Nothing in the repository holds them.
