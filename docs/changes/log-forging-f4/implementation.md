# log-forging-f4: implementation record

Developer, step 4. Change branch `change/log-forging-f4`, worktree
`D:\work\DigitalHub\dh-platform-claude-log-forging`. Gate 1: `plan-approval.md` ends
`Verdict: APPROVED` (11 conditions, followed below). First round: no `test-report.md` or
`delivery-approval.md` exists, so there are no findings to answer.

Read first: `docs/changes/README.md`, `AGENTS.md`, `ENGINEERING_STANDARDS.md` (B-4 to B-8,
S-3, A-13, P-6), `plan.md` (all of it), `plan-review.md`, `plan-approval.md`.

## 1. Base and merge base

The branch was fast-forwarded to `aca11b0` (#80, docs only) before this step, and the plan
commit `4c5a0f6` sits on it. So the merge base is `aca11b0`, not the plan's `266b124`:

```
$ git merge-base HEAD origin/rebuild/dotnet-platform
aca11b0daf0ab409d469184363017f829b074033
$ git rev-parse origin/rebuild/dotnet-platform
aca11b0daf0ab409d469184363017f829b074033
```

`aca11b0` changes only `docs/changes/GAP-11c-deferred/` and `docs/deferred-items.md`
(plan-approval, "Base moved"), nothing under `api/` and no test, so the 2.5 baselines still
hold (C11 confirms it). Condition 8: no rebase is needed today; before a push, rebase onto the
then-current base and re-run C1, C2 and C13.

## 2. Commits (section 4.2 order)

| # | Short SHA | Subject | What |
|---|---|---|---|
| 1 | `4c5a0f6` | log-forging-f4: Plan | The plan records (made before this step) |
| 2 | `51a6eb8` | log-forging-f4: Move the two log templates into LogFormat | Pure move (B-6) |
| 3 | `2b6d59e` | log-forging-f4: Add the log-forging tests (red) | The red tests, both suites |
| 4 | `26ac209` | log-forging-f4: Escape control characters in logged values | The fix, T4, the second parity row |
| 5 | the commit that adds this file | log-forging-f4: Implementation record | This file |

Commit 3 (`2b6d59e`) comes before commit 4 (`26ac209`) in `git log` (condition 3). Each body
says why and ends with the attribution trailer (condition 6). Paths were staged by name (B-5).
No lockfile changed (B-7).

## 3. What changed, by file (plan 4.1)

| File | Commit | Change |
|---|---|---|
| `api/src/DigitalHub.Api/Infrastructure/LogFormat.cs` | 2 | New. `ConsoleTemplate` and `RequestTemplate`, the two strings moved byte for byte from `Program.cs` |
| `api/src/DigitalHub.PublicApi/Infrastructure/LogFormat.cs` | 2 | New. The same text, namespace `DigitalHub.PublicApi.Infrastructure` |
| `api/src/DigitalHub.Api/Program.cs` | 2, 4 | Commit 2: the console template and request template literals become `LogFormat.ConsoleTemplate` and `LogFormat.RequestTemplate`. Commit 4: `.Enrich.With<LogValueEscaper>()` directly after `.Enrich.FromLogContext()`. No other line |
| `api/src/DigitalHub.PublicApi/Program.cs` | 2, 4 | The same three lines (26, 137; the new line after 24). The `KnownProxies` block is untouched (condition 7) |
| `api/src/DigitalHub.Api/Infrastructure/LogValueEscaper.cs` | 4 | New. `ILogEventEnricher` as plan 3.1: escapes every string, `char` and `Uri` property value, recursing into structures, sequences and dictionaries (keys too). CR, LF, tab become backslash r, n, t; other controls (C0, DEL, C1), U+2028, U+2029 and the bidirectional set (U+061C, U+200E, U+200F, U+202A to U+202E, U+2066 to U+2069) become backslash u and four upper-case hex digits. ZWJ and ZWNJ are kept. Clean values are returned as the same instance, and the event is only updated (`AddOrUpdateProperty`) after enumeration, when a value changed. `public static string Escape(string)` for T4. The predicate is written with integer code points, so the source holds no raw character |
| `api/src/DigitalHub.PublicApi/Infrastructure/LogValueEscaper.cs` | 4 | New. The same text, its own namespace (`diff` shows only line 6) |
| `api/tests/DigitalHub.PublicApi.Tests/InfrastructureParityTests.cs` | 2, 4 | Row `"LogFormat.cs"` (commit 2) and row `"LogValueEscaper.cs"` (commit 4). The summary's "six" becomes "eight" in commit 4, when eight is true |
| `api/tests/DigitalHub.PublicApi.Tests/PublicLogForgingTests.cs` | 3 | New. T1 (3 rows), T2 (4 rows), T3, T5 against the public API, `[Collection("PublicFormsSql")]` |
| `api/tests/DigitalHub.Api.Tests/LogForgingTests.cs` | 3 | New. The same tests against the admin API, `[Collection("SqlServer")]`. The only differences from the public file are the namespace, the `using` of the Infrastructure namespace, the class name, the collection, the base factory, and that the public file also asserts `404` (plan 5.1, T1 assertion 1) |
| `api/tests/DigitalHub.PublicApi.Tests/LogValueEscaperTests.cs` | 4 | New. T4: 14 `Escape` rows and 4 facts, 18 cases |
| `docs/changes/log-forging-f4/implementation.md` | 5 | This file |

How the tests are built (plan 5.1): each test makes its own factory subclass with a
collecting `ILogEventSink` that keeps the `LogEvent` objects. Each request carries a fresh
`X-Correlation-ID` (`Guid.NewGuid().ToString("N")`), and its request-log event is the one
whose `MessageTemplate.Text` equals `LogFormat.RequestTemplate` and whose `CorrelationId`
equals that id (T2 `correlation-id` row: by its unique `RequestPath`). Every assertion first
waits up to 5 s for that event and fails with "no request-log event for <id>" if it never
comes. The unsafe-character predicate (`IsUnsafe`) and the property walker are the tests'
own; they do not call `LogValueEscaper`. T5 builds and disposes its own
`HostingLoggingFactory` with `Serilog:MinimumLevel:Override:Microsoft.AspNetCore.Hosting`
at `Information`; no other test uses it. Failure messages show unsafe characters as
`<U+XXXX>`, so no raw control character reaches the console or a `.trx` file. All control
characters in the tests are built from C# escapes (`\r`, `\n`, `\u001b`, and the escapes for
U+2028 and U+202E) or from hex code points (`(char)Convert.ToInt32(hex, 16)` in T4).

