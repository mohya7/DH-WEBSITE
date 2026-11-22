# log-forging-f4: test report

Tester, step 5. Change branch `change/log-forging-f4`. I read `docs/changes/README.md`,
`AGENTS.md`, `ENGINEERING_STANDARDS.md` (A-13, S-3, B-6), `plan.md`, `plan-review.md`,
`plan-approval.md` (11 conditions), `implementation.md`, and ISO-2 `delivery-approval.md`
("F4 weighed"). I tested on a detached checkout,
`D:\work\DigitalHub\dh-platform-claude-log-forging-test`, and removed it at the end. I
edited no source, test, lockfile or workflow, and I made no commit and no push. Release
only. Ports 4291 (public API) and 4292 (admin API), each process started and stopped by me.
No database was written. No secret was printed.

## Round 1

**Commit tested:** `1b7377acdc411a57badadced1f0da48757bd83a3` (head). Red commit
`2b6d59e`. Merge base `aca11b0daf0ab409d469184363017f829b074033`
(`git merge-base HEAD aca11b0` printed `aca11b0...`), as the developer noted.

### Before each local run (L0)

Before every `dotnet test` run: `tasklist //FI "IMAGENAME eq testhost.exe"` and
`... vstest.console.exe` each printed `INFO: No tasks are running which match the specified criteria.`
The read-only query
`SELECT COUNT(*) FROM sys.dm_exec_sessions WHERE database_id = DB_ID('DigitalHubContent_Test') AND session_id <> @@SPID`
(`sqlcmd -S localhost -E -C`) printed `0`, exit 0, each time. (The first attempt without
`-C` failed on the TLS certificate chain, exit 1; it ran nothing.) `dotnet --version`:
`10.0.401`. `npm ci` in `website/`: exit 0. Port 4291 had no listener before I started.

### 1. The red test was red (at `2b6d59e`)

`dotnet build DigitalHub.slnx -c Release` (cwd `api/`): exit 0, `13 Warning(s)`, `0 Error(s)`.

`dotnet test tests/DigitalHub.PublicApi.Tests/DigitalHub.PublicApi.Tests.csproj -c Release --no-build --filter "FullyQualifiedName~PublicLogForgingTests"`:
exit 1, `Failed!  - Failed:     5, Passed:     4, Skipped:     0, Total:     9`.

```
Failed ...PublicLogForgingTests.A_line_break_in_the_request_line_stays_on_one_log_line(row: "encoded-path")
  The console line is split or reordered: [... INF] 8e9176977cae4955ba3044a4ac974593 HTTP GET /api/v1/x<U+000D><U+000A>FAKE-LINE-4fa0a680 responded 404 in 1.1070 ms<U+000D><U+000A>
Failed ...(row: "decoded-path")   The console line is split or reordered: ... HTTP GET /api/v1/x<U+000D><U+000A>FAKE-LINE-57c8fead responded 404 ...
Failed ...(row: "method")         The console line is split or reordered: ... HTTP GET<U+000D><U+000A>FAKE-LINE-2215397d /api/v1/x responded 404 ...
Failed ...Values_and_scopes_logged_through_ILogger_are_escaped
  Value is v<U+000D><U+000A>FAKE<U+001B>[31m<U+2028><U+202E> (String), expected v\r\nFAKE\u001B[31m\u2028\u202E
Failed ...The_framework_request_starting_event_is_escaped_too
  The console line is split or reordered: [... INF]  Request starting HTTP/1.1 GET http://localhost/api/v1/x<U+000D><U+000A>FAKE-LINE-af65cb6d - null null<U+000D><U+000A>
Request starting, decoded-path probe, captured Path = /api/v1/x<U+000D><U+000A>FAKE-LINE-af65cb6d
```

