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

Verdict: CHANGES NEEDED