## 4. Before running (5.3)

- **L0**, before every local test run (C2, C4, C5, C6 to C8, C9, C10, C12, C15):
  `tasklist //FI "IMAGENAME eq testhost.exe"` and `... vstest.console.exe` each printed
  `INFO: No tasks are running which match the specified criteria.`; the read-only query
  `SELECT COUNT(*) FROM sys.dm_exec_sessions WHERE database_id = DB_ID('DigitalHubContent_Test') AND session_id <> @@SPID`
  (sqlcmd, Windows authentication) printed `0`, exit 0. Server `localhost` (only the
  data source was read from `ConnectionStrings:Content`; nothing else printed).
- **L1** `npm ci` in `website/`: exit 0.
- **L2** `dotnet --version`: `10.0.401`. Release only throughout.

No command was refused by this session's safety check. Nothing is NOT RUN except where said.

## 5. Commands and results (5.4)

All in `api/` unless said. Full outputs are in the session scratchpad; the relevant lines are
quoted.

### Commit 2 (`51a6eb8`)

**C1** `dotnet build DigitalHub.slnx -c Release`: exit 0, `13 Warning(s)`, `0 Error(s)`. A
`--no-incremental` rebuild listed no warning outside `DigitalHub.ContentImport`.

**C2** `dotnet test tests/DigitalHub.PublicApi.Tests/DigitalHub.PublicApi.Tests.csproj -c Release --no-build --filter "FullyQualifiedName~InfrastructureParityTests"`: exit 0,
`Passed!  - Failed:     0, Passed:     8, Skipped:     0, Total:     8` (7 rows and T-D2).