`dotnet test tests/DigitalHub.Api.Tests/DigitalHub.Api.Tests.csproj -c Release --no-build --filter "FullyQualifiedName~LogForgingTests"`:
exit 1, `Failed!  - Failed:     5, Passed:     4, Skipped:     0, Total:     9`, with the same five
failures (T1 rows `method`, `decoded-path` and `encoded-path` on "The console line is split or
reordered", `responded 401`; T3 on `Value`; T5 on "Request starting").

The message "The console line is split or reordered" is the one in `AssertOneConsoleLine`,
assertion 3. The status asserts (assertion 1) and the selection asserts (assertion 2) come
before it in the test and passed. So every T1 row, `encoded-path` included (the test the ISO-2
condition names), fails for the reason the plan gives, in both suites. The four passes are
T2's four rows (9 total, 5 failures named, all from T1, T3 and T5).

### 2. Green at the head (`1b7377a`)

| Id | Command (cwd `api/`) | Exit | Result |
|---|---|---|---|
| C1 | `dotnet build DigitalHub.slnx -c Release --no-incremental` | 0 | `13 Warning(s)`, `0 Error(s)`; `grep "warning " \| grep -v ContentImport \| wc -l` printed `0` |
| C6 | C4's command | 0 | `Passed!  - Failed:     0, Passed:     9, Skipped:     0, Total:     9` |
| C7 | C5's command | 0 | `Passed!  - Failed:     0, Passed:     9, Skipped:     0, Total:     9` |
| C8 | `... DigitalHub.PublicApi.Tests.csproj -c Release --no-build --filter "FullyQualifiedName~LogValueEscaperTests\|FullyQualifiedName~InfrastructureParityTests"` | 0 | `Passed:    27, ... Total:    27` |
| C9 | `... DigitalHub.PublicApi.Tests.csproj -c Release --no-build --logger "trx;LogFileName=public-api-tests.trx"` | 0 | `Passed:   131, ... Total:   131`; `<Counters total="131" executed="131" passed="131" failed="0" error="0" ...>` |
| C10 | `... DigitalHub.Api.Tests.csproj -c Release --no-build --logger "trx;LogFileName=api-tests.trx"` | 0 | `Passed:   605, ... Total:   605, Duration: 2 m 19 s`; `<Counters total="605" executed="605" passed="605" failed="0" error="0" ...>` |

**C11**, the plan's pipeline on each `.trx`
(`grep -o '<UnitTestResult [^>]*testName="[^"]*"' | sed 's/.*testName="//;s/"$//' | grep -v -e 'LogForgingTests' -e 'LogValueEscaperTests' -e 'LogFormat.cs' -e 'LogValueEscaper.cs' | LC_ALL=C sort`, then `wc -l` and `sha256sum`):

```
api-tests         596  6fb675a4da363d19f35ebc20ba0202dd6a348baf502ac46ed07fa73518d41858
public-api-tests  102  6eb8f6741f4ca12d88fbe0dbc84408b27b0d05da92357e2ccb5bb37c81738740
```

Both equal the base hashes in plan 2.5.

**C3 / C13 / scope.** `git diff --stat aca11b0...HEAD`: 14 files, `2929 insertions(+), 5 deletions(-)`:
the 10 files of plan 4.1 and the four records. `git diff --name-only aca11b0...HEAD | grep -E "^(website|studio|\.github|packages)/|lock|Migrations|ENGINEERING"`
printed nothing, exit 1. The `Program.cs` diff in both APIs is the two `LogFormat.*` references
and the one `.Enrich.With<LogValueEscaper>()` line after `.Enrich.FromLogContext()`; the
`KnownProxies` block is untouched. The parity diff adds only the rows `"LogFormat.cs"` and
`"LogValueEscaper.cs"`. `diff` of the two `LogValueEscaper.cs` copies shows only line 6
(namespace). `diff` of the two log-forging test files shows only the `using`, namespace,
collection, class name, base factory and the public `404` assert, as `implementation.md` says.
Every commit (`4c5a0f6`, `51a6eb8`, `2b6d59e`, `26ac209`, `1b7377a`) has a
`log-forging-f4:` subject and the attribution trailer; `51a6eb8` touches only the five files
of the pure move.

**C12 and C15** (one-off source edits that show the parity row and the T2 guard can fail):
NOT RUN by me, because the tester does not edit source or tests. The developer's results
are in `implementation.md` C12 and C15. CI does not re-run them; they are one-off checks.

### 3. Raw-character check (condition 2), on the diff, every commit and every file

Classes, as condition 2 gives them:
`BIDI='[\x{061C}\x{200E}\x{200F}\x{2028}\x{2029}\x{202A}-\x{202E}\x{2066}-\x{2069}]'` (`LC_ALL=C.UTF-8 grep -cP`),
`C0='[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]'` (`LC_ALL=C grep -caP`),
`C1='[\x{0080}-\x{009F}]'` (`LC_ALL=C.UTF-8 grep -cP`).

| Target | bidi | C0/DEL | C1 |
|---|---|---|---|
| `git diff aca11b0...HEAD` | `0`, exit 1 | `0`, exit 1 | `0`, exit 1 |
| `git show 4c5a0f6` (patch) and each of its 3 files at that commit | 0 | 0 | 0 |
| `git show 51a6eb8` and each of its 5 files at that commit | 0 | 0 | 0 |
| `git show 2b6d59e` and `LogForgingTests.cs`, `PublicLogForgingTests.cs` at that commit | 0 | 0 | 0 |
| `git show 26ac209` and each of its 6 files at that commit | 0 | 0 | 0 |
| `git show 1b7377a` and `implementation.md` | 0 | 0 | 0 |

Positive controls, each `1`, exit 0: `printf 'a\xe2\x80\xaeb\n'` and `printf 'a\xe2\x80\xa8b\n'`
(bidi class), `printf 'a\x1bb\n'` and `printf 'a\x00b\n'` (C0 class), `printf 'a\xc2\x85b\n'` (C1 class).

A byte census as a second check (`LC_ALL=C grep -caP '[\x80-\xFF]'` per changed file at the
head): only `LogValueEscaperTests.cs` (1 line, row 2's `café/ü/中/مرحبا`), `plan.md` (2) and
`plan-review.md` (2) hold non-ASCII bytes; `od` shows only `c3 a9`, `c3 bc`, `e4 b8 ad`, Arabic
letters `d9 85 d8 b1 ...` and the ellipsis `e2 80 a6`. No commit ever held a raw character, so
the slip the developer reported never reached a commit.

(Side note: my own harness below hit the same slip. The `\u2028` escape I wrote in a heredoc
reached the file as a raw U+2028, and the C# build failed with `CS1010: Newline in constant`.
The tooling decodes these escapes. The developer's account of the slip is credible.)

### 4. Manual probes, both APIs

**Public API, C14a repeated with the right content root.** The developer's suggested
`--contentRoot src/DigitalHub.PublicApi` fails: it resolves against the app base
(`System.IO.DirectoryNotFoundException: ...\bin\Release\net10.0\src\DigitalHub.PublicApi\`).
I used the absolute path:

```
dotnet src/DigitalHub.PublicApi/bin/Release/net10.0/DigitalHub.PublicApi.dll "--contentRoot=D:\work\DigitalHub\dh-platform-claude-log-forging-test\api\src\DigitalHub.PublicApi" --urls http://127.0.0.1:4291 --environment Development "--ConnectionStrings:PublicForms=<Windows auth, DigitalHubContent_Studio>"
Content root path: D:\work\DigitalHub\dh-platform-claude-log-forging-test\api\src\DigitalHub.PublicApi
$ curl --path-as-is -s -o /dev/null -w "%{http_code}\n" "http://127.0.0.1:4291/api/v1/x%0d%0aFAKE-LINE"
404   (curl exit 0)
$ grep -n "FAKE-LINE" pub-console.txt
6:[2026-11-22T11:56:26.5663707+02:00 INF] 41bd0b48d3ee4f39bd2db97dfda191af HTTP GET /api/v1/x\r\nFAKE-LINE responded 404 in 0.5124 ms
$ grep -c "^FAKE-LINE" pub-console.txt
0
```

This is the plan's expectation: one match, one line, escaped. The developer's three lines came
from the missing `appsettings.json`, as they said. Judged: correct.

**Attacker probe set** (raw sockets, script `probe.py` in my scratchpad), shipped log levels,
public API. Each probe carries a unique marker. Results (status, then the logged `RequestPath`):

| Class | Sent | Status | Logged |
|---|---|---|---|
| CR LF, LF, CR, tab | `%0d%0a`, `%0a`, `%0d`, `%09` | 404 | `x\r\n...`, `x\n...`, `x\r...`, `x\t...` |
| VT, FF, DEL | `%0b%0c`, `%7f` | 404 | `\u000B\u000C`, `\u007F` |
| NUL | `%00` | 400 (Kestrel) | not logged |
| ESC sequences | `%1b[31m`, `%1b]0;pwn%07` (OSC + BEL), `%1b[2J%1b[H` | 404 | `\u001B[31m`, `\u001B]0;pwn\u0007`, `\u001B[2J\u001B[H` |
| NEL, C1 CSI | `%c2%85`, `%c2%9b31m` | 404 | `\u0085`, `\u009B31m` |
| U+2028, U+2029 | `%e2%80%a8%e2%80%a9` | 404 | `\u2028\u2029` |
| Bidi | U+202E, U+2066/2069, U+061C/200E/200F | 404 | `\u202E`, `\u2066\u2069`, `\u061C\u200E\u200F` |
| Overlong / invalid UTF-8 | `%c0%8d%c0%8a`, `%e0%80%8a`, `%e0%82%85`, `%ff%fe`, `%ed%a0%80`, `%ed%b0%80`, `%c2`, `%85` | 404 | kept percent-encoded by Kestrel (`x%c0%8d%c0%8a...`), no control character |
| Double encoding | `%250d%250a` | 404 | `x%0d%0a...` (text) |
| Raw bytes in the target | ESC, tab, CR, DEL | 404 | `\u001B[31m`, `\t`, `\r`, `\u007F` (Kestrel accepts these; the escaper is the only guard) |
| Raw UTF-8 in the target | NEL, U+2028, U+202E | 400 (Kestrel) | not logged |
| Query | `?q=%0d%0aMKquery` | 404 | path only; marker count in the console `0` |
| Absolute-form target | `GET http://127.0.0.1/api/v1/x%0d%0a...` | 404 | `x\r\n...` |
| Method | `GE\x1bT`, `GET\x0b`, `GET\xc2\x85` | 400 (Kestrel) | not logged |
| Method | `get`, `FAKEMKm` | 404 | `get`, `FAKEMKm` |
| Headers | `User-Agent` with raw U+2028, `Referer` with raw ESC, `X-Correlation-ID` with `%0d%0a` and with raw U+202E | 404 | not logged (marker count `0`); a fresh GUID used as correlation id |
| Host | raw U+202E, `%0d%0a` | 400 (Kestrel) | not logged at shipped levels |
| Huge path | 1340 x `%0d%0a` (8.1 KB line) | 404 | one line of 5495 bytes, every pair `\r\n` |
| Huge path | 3000 x `%0d%0a` | 414 (Kestrel) | not logged |

Console scan after the set: 854 lines, `grep -cav '^\[2026-'` = `0` (every line starts with a
timestamp), raw C0/DEL lines `0`, CR mid-line `0`, C1/bidi/separator lines `0`.

**Full code-point sweep.** `sweep.py` sent every BMP code point U+0001 to U+FFFF (surrogates
excepted) plus U+E0000 to U+E007F and U+1F300 to U+1F3FF, percent-encoded as UTF-8, 400 per
request: 160 requests, all `404`. Scan of the 161 new console lines:
`lines not starting [2026: 1`, `raw C0/DEL: 6`. **This is finding F1 below.**

**Framework events turned up** (restart with
`--Serilog:MinimumLevel:Override:Microsoft.AspNetCore.Server.Kestrel=Debug --Serilog:MinimumLevel:Override:Microsoft.AspNetCore.Hosting=Information`),
then C14b and the probe set again:

```
$ curl -s -o /dev/null -w "%{http_code}\n" -X "$(printf 'GE\033T')" http://127.0.0.1:4291/api/v1/x
400
Connection id "0HNQ8FSU1BPVK" bad request data: "Invalid request line: 'GE\x1BT /api/v1/x HTTP/1.1\x0D'"
Request starting HTTP/1.1 GET http://127.0.0.1/api/v1/x\u001B]0;pwn\u0007MKesc-osc - null null
Request starting HTTP/1.1 GET http://127.0.0.1/api/v1/x\rMKraw-cr - null null
Request finished HTTP/1.1 GET http://127.0.0.1/api/v1/x\u202EMKrlo - 404 null application/problem+json 0.2845ms
```

C14b is as the plan says: `400`, no request-log line, Kestrel's own line escaped. "Request
starting" and "Request finished" are escaped. With Hosting at Information the query string and
host appear in "Request starting", as plan 2.2 says they would (`?q=%0d%0aMKquery`, still
percent-encoded). 6992 lines; the 89 lines that do not start with a timestamp are all stack
traces of the `{Exception}` slot. **But the `{Exception}` slot carries raw characters from the
`Host` header: finding F2 below.**

**Admin API.** Started on 4292 with `--environment Production` (so no user-secrets are read),
throwaway `Auth:*` values generated for the run, and `ConnectionStrings:Content` pointed at
`tcp:127.0.0.1,4299` (no listener) with `Connect Timeout=2`, so `IdentitySeeder`'s
`CanConnectAsync` fails and it returns before any write. No SQL Server was contacted.

```
$ curl --path-as-is -s -o /dev/null -w "%{http_code}\n" "http://127.0.0.1:4292/api/v1/x%0d%0aFAKE-LINE"
401
... HTTP GET /api/v1/x\r\nFAKE-LINE responded 401 in 4.8993 ms
... HTTP GET /media/x\r\nMKmedia responded 401 in 0.1492 ms
```

The probe set gave the same results as the public API (48 x 401, 9 x 400, 1 x 414, the escapes
as above; query and header markers `0`). F1 reproduces on the admin API too (below).

`DigitalHubContent_Studio` sessions before the first public start and after the last stop:
`0` and `0`. `grep -aciE "password|signingkey|Pr0be-"` on all three console files: `0` each.

**Bypass by formatting before Serilog** (harness `harness/h.cs`, a `dotnet run` file-based app
holding a verbatim copy of the public `LogValueEscaper` namespace block, Serilog 4.3.0):

```
1 template+property (Serilog):   ... Path /api/v1/x\r\nFAKE-LINE<U+000D><U+000A>
2 interpolated (Serilog):        ... Path /api/v1/x<U+000D><U+000A>FAKE-LINE<U+000D><U+000A>
3 concatenated (Serilog):        ... Path /api/v1/x<U+000D><U+000A>FAKE-LINE<U+000D><U+000A>
4 template+property (MEL):       ... Path /api/v1/x\r\nFAKE-LINE<U+000D><U+000A>
5 interpolated (MEL):            ... Path /api/v1/x<U+000D><U+000A>FAKE-LINE<U+000D><U+000A>
6 string.Format (MEL):           ... Path /api/v1/x<U+000D><U+000A>FAKE-LINE<U+000D><U+000A>
7 exception message (MEL):       ... Failed k<U+000D><U+000A>System.InvalidOperationException: bad /api/v1/x<U+000D><U+000A>FAKE-LINE
8 anonymous object, no @:        ... Name { Inner = /api/v1/x\r\nFAKE-LINE }
9 destructured {@Obj}:           ... Name {"Inner":"/api/v1/x\\r\\nFAKE-LINE"}
10/11 scope values:              S="/api/v1/x\r\nFAKE-LINE", Scope=["/api/v1/x\r\nFAKE-LINE"]   (escaped)
12 attacker text as a scope key: /api/v1/x<U+000D><U+000A>FAKE-LINE="v"   (property name not escaped)
```

`grep -rnE "Log(Trace|Debug|Information|Warning|Error|Critical)\(|..." api/src` lists 15 log
calls; all use constant templates with properties. So no live call site bypasses the escaper
today. Nothing stops a future one: finding F3.

**Performance** (same harness, `LogValueEscaper.Escape`):

```
size=     8192 all-unsafe 0.5018 ms  clean 0.1397 ms  out=49152
size=    65536 all-unsafe 4.2024 ms  clean 0.7833 ms  out=393216
size=  1048576 all-unsafe 62.1766 ms clean 13.3247 ms out=6291456
Enrich 200 props x 50 elements, all unsafe: 3.489 ms
```

Linear, at most six output characters per input character. Kestrel caps the request line at
8 KB (414 above it, seen above), so the worst request-driven event costs about 0.5 ms. Over the
wire, 200 requests with a 7.8 KB all-ESC path took 1595 and 1414 ms against 1548 and 1497 ms
for a clean path of the same length: no measurable difference. A hand-built `SequenceValue`
nested 5000 deep overflows the stack in `EscapeValue`, but Serilog's capture limits nesting
(maximum destructuring depth 10) and Serilog's own renderers recurse the same way, so no request
can reach it. Not a finding.

### 5. Track checklist (plan 5.6, G1-style security fix)

| Item | Checked |
|---|---|
| One fix per pull request (B-8) | Yes: F4 only; 14 files, all in plan 4.1 |
| New gate: report then block; canary | N/A, no gate. T1, T3, T5 are the committed attacks, red at `2b6d59e` (section 1) |
| Actions pinned, images by digest, Node and .NET exact | Unchanged: no workflow or package file in the diff |
| Baselines only shrink | No baseline file changed; C11 hashes equal |
| S-3, B-6: red test first | `2b6d59e` before `26ac209` in `git log`; red verified by me in both suites |

### 6. Security

| Check | Command | Exit | Result |
|---|---|---|---|
| npm audit, website | `npm audit --audit-level=high` | 0 | `1 moderate severity vulnerability` (below the gate) |
| npm audit, studio | `npm audit --audit-level=high` | 0 | `found 0 vulnerabilities` |
| npm audit gate | `RUNNER_TEMP=<scratch> bash ../.github/security/run-npm-audit.sh website` and `... studio` | 0, 0 | `website: 0 finding(s) at the gate's level; 0 known, 0 new.` / `studio: 0 finding(s) ...` |
| dotnet audit gate | `RUNNER_TEMP=<scratch> bash ../.github/security/run-dotnet-audit.sh` (cwd `api/`) | 0 | `dotnet: 0 finding(s) at the gate's level; 0 known, 0 new.` |
| Semgrep | `RUNNER_TEMP=<scratch> bash .github/security/run-semgrep.sh` | 0 | `semgrep: 1 finding(s) at the gate's level; 1 known, 0 new.` (`AuditRollbackTests.cs:78`, known). No result in any changed file. "parse warning" on the three new test files, as on 50 existing C# files |
| gitleaks | not installed | NOT RUN | Covered by the `Security` workflow jobs `gitleaks-pr` ("Secret scan (gitleaks, this pull request's commits)") and `gitleaks-history` |
| Secrets in the diff | `git diff aca11b0...HEAD \| grep -iE "^\+.*(password\|secret\|connectionstring\|apikey\|token\s*=)"` | 0 | only prose about secrets in the records; no value |
| Routes, role matrix, host checks, unknown fields, body size, error shape | | N/A | No route, policy, middleware or response changes (T1 assertion 1; probe statuses equal the base behaviour: 404 public, 401 admin, Kestrel 400/414) |
| Login or permission change | | N/A | None |

### 7. NOT RUN

- **C12, C15** (one-off source edits): the tester edits no source. Developer's evidence in
  `implementation.md`.
- **`studio/` `npm test`, `npm run build`, `npm run test:e2e`; `website/` `npm run build`,
  `design:check`, `compare:sections`, browser suites**: no file under `website/` or `studio/`
  changes, and the end-to-end suite needs a reset of `DigitalHubContent_E2e`, a database write
  this run must not make. Covered by CI's `website`, `website-browser` and `studio` jobs on the
  pull-request head. `website/` `npm run typecheck`: exit 0. `website/` `npm test`: exit 0,
  `Test Files  24 passed (24)`, `Tests  479 passed | 1 skipped (480)`.
- **CI**: nothing is pushed (condition 11). Covered by the `api` job's "Build (Release)",
  "Integration tests (Release)" and "Public API integration tests (Release)".
- **IIS stdout log**: no IIS here. F1's exposure under IIS is not measured (see F1).

### Findings

**F1 (Major): characters the escaper keeps become control bytes in the console log, so F4
still reproduces on a Windows console with an OEM code page.** It happens in both APIs.

The escaper works on UTF-16 characters. The console sink then encodes the line with the
console's code page, and on this machine that is code page 437 (`chcp.com`: `Active code page: 437`).
CP437 maps printable Unicode symbols to bytes 0x01 to 0x1F and 0x7F: U+25D9 to 0x0A (LF),
U+266A to 0x0D (CR), U+2190 to 0x1B (ESC), U+2022 to 0x07 (BEL), U+25D8 to 0x08 (BS), U+2302 to
0x7F, and more. None of them is a control character, so `LogValueEscaper` keeps them, and the
encoder writes the control byte.

Steps (public API on 4291, shipped levels, started as in C14a with the right content root, from
a console on code page 437):

```
curl --path-as-is "http://127.0.0.1:4291/api/v1/x%e2%97%99FORGED-LF-25D9"
curl --path-as-is "http://127.0.0.1:4291/api/v1/x%e2%99%aa%e2%97%99FORGED-CRLF"
curl -g --path-as-is "http://127.0.0.1:4291/api/v1/x%e2%86%90[2J%e2%86%90[HFORGED-ESC-2190"
cat -A <console file>
```

Expected: one line each, as for `%0d%0a`.
Actual (`cat -A`; `$` is LF, `^M` is CR, `^[` is ESC):

```
[2026-11-22T11:58:09.9096270+02:00 INF] a8dbb1863b504e93956b01c50aa19657 HTTP GET /api/v1/x$
FORGED-LF-25D9 responded 404 in 0.0427 ms^M$
[2026-11-22T11:58:10.0496231+02:00 INF] cf736d7129d149af85c009be74cbeff5 HTTP GET /api/v1/x^M$
FORGED-CRLF responded 404 in 0.0623 ms^M$
[2026-11-22T11:58:18.9320811+02:00 INF] ba4379871eee485499a2c1f4ea682bb0 HTTP GET /api/v1/x^[[2J^[[HFORGED-ESC-2190 responded 404 in 0.0398 ms^M$
```

`grep -ac '^FORGED'` = `2`: two forged lines that start at column 1. The ESC line is a live
ANSI "clear screen" (CWE-150, which plan 6 says this change closes). The admin API on 4292
gives the same: a line `FORGED-LF-ADMIN responded 401 in 0.1110 ms`, a line
`FORGED-MEDIA responded 401 ...` from `/media/x%e2%97%99FORGED-MEDIA`, and `^[[31mRED-ADMIN`.

Control run: the same public binary started from `cmd //c "chcp 65001 >nul && dotnet ..."`
writes `x\xe2\x97\x99FORGED-LF-25D9` as UTF-8 on one line, and Arabic paths come out intact.
So the exposure depends on the console code page of the process. The tests cannot see it,
because T1 assertion 3 checks the rendered UTF-16 string, not the bytes the sink writes.
`docs/PROJECT_PROFILE.md` gives the hosting as "IIS on Windows Server", and plan 2.3 calls the
console the operator's log under IIS. I did not measure the code page the ASP.NET Core Module's
stdout log uses. It is open whether production is affected. The plan's own manual probe setup
(C14a) is affected.

This is not a regression: the change keeps these characters, so the base must write the same
bytes (I reasoned this and did not run the base). But this change's purpose is "one log line
per request" for attacker text in the console (ISO-2 test-report F4 "Expected: one log line",
plan 3.1 "Every sink", plan 6 CWE-150). With this setup that does not hold, and no residual in
plan 10 records it. Deciding the remedy is the developer's and architect's job. For example,
the remedy could fix the console encoding to UTF-8, or the escaper could also cover characters
the console encoding cannot carry unchanged. Whatever is chosen needs a red test that checks
the bytes the console sink writes.

**F2 (Minor): Kestrel's `BadHttpRequestException` puts raw `Host` header characters into the
`{Exception}` slot, so R4's reasoning does not hold for Kestrel's own events.** R4 says "no
request value is known to reach `{Exception}` today". With
`Microsoft.AspNetCore.Server.Kestrel` at Debug (C14b's setting):

```
printf 'GET /api/v1/x HTTP/1.1\r\nHost: a\x1bbMKhostesc\r\nConnection: close\r\n\r\n' | <raw socket to 4291>
-> 400
Connection id "0HNQ8FSU1BQQH" bad request data: "Invalid Host header: 'a\u001BbMKhostesc'"
BadHttpRequestException: Invalid Host header: 'a<raw 0x1B>bMKhostesc'     (od shows 033)
```

The same happens for VT (`^K`), FF (`^L`), BS (`^H`) and DEL (`^?`) in `cat -A`. For U+0085,
U+2028 and U+202E the property is escaped (`\u0085`, `\u2028`, `\u202E`). The exception text
shows `?`, the CP437 replacement, which means the raw character reached the sink. A raw CR is
refused earlier (`Invalid request header: 'Host: a\x0DF'`), so no CR or LF gets through this
way. Expected: R4 either covers this case or is corrected. Actual: escape and ANSI bytes reach
the console, at a non-default level only. That is why this is Minor.

**F3 (Minor): nothing enforces constant message templates, and the escaper does not touch
template text or property names.** The harness shows that string interpolation, concatenation
and `string.Format` in the template (rows 2, 3, 5, 6) skip the escaper. So does attacker text
used as a scope key (row 12). No call site in `api/src` does this today (all 15 log calls use
constant templates), and plan 3.1 says the template text is constant. But no analyzer rule
holds it: there is no `Directory.Build.props`, `.editorconfig` or `.globalconfig` setting for
CA2254 in `api/`. Expected: a guard (for example CA2254 as an error, or a test) that fails on a
non-constant template, or a recorded residual. Actual: neither.

### Coverage table rows verified

| Item | Status | Evidence (this report) |
|---|---|---|
| `%0d%0a` in the path gives one console line, escaped, in the public API | Verified, with F1 | Section 1 red, section 2 C6 green, section 4 C14a (one line). F1: other code points still split the console on CP437 |
| The same in the admin API | Verified, with F1 | Section 1 red (`responded 401`), C7 green, section 4 admin probe |
| The red test is committed and shown failing before the fix, in each API's suite | Verified | Section 1: `Failed: 5, Passed: 4, Total: 9` twice, T1 on assertion 3 |
| Escaped, not dropped | Verified | Section 4 table: every class shows its escape |
| Every attacker-controlled logged value is covered | Verified for properties | Section 4 (path, raw target bytes, method, absolute form, correlation id), harness rows 1, 4, 8 to 11, 13. Not template text or property names (F3) |
| ASP.NET Core's own events are escaped when turned up | Verified for properties, F2 | Section 4 "Request starting", "Request finished", Kestrel "bad request data"; F2 for `{Exception}` |
| Bidirectional characters escaped; ZWJ and ZWNJ kept | Verified | Section 4 table; C8 (T4 rows) |
| Values that are not logged stay out of the log | Verified | Section 4: query and header markers `0` at shipped levels on both APIs |
| A non-token method is refused by Kestrel before the pipeline | Verified | C14b: `400`, no request-log line |
| Console, test sinks and configured sinks receive escaped values | Verified for the value, F1 for the console bytes | Section 4; F1 |
| No change to any response | Verified | Probe statuses 404/401/400/414 as the base; C9, C10 |
| The six must-not-drift files are unchanged; both new files under T-D1 | Verified | Section 2 scope; C8 parity rows green |
| The `Program.cs` change is identical in both APIs | Verified | Section 2, C3/C13 diff |
| Every base test still passes under its old name | Verified | C11 hashes equal plan 2.5 |
| No file in ISO-5's area changes, no `ci.yml` change | Verified | Section 2 scope grep, exit 1 |
| CI green on the pull-request head | NOT RUN | No push (condition 11) |

Round 1 result (a note, superseded by Round 2): CHANGES NEEDED, for F1 (Major), F2 and F3
(Minor). The SHAs above are from before the rebase; `implementation.md` 10.1 maps them to the
new ones.

## Round 2

**Commit tested:** `33453bcc921ccfce44827cbaa6900f9e6633cb9c` (head). Merge base `3b31f96bfca89ddbc3cdcecec5be94e56a8bf9db`
(`git merge-base HEAD 3b31f96`). Round 4 red commit `ebcd5da`, fix `b67f0c7`, test
correction `df1e0cc`, record `33453bc`. I used a detached checkout,
`D:\work\DigitalHub\dh-platform-claude-log-forging-test`, and removed it at the end
(`git worktree remove`, exit 0). I edited no source, test, lockfile or workflow, and made no
commit and no push. Release only. Ports 4291 and 4292, every process mine and stopped. No
database was written. No secret was printed: the admin run's throwaway `Auth__*` values were
generated in the shell, passed as environment variables, and never echoed.

### L0

Before every `dotnet test` I ran `bash l0.sh && dotnet test ...`, using the developer's
`l0.sh` from the session scratchpad. It stops on any `testhost.exe`, `vstest.console.exe`,
`dotnet.exe` running `vstest.console.dll`, or other session on `DigitalHubContent_Test`. I ran
it again after each run. Before the first suite it was not clear:
`L0 14:05:27: testhost=1 vstest=0 vstest-dll=1 sessions=10`, `L0 NOT CLEAR: stopping`. I
waited with `wait-l0.sh` (3 clear checks, 60 s apart, at most 30 minutes) until
`L0 14:11:03: ... L0 clear 3 times in a row`. One admin run was later stopped by L0 before it
started (`L0 14:17:21: testhost=1 vstest=0 vstest-dll=1 sessions=1`), and I re-ran it after
another `wait-l0.sh`. Every run quoted below had `testhost=0 vstest=0 vstest-dll=0 sessions=0`
before and after it.

### 1. Red at `ebcd5da`

`dotnet build DigitalHub.slnx -c Release --no-incremental`: exit 0, `13 Warning(s)`, `0 Error(s)`.

C19, `dotnet test tests/DigitalHub.PublicApi.Tests/DigitalHub.PublicApi.Tests.csproj -c Release --no-build --filter "FullyQualifiedName~ConsoleLogSinkTests|FullyQualifiedName~PublicLogForgingTests"`
(L0 14:11:17 and 14:11:29): exit 1, `Failed!  - Failed:     7, Passed:    15, Skipped:     0, Total:    22`.

```
A_lone_carriage_return_in_exception_text_is_escaped           A CR not followed by LF at offset 84 of 300
Console_bytes_..._on_any_code_page(codePage: 864)              code page 864, S has 32 characters: control byte 0x15 at offset 59 of 126
Console_bytes_..._on_any_code_page(codePage: 437)              code page 437, S has 35 characters: control byte 0x0F at offset 59 of 129
Console_bytes_..._on_any_code_page(codePage: 850)              code page 850, S has 32 characters: control byte 0x07 at offset 59 of 126
Arabic_in_the_path_is_written_as_readable_UTF8                 The Arabic path is not in the UTF-8 text: 5B323032362D...
Exception_text_keeps_its_line_breaks_and_escapes_other_controls Raw control byte 0x1B at offset 84
PublicLogForgingTests.A_scope_key_from_the_request_is_escaped   Raw unsafe characters in property names: k<U+000D><U+000A>FAKE-bf254458
```

C20, the admin suite with `--filter "FullyQualifiedName~ConsoleLogSinkTests|FullyQualifiedName~LogForgingTests"`
(L0 14:11:32 and 14:11:47): exit 1, `Failed: 7, Passed: 15, Total: 22`. The same seven fail
with the same first lines: 437 at 0x0F/59, 850 at 0x07/59, 864 at 0x15/59, Arabic, `Raw control byte 0x1B at offset 84`,
`A CR not followed by LF at offset 84 of 288`, and `k<U+000D><U+000A>FAKE-057eaf91`.

Row 437 fails in both suites, so T6 reproduces F1 with the managed encoder. This matches
`implementation.md` 10.5.

**`df1e0cc` is test-only, and the red still holds.** `git show --stat df1e0cc`: 2 files,
`LogForgingTests.cs` and `PublicLogForgingTests.cs`, `2 insertions(+), 2 deletions(-)`. The
only change, in both files, is
`-        var escapedName = "k\r\nFAKE-" + marker;` to `+        var escapedName = "k\\r\\nFAKE-" + marker;`.
That makes the expected name the escape text plan 5.7 specifies, which is stricter than the
old line, not looser. In T7 the line comes after the first assertion
(`Assert.True(unsafeNames.Count == 0, "Raw unsafe characters in property names: ...")`), and
that first assertion is the one that failed at `ebcd5da` above. So the red result does not
depend on the corrected line.

### 2. Green at the head

| Id | Command (cwd `api/`) | Exit | Result |
|---|---|---|---|
| C1 | `dotnet build DigitalHub.slnx -c Release --no-incremental` | 0 | `13 Warning(s)`, `0 Error(s)`; `grep "warning " \| grep -vc ContentImport` = `0` |
| C21 public | C19's command | 0 | `Passed!  - Failed:     0, Passed:    22, Skipped:     0, Total:    22` |
| C21 admin | C20's command | 0 | `Passed!  - Failed:     0, Passed:    22, Skipped:     0, Total:    22` |
| parity + T4 | `... PublicApi.Tests.csproj ... --filter "FullyQualifiedName~InfrastructureParityTests\|FullyQualifiedName~LogValueEscaperTests"` | 0 | `Passed:    36, Total:    36` |
| C22 public | `... PublicApi.Tests.csproj -c Release --no-build --logger "trx;LogFileName=public-api-tests.trx"` | 0 | `<Counters total="153" executed="153" passed="153" failed="0"` |
| C22 admin | `... Api.Tests.csproj -c Release --no-build --logger "trx;LogFileName=api-tests-2.trx"` | 0 | `Passed:   624, ... Total:   624, Duration: 3 m 10 s`; `<Counters total="624" executed="624" passed="624" failed="0"` |

**A failed admin run, reported: my set-up error.** My first admin run (L0 14:13:41) exited 1
with `Failed: 2, Passed: 622, Total: 624`. The failures were
`ApiAcceptedContentTests.Content_the_api_accepted_passes_the_website_checks` and
`...The_website_check_fails_on_a_bad_file`, each with `Run npm ci in website/ first.` I had not
run L1 (`npm ci` in `website/`) in the new checkout. After `npm ci` (exit 0), the re-run in the
table passed 624 of 624. That run is the evidence. `UserRoleConcurrencyTests` passed in both of
my admin runs, so the flake the developer reports did not show here.

**Name hashes** (C11's pipeline with `-e 'ConsoleLogSink'` added to the `grep -v`):

```
api-tests-2.trx       602  6853f89bd88542c84cc98b2828be5d4de04b919707411eeab9197d80d2505236
public-api-tests.trx  102  6eb8f6741f4ca12d88fbe0dbc84408b27b0d05da92357e2ccb5bb37c81738740
```

Both equal the base CI run `45009404663` (admin 602, public 102), as quoted in
`implementation.md` 10.1.

**Scope.** `git diff --stat 3b31f96...HEAD`: `19 files changed, 5311 insertions(+), 5 deletions(-)`.
`git diff --name-only 3b31f96...HEAD | grep -vE "^api/(src|tests)/|^docs/changes/log-forging-f4/"`
printed nothing, exit 1. The public `Program.cs` hunks are `@@ -22,8 +22,9 @@` (the enricher
and sink lines) and `@@ -134,7 +135,7 @@` (the request template). `KnownProxies` is untouched.
The two `ConsoleLogSink.cs` copies are equal after the namespace line. Every one of the 12
commits has a `log-forging-f4:` subject and one `Co-Authored-By` trailer.

**R2-5.** `ForConsole` is line 41 in both copies:
`public static ConsoleLogSink ForConsole(Stream stream, Encoding consoleEncoding) => new(stream, new UTF8Encoding(false));`.
`grep -c IDisposable` gives `0` in both, so the sink never disposes stdout. My live test in
section 5 confirms it.

### 3. Raw-character check (R2-2), every commit

Classes: bidi/separators (`LC_ALL=C.UTF-8 grep -cP`), C0/DEL without tab, LF and CR
(`LC_ALL=C grep -caP`), C1 (`LC_ALL=C.UTF-8 grep -cP`), and the code-page symbols
`'\xe2\x97\x99|\xe2\x99\xaa|\xe2\x86\x90'` (`LC_ALL=C grep -caP`). Each cell reads
bidi/C0/C1/symbols.

| Scope | Counts |
|---|---|
| `git diff 3b31f96...HEAD` | 0/0/0/0 |
| each of the 12 commits `46e757e` ... `33453bc`: its patch (`git show`) and every file it touches, at that commit | 0/0/0/0 for all |
| each of the 19 changed files at the head | 0/0/0/0 for all |

Positive controls, each `1`, exit 0: `printf 'a\xe2\x80\xaeb\n'` (bidi), `'a\x1bb\n'` (C0),
`'a\xc2\x85b\n'` (C1), `'a\xe2\x97\x99b\n'` (symbols). Non-ASCII byte census at the head: new
source and test files `0`, except `LogValueEscaperTests.cs` (1 line, row 2's letters, as in
Round 1). The records hold only letters and the ellipsis.

### 4. F1, F2, F3 re-tested on both APIs

All console files were checked byte by byte with `scan.py` (scratchpad), because Git Bash's
`grep` drops the CR of a CR LF and cannot count line ends. As a positive control, I ran
`scan.py` on Round 1's console file `pub-console.txt`: `lines not ending CR LF 2`,
`CR not followed by LF 2`, `raw C0/DEL bytes 35`, `ESC bytes 4`, 3 forged lines
(`FORGED-LF-25D9 responded 404 ...`), and `valid UTF-8: NO`. So the scanner finds F1 when it is
there.

**F1 under `chcp 437`, both APIs.** I started each API with
`cmd //c "chcp 437 >nul && chcp && dotnet <Release dll> ..."`. Both printed
`Active code page: 437`. Public: as Round 1 C14a, with an absolute content root, on 4291.
Admin: on 4292, `--environment Production`, with `ConnectionStrings:Content` pointed at
`tcp:127.0.0.1,4299` (no listener) and `Connect Timeout=2`. I sent Round 1's F1 requests
(`/api/v1/x%e2%97%99FORGED-LF-25D9`, `/api/v1/x%e2%99%aa%e2%97%99FORGED-CRLF`,
`/api/v1/x%e2%86%90[2J%e2%86%90[HFORGED-ESC-2190`, `/media/x%e2%97%99FORGED-MEDIA`,
`/ar/%d9%85...`), Round 1's whole `probe.py` set, and the full code-point `sweep.py` (160
requests). Statuses: public 404, admin 401, Kestrel's 400 and 414 as in Round 1.

```
(public) HTTP GET /api/v1/xM-bM-^WM-^YFORGED-LF-25D9 responded 404 in 0.3460 ms$
(public) HTTP GET /api/v1/xM-bM-^FM-^P[2JM-bM-^FM-^P[HFORGED-ESC-2190 responded 404 in 0.1444 ms$
(public) HTTP GET /ar/M-YM-^EM-XM-1M-XM--M-XM-(M-XM-' responded 404 in 0.1303 ms$
(admin)  HTTP GET /api/v1/xM-bM-^WM-^YFORGED-LF-25D9 responded 401 in 4.4492 ms$
(admin)  HTTP GET /media/xM-bM-^WM-^YFORGED-MEDIA responded 401 in 0.3034 ms$
```

| `scan.py` | public (1019 lines) | admin (1021 lines) |
|---|---|---|
| lines not ending CR LF | 0 | 0 |
| CR not followed by LF | 0 | 0 |
| raw C0/DEL bytes, ESC bytes | 0, 0 | 0, 0 |
| lines starting other than a timestamp | 0 | 0 |
| valid UTF-8, BOM | yes, no | yes, no |
| C1, bidi or separator characters | 0 | 0 |

`grep -ac '^FORGED'` gave `0` in both. F1 is fixed in both APIs: no forged line and no ESC byte.

**F2, Host-header controls into `{Exception}`, both APIs.** I restarted both under `chcp 437`
with `--Serilog:MinimumLevel:Override:Microsoft.AspNetCore.Server.Kestrel=Debug` and
`...Hosting=Information`. I sent raw requests with these `Host` values: ESC, VT, FF, BS, DEL,
NEL (UTF-8), U+2028, U+202E, U+25D9 and U+2190. All got `HTTP/1.1 400 Bad Request` on both
APIs, and C14b's `GE\x1BT` method got `400`. The `{Exception}` lines in both files:

```
Microsoft.AspNetCore.Server.Kestrel.Core.BadHttpRequestException: Invalid Host header: 'a\u001BbMKhostesc'
... 'a\u000BMKhostvt'   ... 'a\u000CMKhostff'   ... 'a\u0008MKhostbs'   ... 'a\u007FMKhostdel'
... 'a\u0085MKhostnel'  ... 'a\u2028MKhostls'   ... 'a\u202EMKhostrlo'
```

`scan.py` on both files (7084 and 7105 lines, stack traces included): raw C0/DEL `0`, ESC `0`,
CR not followed by LF `0`, every line a timestamp or stack line, valid UTF-8. F2 is fixed.

**F3, scope key.** T7 is green in both suites (C21). A harness of my own
(`harness2/h2.cs`, a `dotnet run` file-based app holding verbatim copies of the public
`LogFormat`, `LogValueEscaper` and `ConsoleLogSink` namespace blocks) logged with a scope key of
`/api/v1/x` + CR LF + `FORGED-A` + ESC `[2J` + U+2028 + U+202E. The event's property names were
`N, SourceContext, /api/v1/x\r\nFORGED-A\u001B[2J\u2028\u202E`, all escape text. The template
part of F3 is residual R17, accepted at gate 1 (plan-approval Round 2 line 462). The same
harness shows R17 as recorded: an interpolated or concatenated template, or one built with
`string.Format`, still breaks the line at its CR LF or LF (`Path /api/v1/x<CR><LF>FORGED-A...`).
Its ESC, U+2028 and U+202E are escaped by the sink's pass (`FORGED-A\u001B[2J\u2028\u202E`). R4
also behaves as recorded: an exception message's LF is kept (`bad<LF>FORGED-C`), and its lone CR
and ESC are escaped (`\rOVER\u001B[31m`).

### 5. R2-4 guard, and the sink under stress

**R2-4 can fail.** I did not edit the checkout. I built a scratch root in my scratchpad
(`fakeroot/`) with an empty `api/DigitalHub.slnx`, an unchanged copy of the admin `Program.cs`,
and a copy of the public `Program.cs` with only its sink line reverted
(`diff --strip-trailing-cr` shows one line, 27:
`.WriteTo.Sink(ConsoleLogSink.ForConsole(...)));` to
`.WriteTo.Console(outputTemplate: LogFormat.ConsoleTemplate));`). I also copied the public
test project's Release output into `fakeroot/api/tests/bin/`, so `RepositoryRoot()` finds the
scratch root. Then `bash l0.sh && dotnet test DigitalHub.PublicApi.Tests.dll --filter "FullyQualifiedName~Program_registers_LogValueEscaper_and_ConsoleLogSink"`
(L0 14:25:14 and 14:25:18): exit 1, `Failed: 1, Passed: 1, Total: 2`:

```
Failed ...InfrastructureParityTests.Program_registers_LogValueEscaper_and_ConsoleLogSink(api: "public")
  DigitalHub.PublicApi/Program.cs does not write through ConsoleLogSink.ForConsole(
```

At the head the same theory passes (in the 36 above). The guard reads only `Program.cs`. See
finding R2-F1.

**Concurrency and long lines, live.** `conc.py` (scratchpad) sent 32 threads x 40 requests
to each API under `chcp 437`. Each path was about 7.8 KB of `%e2%97%99%0d%0a%1b` mixed with
text, tagged at both ends. Results, the same for each API:
`sent 1280 ..., errors 0`, `intact request lines 1280 other lines 0`, `max line bytes 6762`.
`scan.py`: 0 for every control count, valid UTF-8. No line was interleaved, cut or reordered.

**Very long and odd values** (harness2, through the sink). A 5,000,000-character value with
one LF gives `5000053 bytes, 160 ms, LF count 1` (the event's own newline only). A lone
surrogate gives `S a<U+FFFD>b` with no throw. 16 tasks x 500 events of 3 KB each give
`lines 8000, all start with [: True, raw ESC 0`.

**Stdout not available** (`stdout_closed.py`, public API started as a child of the script
with stdout on a pipe):
- **Reader closes the pipe:** 50 probe requests afterwards gave `HTTP/1.1 404 Not Found` x 50,
  max 24.9 ms, and `process alive: True`. The sink's write failure does not crash the process or
  affect requests.
- **Pipe never read:** 200 requests with 7.2 KB paths gave 404 x 198 and `ERR TimeoutError` x 2
  (3 s client timeout), with latency up to 3015 ms, and `process alive: True`. Once the pipe
  buffer fills, `Emit` blocks under its lock, request-log writes wait, and thread-pool threads
  stall. Serilog's own console sink also writes synchronously under a lock, so I take this to be
  the same behaviour as before the change (I did not run the base). Under IIS the module reads
  stdout. This is an observation, not a finding.

### 6. Security

| Check | Command | Exit | Result |
|---|---|---|---|
| npm audit | `npm audit --audit-level=high` in `website/`, `studio/` | 0, 0 | below the gate |
| npm audit gate | `RUNNER_TEMP=<scratch> bash ../.github/security/run-npm-audit.sh website` / `studio` | 0, 0 | `website: 0 finding(s) at the gate's level; 0 known, 0 new.` / `studio: ... 0 new.` |
| dotnet audit gate | `RUNNER_TEMP=<scratch> bash ../.github/security/run-dotnet-audit.sh` (cwd `api/`) | 0 | `dotnet: 0 finding(s) at the gate's level; 0 known, 0 new.` |
| Semgrep | `RUNNER_TEMP=<scratch> bash .github/security/run-semgrep.sh` | 0 | `semgrep: 1 finding(s) at the gate's level; 1 known, 0 new.`; no result in any `Log*` or `Console*` file |
| gitleaks | not installed | NOT RUN | `Security` jobs `gitleaks-pr` and `gitleaks-history` |
| Routes, roles, hosts, fields, body size, error shape; login changes | | N/A | No route, policy or response change; statuses as in Round 1 |
| Secrets in output | | | none printed; the throwaway `Auth__*` values were never echoed |

`DigitalHubContent_Studio` sessions, read-only: `0` before the first API start and `0` after the
last stop.

### 7. NOT RUN

- `website/` and `studio/` builds, browser suites, end-to-end: no file there changes, and
  end-to-end needs a database reset that this run must not make. CI's `website`,
  `website-browser` and `studio` jobs cover them.
- CI: nothing is pushed (R2-13). The `api` job covers C22 on Linux, including T6 (R18).
- IIS stdout log: no IIS here; residual R16, a Phase D hand-off.

### Findings

**R2-F1 (Minor): a Console sink added through configuration brings F1 back, and nothing guards
against it.** `ReadFrom.Configuration` stays in both `Program.cs` files, and
`Serilog.Sinks.Console` is still available through `Serilog.AspNetCore`. So an operator can add
Serilog's own console sink at deploy time with no code change, the case plan 2.3 raises for
file sinks. The R2-4 guard reads only `Program.cs` text, and no residual in plan section 10
covers this.

Steps: start the public API under `chcp 437` as in section 4, adding
`--Serilog:WriteTo:0:Name=Console --Serilog:WriteTo:1:Name=File --Serilog:WriteTo:1:Args:path=<scratch>\r2-filesink.txt`
(the same as two `Serilog:WriteTo` entries in `appsettings.json`). Then send
`curl -g --path-as-is "http://127.0.0.1:4291/api/v1/x%e2%97%99FORGED-CFG%e2%86%90[2J"` (404).

Expected: one line, no control byte, in every console output.
Actual (`cat -A` of the console file): the configured console sink writes a forged line and a
live ESC, next to the `ConsoleLogSink` line, which is safe:

```
[14:25:36 INF] HTTP GET /api/v1/x$
FORGED-CFG^[[2J responded 404 in 0.4659 ms$
[2026-11-22T14:25:36.4383546+02:00 INF] 1c4990dc2e0d4477b3f021365d8e22a2 HTTP GET /api/v1/xM-bM-^WM-^YFORGED-CFGM-bM-^FM-^P[2J responded 404 in 0.4659 ms$
```

`scan.py` on that console file gives `raw C0/DEL bytes 1`, `ESC bytes 1`, and a line not ending
CR LF. The configured File sink is safe: UTF-8, no control byte, one line. This is Minor because
it needs a deploy-time configuration change, which no `appsettings*.json` makes today. A guard
or a recorded residual (with a deploy note for Phase D, R16) would close it. The remedy is for
the developer and architect to choose.

No other finding. The flaky `UserRoleConcurrencyTests` did not fail in my runs, and I record
nothing new about it.

### Coverage table rows verified (Round 2)

| Item | Status | Evidence (this section) |
|---|---|---|
| Kept symbols never become control bytes in the console log, in both APIs | Verified, with R2-F1 for a configured Console sink | 1 (T6.1 red 437/850/864), 2 (C21 green), 4 (`chcp 437` live, `scan.py` 0 everywhere) |
| Arabic in the console log is readable UTF-8 | Verified | 1 (red), 2 (green), 4 (`/ar/` bytes `d9 85 ...` on both APIs) |
| Exception text: raw controls escaped, line breaks kept, lone CR escaped | Verified | 1, 2, 4 (Kestrel Host ESC/VT/FF/BS/DEL/NEL/U+2028/U+202E escaped in `{Exception}`), harness row 6 |
| A scope key from the request is escaped | Verified | 1 (T7 red on its first assertion), 2 (green), 4 (harness) |
| The sink writes no BOM and does not interleave events | Verified | 2 (T6.4, T6.5), 4 (BOM no), 5 (1280 concurrent 7.8 KB lines intact; 8000 in the harness) |
| The registration is held by a test that can fail | Verified (Program.cs only; R2-F1) | 5 (fails on the scratch root, passes at the head) |
| `df1e0cc` changes tests only; red evidence holds | Verified | 1 |
| Every base test still runs under its old name, on the new base | Verified | 2 (hashes equal run `45009404663`) |
| Stdout is never closed by the sink; a closed stdout does not stop the API | Verified | 2 (R2-5), 5 |
| CI on the pull-request head | NOT RUN | No push (R2-13) |

Verdict: APPROVED