**C3** `git diff HEAD~1 -- 'api/src/*/Program.cs' | grep '^[-+]'`, exit 0:

```
--- a/api/src/DigitalHub.Api/Program.cs
+++ b/api/src/DigitalHub.Api/Program.cs
-    .WriteTo.Console(outputTemplate: "[{Timestamp:O} {Level:u3}] {CorrelationId} {Message:lj}{NewLine}{Exception}"));
+    .WriteTo.Console(outputTemplate: LogFormat.ConsoleTemplate));
-    options.MessageTemplate = "HTTP {RequestMethod} {RequestPath} responded {StatusCode} in {Elapsed:0.0000} ms";
+    options.MessageTemplate = LogFormat.RequestTemplate;
--- a/api/src/DigitalHub.PublicApi/Program.cs
+++ b/api/src/DigitalHub.PublicApi/Program.cs
-    .WriteTo.Console(outputTemplate: "[{Timestamp:O} {Level:u3}] {CorrelationId} {Message:lj}{NewLine}{Exception}"));
+    .WriteTo.Console(outputTemplate: LogFormat.ConsoleTemplate));
-    options.MessageTemplate = "HTTP {RequestMethod} {RequestPath} responded {StatusCode} in {Elapsed:0.0000} ms";
+    options.MessageTemplate = LogFormat.RequestTemplate;
```

Only the two literals change, in both files, and the constants hold the same strings.

### Commit 3 (`2b6d59e`), red

**C1**: exit 0, `13 Warning(s)`, `0 Error(s)`.

**C4** `dotnet test tests/DigitalHub.PublicApi.Tests/DigitalHub.PublicApi.Tests.csproj -c Release --no-build --filter "FullyQualifiedName~PublicLogForgingTests"`: exit 1,
`Failed!  - Failed:     5, Passed:     4, Skipped:     0, Total:     9`. The four that pass are
T2's four rows. Each failure's first assertion line:

```
Failed ...PublicLogForgingTests.A_line_break_in_the_request_line_stays_on_one_log_line(row: "encoded-path")
  The console line is split or reordered: [2026-11-22T11:34:35.1294509+02:00 INF] e1abeaf81c83418aa05645cbc0da230a HTTP GET /api/v1/x<U+000D><U+000A>FAKE-LINE-b287cda5 responded 404 in 0.5783 ms<U+000D><U+000A>
Failed ...(row: "decoded-path")
  The console line is split or reordered: [... INF] d8471d7af68a4ef5b8a11211fa553b16 HTTP GET /api/v1/x<U+000D><U+000A>FAKE-LINE-49bd632d responded 404 in 0.0854 ms<U+000D><U+000A>
Failed ...(row: "method")
  The console line is split or reordered: [... INF] 438f7a80a4d44866845d4254c7619348 HTTP GET<U+000D><U+000A>FAKE-LINE-94469ad9 /api/v1/x responded 404 in 0.0785 ms<U+000D><U+000A>
Failed ...PublicLogForgingTests.Values_and_scopes_logged_through_ILogger_are_escaped
  Value is v<U+000D><U+000A>FAKE<U+001B>[31m<U+2028><U+202E> (String), expected v\r\nFAKE\u001B[31m\u2028\u202E
Failed ...PublicLogForgingTests.The_framework_request_starting_event_is_escaped_too
  The console line is split or reordered: [... INF]  Request starting HTTP/1.1 GET http://localhost/api/v1/x<U+000D><U+000A>FAKE-LINE-11f607f5 - null null<U+000D><U+000A>
```

All three T1 rows fail on assertion 3 (the one-line check), so assertions 1 (response equal
to the control's, and `404`) and 2 (one event per correlation id, markers kept apart) passed
first. The `encoded-path` row, the test the ISO-2 condition names, fails on assertion 3.

T5's captured values at commit 3 (from the test output):

```
Request starting, decoded-path probe, captured Path = /api/v1/x<U+000D><U+000A>FAKE-LINE-11f607f5
Request starting, method probe, captured Method = GET<U+000D><U+000A>FAKE-LINE-1b036045
```

So hosting's "Request starting" `Path` is the decoded path, with a raw CR LF, not
percent-encoded (plan 5.1, finding A).

**C5** `dotnet test tests/DigitalHub.Api.Tests/DigitalHub.Api.Tests.csproj -c Release --no-build --filter "FullyQualifiedName~LogForgingTests"`: exit 1,
`Failed!  - Failed:     5, Passed:     4, Skipped:     0, Total:     9`, the same split:

```
Failed ...LogForgingTests.A_line_break_in_the_request_line_stays_on_one_log_line(row: "method")
  The console line is split or reordered: [2026-11-22T11:34:52.7515143+02:00 INF] 9317b3ede52f4f76b1a06df56260451f HTTP GET<U+000D><U+000A>FAKE-LINE-1e2f2bc3 /api/v1/x responded 401 in 1036.0086 ms<U+000D><U+000A>
Failed ...(row: "decoded-path")
  The console line is split or reordered: [... INF] 5d984b15362141d49c109c0d879c6249 HTTP GET /api/v1/x<U+000D><U+000A>FAKE-LINE-22b2f7f2 responded 401 in 4.1028 ms<U+000D><U+000A>
Failed ...(row: "encoded-path")
  The console line is split or reordered: [... INF] 6f7b8221d673418794c8b0a0982f4591 HTTP GET /api/v1/x<U+000D><U+000A>FAKE-LINE-e8bd6a91 responded 401 in 1.0103 ms<U+000D><U+000A>
Failed ...LogForgingTests.Values_and_scopes_logged_through_ILogger_are_escaped
  Value is v<U+000D><U+000A>FAKE<U+001B>[31m<U+2028><U+202E> (String), expected v\r\nFAKE\u001B[31m\u2028\u202E
Failed ...LogForgingTests.The_framework_request_starting_event_is_escaped_too
  The console line is split or reordered: [... INF]  Request starting HTTP/1.1 GET http://localhost/api/v1/x<U+000D><U+000A>FAKE-LINE-601dc6a7 - null null<U+000D><U+000A>
Request starting, decoded-path probe, captured Path = /api/v1/x<U+000D><U+000A>FAKE-LINE-601dc6a7
Request starting, method probe, captured Method = GET<U+000D><U+000A>FAKE-LINE-46b411a0
```

The admin API answers `401` for these paths (its fallback authorization), for the probe and
the control alike, which assertion 1 compares. The plan asserts `404` on the public API only.

Before committing commit 3 I ran C4 once on the uncommitted public file (the same result:
`Failed: 5, Passed: 4, Total: 9`). The run quoted above is on the committed `2b6d59e` build.

### Commit 4 (`26ac209`), green

**C1** `dotnet build DigitalHub.slnx -c Release --no-incremental`: exit 0, `13 Warning(s)`,
`0 Error(s)`; all 13 warning lines are in `DigitalHub.ContentImport` (`grep "warning " | grep -v ContentImport` printed nothing).

**C6** (C4's command): exit 0, `Passed!  - Failed:     0, Passed:     9, Skipped:     0, Total:     9`.

**C7** (C5's command): exit 0, `Passed!  - Failed:     0, Passed:     9, Skipped:     0, Total:     9`.

T3 and T5 are green at commit 4 in both suites, so R2 did not arise (condition 1).

**C8** `dotnet test tests/DigitalHub.PublicApi.Tests/DigitalHub.PublicApi.Tests.csproj -c Release --no-build --filter "FullyQualifiedName~LogValueEscaperTests|FullyQualifiedName~InfrastructureParityTests"`: exit 0,
`Passed!  - Failed:     0, Passed:    27, Skipped:     0, Total:    27` (T4's 18, T-D1's 8 rows, T-D2).

**C9** `dotnet test tests/DigitalHub.PublicApi.Tests/DigitalHub.PublicApi.Tests.csproj -c Release --no-build --logger "trx;LogFileName=public-api-tests.trx"`: exit 0,
`Passed!  - Failed:     0, Passed:   131, Skipped:     0, Total:   131`;
`<Counters total="131" executed="131" passed="131" failed="0" error="0" ...>`.

**C10** `dotnet test tests/DigitalHub.Api.Tests/DigitalHub.Api.Tests.csproj -c Release --no-build --logger "trx;LogFileName=api-tests.trx"`: exit 0,
`Passed!  - Failed:     0, Passed:   605, Skipped:     0, Total:   605, Duration: 2 m 3 s`;
`<Counters total="605" executed="605" passed="605" failed="0" error="0" ...>`.

**C11** The plan's pipeline on each `.trx` (`grep -o '<UnitTestResult [^>]*testName="[^"]*"' | sed 's/.*testName="//;s/"$//' | grep -v -e 'LogForgingTests' -e 'LogValueEscaperTests' -e 'LogFormat.cs' -e 'LogValueEscaper.cs' | LC_ALL=C sort`, then `sha256sum` and `wc -l`):

```
api-tests.trx         596 lines  6fb675a4da363d19f35ebc20ba0202dd6a348baf502ac46ed07fa73518d41858
public-api-tests.trx  102 lines  6eb8f6741f4ca12d88fbe0dbc84408b27b0d05da92357e2ccb5bb37c81738740
```

Both equal the base run `45004337026` hashes in plan 2.5, so every base test still runs under
its old name.

**C12** One-off: appended `X` to the comment `// Checked as sinks render it; ...` in the
public `LogValueEscaper.cs`, ran C2's filter: exit 1,
`Failed: 1, Passed: 8, Total: 9`, with

```
Failed ...InfrastructureParityTests.The_shared_infrastructure_matches_the_admin_copy(file: "LogValueEscaper.cs")
  LogValueEscaper.cs differs from the admin copy at line 116: admin "                // Checked as sinks render it; replaced by the escaped text only when unsafe.", public "                // Checked as sinks render it; replaced by the escaped text only when unsafe.X"
```

Reverted with `git checkout -- <file>`; `git status --short` printed nothing, exit 0.

**C13** `git diff --stat aca11b0...HEAD` (the merge base, section 1), at commit 4:

```
 api/src/DigitalHub.Api/Infrastructure/LogFormat.cs |  13 +
 .../Infrastructure/LogValueEscaper.cs              | 170 +++++
 api/src/DigitalHub.Api/Program.cs                  |   5 +-
 .../Infrastructure/LogFormat.cs                    |  13 +
 .../Infrastructure/LogValueEscaper.cs              | 170 +++++
 api/src/DigitalHub.PublicApi/Program.cs            |   5 +-
 api/tests/DigitalHub.Api.Tests/LogForgingTests.cs  | 412 ++++++++++++
 .../InfrastructureParityTests.cs                   |   4 +-
 .../LogValueEscaperTests.cs                        | 133 ++++
 .../PublicLogForgingTests.cs                       | 413 ++++++++++++
 docs/changes/log-forging-f4/plan-approval.md       | 191 ++++++
 docs/changes/log-forging-f4/plan-review.md         | 285 ++++++++
 docs/changes/log-forging-f4/plan.md                | 730 +++++++++++++++++++++
 13 files changed, 2539 insertions(+), 5 deletions(-)
```

Exactly the files of plan 4.1 (this file is added by commit 5). Nothing under `website/`,
`studio/`, `.github/`, `packages/`, migrations or lockfiles, and no `ci.yml` or ISO-5 file.
The plan's literal `git diff --stat 266b124...HEAD` shows 20 files: these 13 plus the 7
docs-only files of the base commit `aca11b0` (`docs/changes/GAP-11c-deferred/*`,
`docs/deferred-items.md`), which are not this change's.

**C14a** Manual probe, public API only, port 4291. Session count on
`DigitalHubContent_Studio` before (read-only `sys.dm_exec_sessions` query): `0`. Started
from `api/` with the plan's command, in the background, console to a scratch file. Then:

```
$ curl --path-as-is -s -o /dev/null -w "%{http_code}\n" "http://127.0.0.1:4291/api/v1/x%0d%0aFAKE-LINE"
404
curl exit 0
$ grep -n "FAKE-LINE" c14a-console.txt
8:[2026-11-22T11:42:12.6794901+02:00 INF]  Request starting HTTP/1.1 GET http://127.0.0.1:4291/api/v1/x\r\nFAKE-LINE - null null
9:[2026-11-22T11:42:12.6806693+02:00 INF] 022ab91d38cf45cbb7c2a05101571f45 HTTP GET /api/v1/x\r\nFAKE-LINE responded 404 in 0.2741 ms
10:[2026-11-22T11:42:12.6809078+02:00 INF]  Request finished HTTP/1.1 GET http://127.0.0.1:4291/api/v1/x\r\nFAKE-LINE - 404 null application/problem+json 1.8984ms
$ grep -c "^FAKE-LINE" c14a-console.txt
0
```

The request-log line (9) is one line with the escaped `\r\n`, and no line starts with
`FAKE-LINE`. **Difference from the plan's expectation, reported:** the plan expected one
match; there are three. The process was started from `api/`, so its content root was `api/`
(`Content root path: D:\work\DigitalHub\dh-platform-claude-log-forging\api` in the log), where
there is no `appsettings.json` (it lives in `src/DigitalHub.PublicApi/`). The shipped
`Microsoft.AspNetCore: Warning` override was therefore not loaded, and hosting's "Request
starting" and "Request finished" events were written too. Each of those is also one line with
the control characters escaped, which is what T5 asserts. Nothing was changed to get this.

**C14b** Stopped the C14a process (PID 36404, `dotnet.exe`, started by me), restarted it the
same way with `--Serilog:MinimumLevel:Override:Microsoft.AspNetCore.Server.Kestrel=Debug`:

```
$ curl -s -o /dev/null -w "%{http_code}\n" -X "$(printf 'GE\033T')" http://127.0.0.1:4291/api/v1/x
400
curl exit 0
[2026-11-22T11:42:48.4632282+02:00 DBG]  Connection id "0HNQ8FJS0LKRL" bad request data: "Invalid request line: 'GE\x1BT /api/v1/x HTTP/1.1\x0D'"
Microsoft.AspNetCore.Server.Kestrel.Core.BadHttpRequestException: Invalid request line: 'GE\x1BT /api/v1/x HTTP/1.1\x0D'
   at Microsoft.AspNetCore.Server.Kestrel.Core.Internal.Http.HttpParser`1.GetUnknownMethodLength(ReadOnlySpan`1 span)
   ...
$ grep -c "responded" c14b-console.txt
0
```

Kestrel refuses the non-token method with `400` before any middleware: there is no
request-log line. Its "bad request data" message is one line, with the bytes escaped by
Kestrel itself (`\x1B`, `\x0D`). The lines after it are the `{Exception}` slot's stack trace,
which is multi-line by nature (plan 4.4, R4). Stopped the process (PID 37900, mine). Session
count on `DigitalHubContent_Studio` after: `0`. The count did not change, so the probe opened
no database connection.

**C15** One-off edits, each reverted with `git checkout -- <file>` and ending with
`git status --short` empty (exit 0). Each was built in Release and run against T2.

- (a) `builder.UseSetting("Serilog:MinimumLevel:Override:Microsoft.AspNetCore.Hosting", "Information")`
  added to `LoggingFactory` in both test files. Public: exit 1, `Failed: 1, Passed: 3, Total: 4`;
  admin: exit 1, `Failed: 1, Passed: 3, Total: 4`. Both fail the `query` row:

  ```
  (public) A value that is not logged reached the log: QueryString = ?q=%0d%0aNOTLOGGED-12a2f410; message = Request starting "HTTP/1.1" "GET" "http"://"localhost""""/api/v1/t2-3571d988""?q=%0d%0aNOTLOGGED-12a2f410" - null null; ...
  (admin)  A value that is not logged reached the log: QueryString = ?q=%0d%0aNOTLOGGED-ab7d8f4f; message = Request starting "HTTP/1.1" "GET" "http"://"localhost""""/api/v1/t2-e44080b0""?q=%0d%0aNOTLOGGED-ab7d8f4f" - null null; ...
  ```
- (b) `options.EnrichDiagnosticContext = (d, c) => d.Set("UserAgent", c.Request.Headers.UserAgent.ToString());`
  in the public `Program.cs` only. Exit 1, `Failed: 1, Passed: 3, Total: 4`, the `user-agent` row:
  `A value that is not logged reached the log: UserAgent = abc\r\nNOTLOGGED-91ace2a7` (escaped
  by the enricher, but logged, which T2 forbids).
- (c) The public `CorrelationIdMiddleware.IsAcceptable` made to return `true` for any
  non-empty value. Run with T2 and the parity tests: exit 1, `Failed: 2, Passed: 11, Total: 13`:
  the `correlation-id` row (`The forged correlation id was used: abc\r\nNOTLOGGED-0e59e221`)
  and, as expected, the T-D1 row for `CorrelationIdMiddleware.cs` (`differs from the admin copy at line 32`).

After C15 the solution was rebuilt from the clean tree (exit 0) before C14.

### The B check (condition 2), at commit 4

On `git diff aca11b0...HEAD` (the merge base):

```
LC_ALL=C.UTF-8 grep -cP '[\x{061C}\x{200E}\x{200F}\x{2028}\x{2029}\x{202A}-\x{202E}\x{2066}-\x{2069}]'   0   exit 1
LC_ALL=C grep -cP '[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]'                                                        0   exit 1
LC_ALL=C.UTF-8 grep -cP '[\x{0080}-\x{009F}]'                                                               0   exit 1
positive controls: printf 'a\xe2\x80\xaeb\n' | <bidi class>   1  exit 0
                   printf 'a\x1bb\n'         | <C0 class>     1  exit 0
                   printf 'a\xc2\x85b\n'     | <C1 class>     1  exit 0
```

On the files themselves (`git ls-files` limited to the 10 files of 4.1 plus the three
records, 13 files): `grep -c` with the bidi class printed `0` for each file, and `grep -l`
with each of the three classes listed no file, exit 1 each.

**Reported, fixed before any commit:** the first write of `PublicLogForgingTests.cs` came out
with raw U+2028, U+2029, U+202E and the other bidirectional characters in four lines (the T3
input and the `IsUnsafe` predicate), where I had written their C# escapes: the escapes were
decoded on the way into the file. The Release build failed on it (`CS1010: Newline in
constant`, because U+2028 ends a C# line), and the bidi scan found it. I rewrote those four
lines from ASCII placeholders, so the file holds the six-character C# escapes, and scanned
again (0, 0, 0) before the build passed and before commit 3. `LogValueEscaper.cs` and
`LogValueEscaperTests.cs` use integer code points and hex strings instead, so they hold no
such escape at all. No commit ever held a raw character (the diff check above).

**Final head (commit 5).** The same three classes were run on `git diff --cached aca11b0`
with this file staged, which is the content of commit 5, and on the 14 files (the 13 above
plus this file): `0`, exit 1, for each class, and the three positive controls `1`, exit 0.
After the commit, the same commands on `git diff aca11b0...HEAD` gave the same counts (quoted
in the developer's reply to the orchestrator, since this file cannot hold its own commit's
result).

## 6. NOT RUN, and covered elsewhere

- **CI** (plan 5.5): not run, because nothing is pushed (condition 11). Covered by the `api`
  job ("Build (Release)", "Integration tests (Release)" `total="605"`, "Public API
  integration tests (Release)" `total="131"`), Security, Workflow lint, `website`,
  `website-browser` and `studio`, on the pull-request head once the owner confirms the push.
- **Vitest, Playwright and the end-to-end suite**: not run. This change touches only `api/`
  and its two test projects; no `website/` or `studio/` file changes. Covered by CI's
  `website`, `website-browser` and `studio` jobs.
- **Migrations**: none (plan 7). Nothing was written to any database.

## 7. Coverage table

| Item | Source | Status | Evidence |
|---|---|---|---|
| `%0d%0a` in the path gives one console line, escaped, in the public API | ISO-2 delivery-approval "F4 weighed"; test-report F4 | Done | T1 `encoded-path` red in C4, green in C6; C14a line 9 |
| The same in the admin API | delivery-approval V10, "F4 weighed" | Done | T1 `encoded-path` red in C5, green in C7 |
| The red test is committed and shown failing before the fix, in each API's suite | S-3, B-6; owner's request | Done | `2b6d59e` before `26ac209`; C4 and C5 `Failed: 5, Passed: 4, Total: 9`, all T1 rows on assertion 3 |
| Escaped, not dropped: the operator sees the control characters | test-report F4 "Expected"; plan 3.1 | Done | T1 assertion 4 green (C6, C7); C14a shows `x\r\nFAKE-LINE` |
| Every attacker-controlled logged value is covered: path, method, `RateLimitLog`'s path and method, correlation id, MEL scopes, `char` and `Uri` scalars | Caller's request; plan 2.2, 3.1 | Done | T1 path and method rows; T3 (scope, string, sequence, `char`); T4 `Enrich_escapes_char_and_uri_scalars`; the enricher covers every property, so `RateLimitLog`'s `Path` and `Method` too; T2 `correlation-id` |
| ASP.NET Core's own events (hosting "Request starting", Kestrel bad requests) are escaped when their level is turned up | Review round 1, finding 3; plan 2.2 | Done | T5 red (C4, C5), green (C6, C7); C14a lines 8 and 10; C14b Kestrel's one-line "bad request data" |
| Bidirectional formatting characters are escaped; ZWJ and ZWNJ are kept | Review round 1, finding 7; plan 3.1 | Done | T4 rows `right-to-left-override`, `isolates`, `marks`, `separators`, `zwnj-zwj` (C8); T3 U+202E |
| Values that are not logged (query, headers) stay out of the log, and that guard is shown able to fail | Caller's request; A-13; review round 1, finding 2 | Done | T2 green at commits 3 and 4; C15 (a), (b), (c) each fail it |
| A non-token method is refused by Kestrel before the pipeline | Review round 1, finding 8; plan 2.2 | Done | C14b: `400`, no request-log line, Kestrel's line quoted |
| Console, test sinks and configured file or structured sinks all receive escaped values | Caller's request; plan 2.3 | Done | Enricher in the logger before dispatch: T1 to T5 read the services sink, T1 assertion 3 renders the console template, C14a shows the real console. A configured file sink receives the same enriched event (not run separately; by construction, plan 3.1) |
| No change to any response | Caller's request; P-7 | Done | T1 assertion 1 (probe equals control) green at commits 3 and 4; C9, C10 all pass |
| The six must-not-drift files are unchanged, and both new shared files are under T-D1 | ISO-2 plan 3.4.2 | Done | C13 (no change to the six); C8 parity 8 rows green; C12 shows the new row can fail |
| The `Program.cs` change is identical in both APIs | ISO-2 group C | Done | C3, and the commit-4 diff (the same `.Enrich.With<LogValueEscaper>()` line after `.Enrich.FromLogContext()` in both) |
| Every base test still passes under its old name (596 admin, 102 public) | Base run 45004337026 | Done | C11 hashes equal 2.5; C9 131, C10 605, 0 failed |
| No file in ISO-5's area changes, and no `ci.yml` change | Caller's request | Done | C13 |
| CI on the pull-request head is green, and again on the base after the merge | `AGENTS.md`; B-3 | NOT RUN | No push until the owner confirms (condition 11). CI jobs named in section 6 |

## 8. For the tester

- Merge base `aca11b0`, not `266b124` (section 1). The plan's C13 command with `266b124`
  also lists the 7 base docs files.
- The admin API answers `401` on `/api/v1/x` (probe and control alike).
- C14a gave three `FAKE-LINE` lines, not one, because started from `api/` the process found no
  `appsettings.json` (section 5, C14a). Starting it with `--contentRoot src/DigitalHub.PublicApi`
  should give the one request-log line the plan expects; I did not re-run it that way.
- The one-off raw-character slip in the first write of `PublicLogForgingTests.cs` (section 5,
  B check) never reached a commit; please repeat the B check on the commits yourself.

Status: READY FOR TEST
