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

Round 1 ended `Status: READY FOR TEST` at `1b7377a`.

## 9. Rework round 1: test-report Round 1 (`Verdict: CHANGES NEEDED`)

I read `test-report.md` Round 1 in full. This round changes no code and no test. Finding F1
cannot be fixed within the approved plan without a design choice the plan does not make, so
the change goes back to step 1 (`docs/changes/README.md`, "Loops"; plan-approval condition 1).
I wrote no red test for F1, because the red test depends on which remedy is chosen. No test
was run in this round, and no database was touched.

### F1 (Major): kept symbols become control bytes on a code page 437 console

**What I found.** The tester's account matches the design. `LogValueEscaper` works on UTF-16
characters and keeps every character that is not a control, a separator or a bidirectional
character (plan 3.1). The console sink writes through `Console.Out`, and that encodes with the
process's console output encoding. Under code page 437 that encoding maps printable symbols
(U+25D9, U+266A, U+2190, U+2022, U+25D8, U+2302 and others) to the bytes 0x0A, 0x0D, 0x1B, 0x07,
0x08 and 0x7F. Plan 3.1, 3.4 and 10 never consider the encoding step after rendering, and no
residual covers it. T1 assertion 3 checks the rendered string, so it cannot see the bytes.

**Why it is back to the architect.** Each remedy below changes something the plan fixes:
plan 4.1 limits `Program.cs` to three lines and lists every file, plan 3.1 fixes the escape
set ("every other character is kept"), and 5.1 fixes the tests. Each remedy also has
trade-offs (Arabic readability, process-wide state, the IIS stdout log) that are design
decisions, not implementation details.

**Options, with my notes (not chosen):**

| # | Remedy | For | Against | Red test it needs |
|---|---|---|---|---|
| A | Set `Console.OutputEncoding` to UTF-8 without a BOM at start-up, in both `Program.cs` files, before `UseSerilog` | One line per API. Arabic stays readable. It matches the tester's control run under code page 65001. No new dependency | It is process-wide, not scoped to the sink. With a real console attached it also changes the console's code page. Under IIS (the ASP.NET Core Module's stdout log) the log file becomes UTF-8. That needs confirming on Windows Server, and the tester did not measure that path. Someone reading the log with a code page 437 viewer sees mojibake, not control bytes. It is a new `Program.cs` line outside plan 4.1 | A test that captures the bytes the console sink writes. Today's suites have no such hook: `Console.OutputEncoding` is process-global in the test host, so a test that sets or reads it can interfere with other tests. That would need its own design, for example a child process run with a code page 437 console, or (B) below |
| B | Replace `WriteTo.Console` with a sink that writes UTF-8 bytes to `Console.OpenStandardOutput()`, built on `MessageTemplateTextFormatter(LogFormat.ConsoleTemplate)`, in a new shared Infrastructure file under T-D1 | Scoped to the log sink only, whatever the console code page. Unit-testable on a `MemoryStream`: render a U+25D9 path and assert no byte in 0x00 to 0x1F (except the final CR LF) or 0x7F | New files (two copies and a parity row). It replaces the shipped sink, so the colour theme and the sink's own synchronisation are lost unless they are re-done | Byte test on the sink's stream, red against today's `Console.Out` path with a code page 437 encoder (`CodePagesEncodingProvider`, in-box) |
| C | Also escape every character that some OEM or ANSI code page maps to a control byte, using a fixed list (the code page 437 and 850 "graphic" glyphs U+263A to U+266B, U+2190 to U+2195, U+25xx and U+2302) | Stays inside the escaper and its rule, "escape, don't drop". Works for any sink and any console. No process-wide state | The list depends on the code page and must be kept up to date. Other code pages (for example 720 Arabic, 864) map other symbols, so it is never complete. It changes plan 3.1's escape set and T4's rows | T4 rows, and a T1 row with `%e2%97%99`, asserting that the console line encoded with code page 437 holds no control byte |
| D | Escape every non-ASCII character (`\uXXXX`) | Complete for every code page | Arabic paths become unreadable in the log, which plan 3.1 rejects ("non-ASCII letters (Arabic among them) ... kept") | As C |

My lean, for the architect only: B (or A, if the IIS stdout log is confirmed to be UTF-8 and
read as such), with a byte-level red test. In both, the escaper keeps Arabic text. I have
not decided it and have not implemented it.

### F2 (Minor): Kestrel's `BadHttpRequestException` puts raw `Host` characters into `{Exception}`

Accepted. R4 in plan 10 says "no request value is known to reach `{Exception}` today", and the
tester shows Kestrel's own exception text holding raw ESC, VT, FF, BS and DEL from the `Host`
header, at Debug on `Microsoft.AspNetCore.Server.Kestrel` only (hidden at the shipped
`Warning` level). R4 is the architect's text, and the plan keeps the `{Exception}` slot out
of scope (4.4), so I have not changed either. **Correction to my own record:** my C14b note
(section 5) said the lines after Kestrel's message were "the `{Exception}` slot's stack trace,
which is multi-line by nature (plan 4.4, R4)". That is true for that probe. But the slot can
also hold raw request bytes from the `Host` header, so R4's reasoning does not cover Kestrel's
own events. For the architect, there are two options. (i) Correct R4 into a recorded residual,
"raw request bytes can reach `{Exception}` through Kestrel's `BadHttpRequestException`, at Debug
or below only". (ii) Escape the exception text in the console sink, with a template or a
formatter that renders `{Exception}` through `Escape` line by line, keeping the CR LF
between stack frames. That choice is tied to F1 option B.

### F3 (Minor): nothing enforces constant message templates

Accepted. All 15 log calls in `api/src` use constant templates (the tester's grep). No rule
holds it: `api/` has no `.editorconfig`, `Directory.Build.props` or `.globalconfig` (checked:
`ls api/.editorconfig api/Directory.Build.props .editorconfig` finds none). Raising CA2254 to
an error needs one of those new files, or a `<WarningsAsErrors>` change in both API
`.csproj` files. Neither is in plan 4.1, and CI's build would then also enforce it, so this is a
scope change for the architect. The alternative is a recorded residual next to R11. Also for
the architect: attacker text used as a scope key (the tester's harness row 12) is not escaped,
because the escaper does not rename properties. No call site does this today.

### Condition 2 on this round's edit

This round changes only this file. The raw-character check on the file and on
`git diff aca11b0` with it staged is quoted in the developer's reply. The symbols above are
written as `U+XXXX` text, never as raw characters.

Round 1 rework ended `Status: BACK TO ARCHITECT` at `4d7c652` (before the rebase).

## 10. Round 4: implementing the revised plan (gate 1 Round 2)

`plan-approval.md` Round 2 ends `Verdict: APPROVED`, with conditions R2-1 to R2-13, and
`plan-review.md` Round 3 ends `Verdict: APPROVED`. This section answers test-report Round 1's
findings through the round 4 plan (3.5, 4.1.1, 4.2 commits 6 to 9, 5.7).

### 10.1 Records commit and rebase (R2-1a, R2-9)

- R2-1a: the round 4 records (`plan.md`, `plan-review.md`, `plan-approval.md`, and the
  tester's `test-report.md`, untracked until then) were committed unchanged, before any code,
  as `log-forging-f4: Record the round 4 plan, its review and approval`. Before the commit I
  scanned the four files: the bidi, C0/DEL and C1 classes and the UTF-8 sequences of U+25D9,
  U+266A and U+2190 each printed `0` for every file.
- R2-9: the base moved to `3b31f96` (ADM-12e, #81). I rebased this unpushed branch onto it
  first, before writing any round 4 code, so every round 4 run below is on the new base and
  the post-rebase re-runs are the runs themselves.

  ```
  $ git rebase origin/rebuild/dotnet-platform
  Successfully rebased and updated refs/heads/change/log-forging-f4.
  $ git merge-base HEAD origin/rebuild/dotnet-platform
  3b31f96bfca89ddbc3cdcecec5be94e56a8bf9db
  ```

  No conflict. The commits got new SHAs (old to new): `4c5a0f6` to `46e757e` (Plan),
  `51a6eb8` to `dfaa021` (LogFormat move), `2b6d59e` to `fe46ac8` (red tests), `26ac209` to
  `115c7a0` (fix), `1b7377a` to `2aaad64` (implementation record), `4d7c652` to `edf0f8b`
  (rework round 1), `7e7c0c8` to `510ea25` (round 4 records). The red evidence in sections 5
  and in `test-report.md` section 1 was taken at `2b6d59e`, which has the same tree under
  `api/` as `fe46ac8` apart from the base's two ADM-12e files.
- **New base figures.** The base's `push` CI run is `45009404663` (workflow CI, `success`,
  head `3b31f96bfca89ddbc3cdcecec5be94e56a8bf9db`). I downloaded its `api-test-report`
  artifact and ran C11's pipeline on it, with `-e 'ConsoleLogSink'` added to the `grep -v`
  (C22):

  ```
  api-tests.trx:        total="602" failed="0"; 602 names, 6853f89bd88542c84cc98b2828be5d4de04b919707411eeab9197d80d2505236
  public-api-tests.trx: total="102" failed="0"; 102 names, 6eb8f6741f4ca12d88fbe0dbc84408b27b0d05da92357e2ccb5bb37c81738740
  ```

  These replace plan 2.5's 596 and 102 (R2-9).

### 10.2 Expected totals, stated before any run (R2-7)

New tests, per the plan and the R2 conditions:

| Addition | Public | Admin | Commit |
|---|---|---|---|
| Round 1 tests (9 log-forging; public also 18 T4 and 2 parity rows) | 29 | 9 | on the branch |
| `ConsoleLogSink.cs` parity row | 1 | 0 | 6 |
| T6 (5.7: 7 code-page rows and 4 facts) | 11 | 11 | 7 |
| R2-3 fact `A_lone_carriage_return_in_exception_text_is_escaped` | 1 | 1 | 7 |
| T7 `A_scope_key_from_the_request_is_escaped` | 1 | 1 | 7 |
| R2-4 registration theory (rows `admin`, `public`) | 2 | 0 | 7 |
| T4 additions (5.7: 3 rows and 1 fact) | 4 | 0 | 8 |
| R2-3 T4 rows (`000D` alone, `000A` alone) | 2 | 0 | 8 |

Expected `total=`, against the new base (102 public, 602 admin):

| After | Public | Admin |
|---|---|---|
| The rebase (round 1 head) | 131 | 611 |
| Commit 6 (C16) | 132 | 611 |
| Commit 7 | 147 | 624 |
| Commit 8 (C22) | 153 | 624 |

The plan's 148 and 617 were against the old base (596 admin) and without the R2 additions:
148 + 1 + 2 + 2 = 153, and 617 + 6 (ADM-12e) + 1 = 624. C19 and C20 each select 22 tests (12
in `ConsoleLogSinkTests`, 10 in the log-forging class), so C21 expects `Passed: 22` per suite
(R2-7). The registration theory's name holds `ConsoleLogSink`, so C11's `grep -v` leaves it
out and the base name hashes still apply.

### 10.3 Stopped at C16: L0 not clear (reported, not worked around)

Commit 6 is `5c8f471` (`log-forging-f4: Write the console log through ConsoleLogSink`).
C1 at its content: `dotnet build DigitalHub.slnx -c Release --no-incremental`, exit 0,
`13 Warning(s)`, `0 Error(s)`, none outside `DigitalHub.ContentImport`. C17
(`git diff HEAD~1 -- 'api/src/*/Program.cs'`): only the `.WriteTo.Console(outputTemplate: LogFormat.ConsoleTemplate));`
line changes, to `.WriteTo.Sink(ConsoleLogSink.ForConsole(Console.OpenStandardOutput(), Console.OutputEncoding)));`,
in both files.

**Incident.** Before C16, L0 printed a `testhost.exe` (PID 43520) and `2` other sessions on
`DigitalHubContent_Test`. My script printed the L0 result but did not stop on it, so it went on
and ran the full public suite: exit 0, `Passed: 132, Total: 132`
(`total="132" ... failed="0"`). Before the admin suite, L0 again showed PID 43520 and `3`
sessions. I stopped my admin run, which had started, as soon as I saw the output. PID 43520 is
`D:\work\DigitalHub\dh-platform-claude-adm-04-flake\...\DigitalHub.Api.Tests\bin\Release\net10.0\testhost.exe`,
another agent's admin suite, so it is not mine and I left it running. No process of mine is
left. So my public C16 run shared `DigitalHubContent_Test` with another agent's run, against
L0 and `AGENTS.md` ("Only one agent at a time may reset or write a local database"). Its
result is not evidence, and the other agent's run may have been disturbed by mine.

C16's admin half and C18 onwards are NOT RUN. Work stops here until `DigitalHubContent_Test`
is free (L0 back to 0). Commits 7 to 9 are not made.

**The earlier public run of 132 is not evidence.** It shared `DigitalHubContent_Test` with
another agent's run, as said above.

**L0 fixed to stop, not only print.** L0 is now a script (session scratchpad, `l0.sh`) that
exits 1, so a run chained after it with `&&` does not start, unless all of these are `0`:
`testhost.exe` processes; `vstest.console.exe` processes; `dotnet.exe` processes whose command
line runs `vstest.console.dll` (that is how `dotnet test` runs vstest, which the image-name
check missed); other sessions on `DigitalHubContent_Test` (the read-only
`sys.dm_exec_sessions` query). An empty answer counts as not clear. It runs immediately before
each suite, as `bash l0.sh && dotnet test ...`.

**C16 re-run, at `5c8f471`, after the coordinator reported the database free (13:05):**

- Public: `L0 13:07:17: testhost=0 vstest=0 vstest-dll=0 sessions=0`, then exit 0,
  `Passed!  - Failed:     0, Passed:   132, Skipped:     0, Total:   132`;
  `total="132" executed="132" passed="132" failed="0"`. As expected (10.2).
- Admin: `L0 13:07:38: testhost=0 vstest=0 vstest-dll=0 sessions=0`, then exit 1,
  `Failed!  - Failed:     1, Passed:   610, Skipped:     0, Total:   611, Duration: 3 m 13 s`.
  The failure, reported before anything else:

  ```
  Failed DigitalHub.Api.Tests.UserRoleConcurrencyTests.Two_admins_demoting_each_other_at_once_leave_one_admin [14 s]
  A role change failed on the server: 200 {..."role":"editor"...} | 503 {..."title":"Another change to the users is in progress. Try again.","status":503,"code":"users_busy"}
  11:07:49.246 users lock requested (sp_getapplock)
  11:07:49.470 users lock requested (sp_getapplock)
  11:07:54.497 answered: B demotes A: 503
  11:07:55.636 answered: A demotes B: 200
  ```

  This test, its users lock and this change share no code: this change touches only logging.
  The test is the one the `dh-platform-claude-adm-04-flake` worktree is named for.
- I went to re-run that test alone. L0 stopped it:
  `L0 13:11:10: testhost=0 vstest=0 vstest-dll=1 sessions=0`, `L0 NOT CLEAR: stopping`. The
  process was `dotnet test tests/DigitalHub.Api.Tests/DigitalHub.Api.Tests.csproj -c Release --no-build --filter FullyQualifiedName~UserRoleConcurrencyTests --logger console;verbosity=detailed`,
  created 13:11:08. It was not mine (I never used that logger), and it ended before I could
  see its worktree. So another agent is running this admin test against the same database.
  I cannot rule out that it also overlapped my admin run between two L0 checks. `sp_getapplock`
  is database-wide, so a concurrent run can produce exactly this `users_busy` 503.

C16's admin result is therefore not evidence either way. Work stops again here. Commit 7's
test files are written in the working tree (`ConsoleLogSinkTests.cs` in both suites, T7 in both
log-forging files, the registration theory). They are not built, run or committed.

**Third attempt (after the owner's "Paused, go ahead", 22 November 2026, relayed by the
coordinator).** L0 stopped every run before it started:

```
L0 13:13:23: testhost=1 vstest=0 vstest-dll=1 sessions=2
L0 NOT CLEAR: stopping
L0 13:13:26: testhost=1 vstest=0 vstest-dll=0 sessions=0
L0 NOT CLEAR: stopping
L0 13:13:29: testhost=0 vstest=0 vstest-dll=1 sessions=0
L0 NOT CLEAR: stopping
```

At 13:13:38 to 13:13:40 a new run started:
`dotnet test tests/DigitalHub.Api.Tests/DigitalHub.Api.Tests.csproj -c Release --no-build --filter FullyQualifiedName~UserRoleConcurrencyTests --logger console;verbosity=detailed`,
with its `testhost.exe` at
`D:\work\DigitalHub\dh-platform-claude-adm-04-flake-test\api\tests\DigitalHub.Api.Tests\bin\Release\net10.0\`.
That is a different worktree from the paused `dh-platform-claude-adm-04-flake`, and it repeats
the same test every few minutes. None of my tests ran in this attempt. I stopped nothing that
is not mine.

### 10.4 Resumed: C16 at `5c8f471`, with L0 clear throughout

After the owner's "Try again" (22 November 2026, relayed by the coordinator), each suite runs
through a wrapper (`run-suite.sh`, session scratchpad). It waits until `l0.sh` is clear on 3
checks in a row, 60 s apart, for up to 30 minutes. It then runs `l0.sh` once more, chained
with `&&`, runs the suite, and runs `l0.sh` again afterwards. Every check below printed
`testhost=0 vstest=0 vstest-dll=0 sessions=0`.

- **C16 public**, L0 at 13:24:36, 13:25:38 and 13:26:39, then 13:26:40; after, 13:26:50.
  Exit 0, `Passed!  - Failed:     0, Passed:   132, Skipped:     0, Total:   132`;
  `<Counters total="132" executed="132" passed="132" failed="0"`. As expected (10.2).
- **C16 admin**, L0 at 13:26:51, 13:27:52 and 13:28:55, then immediately before the run;
  after, 13:31:12. Exit 0,
  `Passed!  - Failed:     0, Passed:   611, Skipped:     0, Total:   611, Duration: 2 m 13 s`;
  `<Counters total="611" executed="611" passed="611" failed="0"`. As expected.
  `UserRoleConcurrencyTests` passed in this run.

**C17**: quoted in 10.3.

**C18**, at `5c8f471`. Before it, nothing listened on 4291 or 4292, and
`DigitalHubContent_Studio` had `0` other sessions. The public API was started from the
Release build with the absolute content root, as the tester did:
`"--contentRoot=D:\work\DigitalHub\dh-platform-claude-log-forging\api\src\DigitalHub.PublicApi"`.

```
$ curl --path-as-is -s -o /dev/null -w "%{http_code}\n" "http://127.0.0.1:4291/api/v1/x%0d%0aFAKE-LINE"
404   (curl exit 0)
4:[... INF]  Content root path: D:\work\DigitalHub\dh-platform-claude-log-forging\api\src\DigitalHub.PublicApi
5:[2026-11-22T13:31:43.6036995+02:00 INF] c4063f49c5804c86b183d26b8ec7e1be HTTP GET /api/v1/x\r\nFAKE-LINE responded 404 in 26.3715 ms
$ grep -c "^FAKE-LINE" c18-console.txt
0
```

It is the same text as the tester's C14a line (`HTTP GET /api/v1/x\r\nFAKE-LINE responded 404
in ...`), apart from the time, the id and the elapsed time. So the refactor writes the same
line. I stopped the process (PID 24288, `dotnet.exe`, mine).

### 10.5 Commit 7 (`ebcd5da`), red: C19 and C20

The build (C1, `--no-incremental`) exited 0, with `13 Warning(s)` and `0 Error(s)`, none
outside `DigitalHub.ContentImport`. The tests were committed before the run. Both runs used
`--logger "console;verbosity=detailed"` added to C19's and C20's commands, so the passing
rows' output (the size of S) is shown too.

**C19** (public), L0 clear at 13:32:28, 13:33:29, 13:34:31 and 13:34:33; after, 13:34:41.
Exit 1, `Total tests: 22`, `Passed: 15`, `Failed: 7`. First assertion line of each failure:

```
Console_bytes_hold_no_control_byte_on_any_code_page(codePage: 437)   code page 437, S has 35 characters: control byte 0x0F at offset 59 of 129
Console_bytes_hold_no_control_byte_on_any_code_page(codePage: 850)   code page 850, S has 32 characters: control byte 0x07 at offset 59 of 126
Console_bytes_hold_no_control_byte_on_any_code_page(codePage: 864)   code page 864, S has 32 characters: control byte 0x15 at offset 59 of 126
Arabic_in_the_path_is_written_as_readable_UTF8                       The Arabic path is not in the UTF-8 text: ...2F61722F3F3F3F3F3F20726573706F6E646564...   (/ar/?????)
Exception_text_keeps_its_line_breaks_and_escapes_other_controls      Raw control byte 0x1B at offset 84
A_lone_carriage_return_in_exception_text_is_escaped                  A CR not followed by LF at offset 84 of 295
A_scope_key_from_the_request_is_escaped                              Raw unsafe characters in property names: k<U+000D><U+000A>FAKE-39219b3a
```

The 15 that pass are:
- T6.1 rows 720, 1252, 1256 and 65001, where S is empty;
- T6.4 and T6.5;
- the 9 round 1 log-forging tests.

That is the split 5.7 predicts. Row 437 fails, and its precondition held: S holds U+25D9,
U+266A and U+2190 on this machine. So the managed encoder reproduces F1 (R18 did not arise).

**C20** (admin), L0 clear at 13:34:43, 13:35:44, 13:36:46 and 13:36:47; after, 13:36:57.
Exit 1, `Total tests: 22`, `Passed: 15`, `Failed: 7`. The same seven fail with the same first
lines: 437 at 0x0F/59, 850 at 0x07/59, 864 at 0x15/59, Arabic `/ar/?????`, `Raw control byte
0x1B at offset 84`, `A CR not followed by LF at offset 84 of 283`, and
`Raw unsafe characters in property names: k<U+000D><U+000A>FAKE-e277d3c5`.

**R2-6 D, the size of S per code page** (the same in both suites):

| Code page | 437 | 720 | 850 | 864 | 1252 | 1256 | 65001 |
|---|---|---|---|---|---|---|---|
| S | 35 | 0 | 32 | 32 | 0 | 0 | 0 |

These match the reviewer's numbers. Code page 720 has an empty S, as expected, and passes at
commit 7 as a guard. No row differs.

**R2-4, the registration guard.** At commit 7, the parity filter (C2's command) exited 0 with
`Passed: 12, Total: 12`: 9 `MustNotDrift` rows, T-D2 and the 2 registration rows. To show the
guard can fail, I changed the public `Program.cs` console line back to
`.WriteTo.Console(outputTemplate: LogFormat.ConsoleTemplate));`, built the public test
project (exit 0, `0 Error(s)`) and ran the filter. It exited 1 with
`Failed: 1, Passed: 11, Total: 12`:

```
Failed DigitalHub.PublicApi.Tests.InfrastructureParityTests.Program_registers_LogValueEscaper_and_ConsoleLogSink(api: "public")
  DigitalHub.PublicApi/Program.cs does not write through ConsoleLogSink.ForConsole(
```

I restored the file with `git checkout -- api/src/DigitalHub.PublicApi/Program.cs`. Then
`git status --short` showed only this record (` M docs/changes/log-forging-f4/implementation.md`),
exit 0. The edit was never committed.

### 10.6 Commit 8 (`b67f0c7`) and the T7 test correction (`df1e0cc`)

**What commit 8 changes** (both copies the same, apart from the namespace line):
- `ConsoleLogSink.ForConsole` now returns a sink with `new UTF8Encoding(false)` and ignores
  the console's encoding. `Emit` passes the rendered line through
  `LogValueEscaper.EscapeKeepingLineBreaks` before encoding it.
- `LogValueEscaper` gets `EscapeKeepingLineBreaks`. It keeps a CR only when an LF follows,
  keeps every LF, and escapes everything else in the unsafe set (R2-3).
- `Enrich` escapes property names: a changed name is removed (`RemovePropertyIfPresent`) and
  added again under the escaped name. `EscapeStructure` escapes the names inside a
  `StructureValue`.
- `LogValueEscaperTests.cs` gains the T4 theory `Escape_keeping_line_breaks_escapes_all_but_CR_and_LF`,
  with 5 rows: `crlf` unchanged, `escape`, `line-separator`, `lone-cr` giving `\r`, and
  `lone-lf` unchanged. It also gains the fact `Enrich_escapes_property_names`.

Before the commit, the build exited 0 with `13 Warning(s)` and `0 Error(s)`. The database-free
tests (`ConsoleLogSinkTests`, `LogValueEscaperTests`, `InfrastructureParityTests`, L0 clear at
13:37:58) passed: `Passed: 48, Total: 48`.

**R2-5, stdout and the encoder** (line numbers are the same in both copies of
`ConsoleLogSink.cs`):
- Line 41: `public static ConsoleLogSink ForConsole(Stream stream, Encoding consoleEncoding) => new(stream, new UTF8Encoding(false));`.
  That encoding has no byte-order mark, and it writes U+FFFD for a lone surrogate instead of
  throwing. Neither `Encoding.UTF8` nor `new UTF8Encoding(false, true)` is used in product code.
- Lines 20 and 21 of the summary: "The stream belongs to the caller: the sink never closes or
  disposes it, so the process's stdout is never closed."
- The class does not implement `IDisposable`: `grep -n IDisposable` on both copies exits 1.

**C21, first run: a failure, reported before the fix.** L0 was clear before and after each
run (13:40:25 to 13:40:30, and 13:42:35 to 13:42:44). Both suites exited 1, with
`Failed: 1, Passed: 21, Total: 22`:

```
Failed ...PublicLogForgingTests.A_scope_key_from_the_request_is_escaped
  No property named k<CR LF>FAKE-3cafb4f9 holding "v"; names: Marker, SourceContext, k\r\nFAKE-3cafb4f9
Failed ...LogForgingTests.A_scope_key_from_the_request_is_escaped
  No property named k<CR LF>FAKE-65b1fcf2 holding "v"; names: Marker, SourceContext, k\r\nFAKE-65b1fcf2
```

The fix worked: the event's names show the escape text `k\r\nFAKE-...`, and the test's first
assertion (no unsafe character in any name) passed. The defect was in my test. T7's expected
name was written with a raw CR LF, `"k\r\nFAKE-"` in C#, where plan 5.7 asks for the escape
text, `"k\\r\\nFAKE-"`. The cause: I wrote T7 through a shell heredoc, and the doubled
backslashes came out single. The Write-tool files (T4, T6) kept their doubled backslashes; I
checked them with `grep`. The first full run (C22) failed the same row in both suites.

**The correction.** Commit `df1e0cc` (`log-forging-f4: Expect the escape text in the scope-key test`)
changes only that one line in both log-forging files:

```
-        var escapedName = "k\r\nFAKE-" + marker;
+        var escapedName = "k\\r\\nFAKE-" + marker;
```

It does not loosen the test. It now checks exactly what 5.7 specifies, and the red result at
commit 7 is unaffected, because commit 7 failed on the first assertion (raw characters in the
names). Product code is unchanged by it.

**A refused command, quoted.** The first re-run command after the correction began with an
`rm -f` of four old scratch output files. The safety check refused the whole command:

> Permission for this command was denied by a built-in Claude Code safety check, not by the
> user. ... What was flagged: Dangerous rm operation detected in `rm -f $S/$n.txt`. The target
> '$S/$n.txt' is a shell variable expansion: when $S or $n is unset or empty it becomes `/`,
> `/*` or a top-level path.

Nothing in it ran. The removal was not needed: the re-runs write new file names. So I re-ran
the same test commands without any removal, and removed nothing. The old scratch files are
still in the session scratchpad.

**C21, after the correction.**
- Public: L0 clear at 13:50:21, 13:51:22, 13:52:24 and 13:52:25; after, 13:52:30. Exit 0,
  `Passed!  - Failed:     0, Passed:    22, Skipped:     0, Total:    22`.
- Admin: L0 clear at 13:52:31, 13:53:32, 13:54:34 and 13:54:35; after, 13:54:41. Exit 0,
  `Passed!  - Failed:     0, Passed:    22, Skipped:     0, Total:    22`.

That is 12 T6 and 10 log-forging per suite, as R2-7 says.

**C22, after the correction.** The trx files are named `public-api-tests-b.trx` and
`api-tests-b.trx`, because the first run's files were not removed.

- Public: L0 clear at 13:54:43, 13:55:44, 13:56:45 and 13:56:46; after, 13:56:57.
  Exit 0, `Passed!  - Failed:     0, Passed:   153, Skipped:     0, Total:   153`.
- Admin: L0 clear at 13:56:58, 13:57:59, 13:59:01 and 13:59:02; after, 14:01:18. Exit 0,
  `Passed!  - Failed:     0, Passed:   624, Skipped:     0, Total:   624, Duration: 2 m 10 s`.
- `<Counters total="153" executed="153" passed="153" failed="0"` and
  `<Counters total="624" executed="624" passed="624" failed="0"`, the totals stated in 10.2.

**C11 / C22 name check**, the plan's pipeline with `-e 'ConsoleLogSink'` added, on the two
`-b.trx` files:

```
api-tests-b.trx         602 lines  6853f89bd88542c84cc98b2828be5d4de04b919707411eeab9197d80d2505236
public-api-tests-b.trx  102 lines  6eb8f6741f4ca12d88fbe0dbc84408b27b0d05da92357e2ccb5bb37c81738740
```

Both equal the new base's CI run `45009404663` (10.1), so every base test still runs under its
old name.

**`UserRoleConcurrencyTests`, a flaky base test (reported, not fixed).** In the first C22 run at
`b67f0c7`, before the T7 correction, the admin suite exited 1 with
`Failed: 2, Passed: 622, Total: 624`. One failure was T7 (above). The other was
`UserRoleConcurrencyTests.Two_admins_demoting_each_other_at_once_leave_one_admin`:

```
A role change failed on the server: 503 {..."title":"Another change to the users is in progress. Try again.","status":503,"code":"users_busy"} | 200 {...}
11:47:12.217 users lock requested (sp_getapplock)
11:47:12.347 users lock requested (sp_getapplock)
11:47:17.363 answered: A demotes B: 503
11:47:19.129 answered: B demotes A: 200
```

L0 was clear on every check before that run (13:44:48 to 13:46:04 and immediately before) and
after it (13:49:02). So this time no other agent was on the database. The test failed on its
own, the same way as in 10.3, and it passed in C16 (13:28) and in the C22 re-run (13:59). It
tests the users lock, which this change does not touch: this change touches only logging and
the console sink. It is the test that the `dh-platform-claude-adm-04-flake` work is about.
Under the coordinator's instruction and gate 1's scope rules (R2-7, condition 7), it is
recorded here as a flaky base test outside this change's scope, not fixed. Every other test
was green.

**C23**, at `b67f0c7`. The C23 and C24 binaries were built at `b67f0c7`; `df1e0cc` changes
only tests, so the product binaries are the same.
- **Setup.** I checked first that nothing listened on 4291, 4292 or 4299. Each API was started
  from a `.cmd` launcher that runs `chcp 437 >nul` and then the Release `dotnet ...dll`, with
  the console sent to a scratch file.
  - Public: as C18, on 4291.
  - Admin: on 4292, `--environment Production`,
    `ConnectionStrings:Content=Server=tcp:127.0.0.1,4299;...;Connect Timeout=2`, where nothing
    listens. Throwaway `Auth__*` values were generated in the shell and passed as environment
    variables. They were never printed or written to a file.
- **Requests.**
  - `/api/v1/x%e2%97%99FORGED-LF-25D9`, `/api/v1/x%e2%99%aa%e2%97%99FORGED-CRLF` and
    `/api/v1/x%e2%86%90[2J%e2%86%90[HFORGED-ESC-2190`: public `404` each, admin `401` each.
  - `/ar/%d9%85%d8%b1%d8%ad%d8%a8%d8%a7`: public `404`, admin `401`.
- **Console files, `cat -A`.** U+25D9, U+266A and U+2190 are written as their UTF-8 bytes
  (`M-bM-^WM-^Y` is e2 97 99), not as LF, CR or ESC:

  ```
  HTTP GET /api/v1/xM-bM-^WM-^YFORGED-LF-25D9 responded 404 in 20.9985 ms
  HTTP GET /api/v1/xM-bM-^YM-*M-bM-^WM-^YFORGED-CRLF responded 404 in 0.2713 ms
  HTTP GET /api/v1/xM-bM-^FM-^P[2JM-bM-^FM-^P[HFORGED-ESC-2190 responded 404 in 0.1490 ms
  HTTP GET /ar/M-YM-^EM-XM-1M-XM--M-XM-(M-XM-' responded 404 in 0.1161 ms
  ```

  The admin file gives the same four lines, with `responded 401`.
- **Counts, for each file.** `grep -ac '^FORGED'` = `0`. `grep -ac $'\x1b'` = `0`. Lines that
  do not start with `[` = `0`. The Arabic path's bytes (`od -An -tx1`):
  `2f 61 72 2f d9 85 d8 b1 d8 ad d8 a8 d8 a7`, which is UTF-8, readable. Lines end with
  `0d 0a`.
- **Stopping.** I stopped both processes (PIDs 23600 and 6332, `dotnet.exe`, mine).

**C24**: the public API, restarted the same way with
`--Serilog:MinimumLevel:Override:Microsoft.AspNetCore.Server.Kestrel=Debug`. A raw request
was sent through bash `/dev/tcp`:
`printf 'GET /api/v1/x HTTP/1.1\r\nHost: a\x1bbMKhostesc\r\nConnection: close\r\n\r\n'`.

```
HTTP/1.1 400 Bad Request
7:[... DBG]  Connection id "0HNQ8HL79NCIL" bad request data: "Invalid Host header: 'a\u001BbMKhostesc'"
8:Microsoft.AspNetCore.Server.Kestrel.Core.BadHttpRequestException: Invalid Host header: 'a\u001BbMKhostesc'
9-   at Microsoft.AspNetCore.Server.Kestrel.Core.Internal.Http.Http1Connection.EnsureHostHeaderExists()
10-   at Microsoft.AspNetCore.Server.Kestrel.Core.Internal.Http.Http1Connection.TryParseRequest(...)
$ grep -ac $'\x1b' c24-public.txt
0
```

The `{Exception}` slot now shows `\u001B` instead of the raw ESC that the tester saw (F2). The
stack-trace lines stay separate lines. I stopped the process (PID 38148, mine).
`DigitalHubContent_Studio` sessions: `0` before C18 and `0` after C24, so no probe opened a
database connection.

**C13**, `git diff --stat 3b31f96...HEAD` at `df1e0cc` (merge base `3b31f96`): 19 files.
- `api/src/`: `ConsoleLogSink.cs`, `LogFormat.cs`, `LogValueEscaper.cs` and `Program.cs`,
  each in both APIs.
- `api/tests/`:
  - `ConsoleLogSinkTests.cs` in both suites;
  - `LogForgingTests.cs` and `PublicLogForgingTests.cs`;
  - `InfrastructureParityTests.cs` and `LogValueEscaperTests.cs`.
- The five records.

A `grep -v` for anything outside those API, test and record folders prints nothing, exit 1.
Nothing in `website/`, `studio/`, `.github/`, `packages/`, migrations or lockfiles changed, and
there is no `ci.yml` change and no ISO-5 file. In the public `Program.cs`, only the console
line (27), the enricher line (25) and the request-template line (138) changed; the `KnownProxies`
block is untouched.

### 10.7 Condition 2 (R2-2) on every round 4 commit

The classes are:
- bidi and separators, `LC_ALL=C.UTF-8 grep -cP '[\x{061C}\x{200E}\x{200F}\x{2028}\x{2029}\x{202A}-\x{202E}\x{2066}-\x{2069}]'`;
- C0 and DEL, `LC_ALL=C grep -caP '[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]'`;
- C1, `LC_ALL=C.UTF-8 grep -cP '[\x{0080}-\x{009F}]'`;
- the code-page symbols' UTF-8, `LC_ALL=C grep -caP '\xe2\x97\x99|\xe2\x99\xaa|\xe2\x86\x90'`.

Each entry below is count/exit:

| Scope | bidi | C0/DEL | C1 | symbols |
|---|---|---|---|---|
| `git show 510ea25` (records) | 0/1 | 0/1 | 0/1 | 0/1 |
| `git show 5c8f471` (commit 6) | 0/1 | 0/1 | 0/1 | 0/1 |
| `git show ebcd5da` (commit 7) | 0/1 | 0/1 | 0/1 | 0/1 |
| `git show b67f0c7` (commit 8) | 0/1 | 0/1 | 0/1 | 0/1 |
| `git diff 3b31f96...HEAD` at `b67f0c7` | 0/1 | 0/1 | 0/1 | 0/1 |
| the 19 files of that diff (`grep -l`) | none/1 | none/1 | none/1 | none/1 |

The positive controls are `printf 'a\xe2\x80\xaeb\n'`, `'a\x1bb\n'`, `'a\xc2\x85b\n'` and
`'a\xe2\x97\x99b\n'` through the same four searches: `1`, exit 0, each.

For `df1e0cc` and the final head after commit 9, the same checks are quoted in the developer's
reply, because this file cannot hold its own commit's result. Every new source and test file
was also scanned before its commit: 0 for each class, and no non-ASCII byte at all (`grep -caP '[\x80-\xFF]'` = 0). The Arabic in
T6.2 is built from `(char)0x0645` and the other code points, and the code-page symbols from
`(char)0x25D9` and the others.

### 10.8 Notes the conditions ask for (R2-6)

- **D.** The S sizes are quoted in 10.5: 437 has 35; 720 has 0; 850 has 32; 864 has 32; 1252,
  1256 and 65001 have 0. They are the reviewer's figures. Row 720 passed at commit 7 as a
  guard, like 1252, 1256 and 65001.
- **E, first correction.** Plan 4.4 says "the `{Exception}` slot ... is not escaped". 3.5.5
  and R4 supersede that. From commit 8, every unsafe character in the rendered line is
  escaped, the `{Exception}` slot included, except a CR LF or LF line break (C24, T6.3, and the
  lone-CR test). The residual R4 is now only a CR LF or LF inside an exception message.
- **E, second correction.** Plan section 6, "Dependencies", leaves out
  `CodePagesEncodingProvider`. It is in-box (`System.Text.Encoding.CodePages.dll` in
  `Microsoft.NETCore.App` 10.0.12), only the T6 tests use it, and it is used through
  `CodePagesEncodingProvider.Instance.GetEncoding(cp)` without being registered. No package
  reference changed.
- **The test-report findings, answered.**
  - F1: commit 8, with T6 red at commit 7 (C19, C20) and green after (C21), and C23 on a code
    page 437 console.
  - F2: the line-break-preserving pass, with T6.3, the lone-CR test and C24.
  - F3: property names are escaped (T7, T4 `Enrich_escapes_property_names`). CA2254 is handed
    to rollout step 4b as R17, per plan 3.5.6.

### 10.9 Coverage table, round 4 rows

| Item | Source | Status | Evidence |
|---|---|---|---|
| Kept symbols never become control bytes in the console log, on any code page, in both APIs | test-report F1 | Done | T6.1 red at `ebcd5da` for 437, 850 and 864 (C19, C20), and green at `b67f0c7` (C21); C23 on a code page 437 console: `^FORGED` 0, ESC 0 |
| Arabic in the console log is readable UTF-8 | plan 3.5.2 | Done | T6.2 red, then green; C23 bytes `d9 85 d8 b1 ...` |
| Exception text: raw controls are escaped, and line breaks are kept | test-report F2; R2-3 | Done | T6.3 and the lone-CR test, red then green; C24 shows `\u001B` and separate stack-trace lines |
| A scope key from the request is escaped | test-report F3 | Done | T7 red at `ebcd5da`, green after `df1e0cc`; T4 `Enrich_escapes_property_names` |
| The sink writes no BOM and does not interleave events | plan 5.7; R19 | Done | T6.4 and T6.5, green at commits 7 and 8 |
| The registration is held by a test that can fail | R2-4 | Done | 10.5: the guard passes, then fails on a temporary revert, which was then restored |
| The refactor (commit 6) writes the same line | plan C16 to C18 | Done | C16 132 and 611 green (10.4); C18's line equals the tester's |
| Every base test still runs under its old name, on the new base | R2-9 | Done | C11 hashes equal CI run `45009404663` (602 and 102 names) |
| CI on the pull-request head | B-3 | NOT RUN | Nothing is pushed (R2-13). The `api` job ("Build (Release)", "Integration tests (Release)" `total="624"`, "Public API integration tests (Release)" `total="153"`), Security and Workflow lint cover it, including T6 on the Linux runner (R18) |

### 10.10 For the tester

- The merge base is now `3b31f96`. Every commit was rebased (10.1 maps the old SHAs to the new).
- `df1e0cc` corrects T7's expected name. It is a test-only commit after the fix commit, so
  please check that it only makes the test check the escape text 5.7 specifies.
- `UserRoleConcurrencyTests` failed once with L0 clear (10.6). It is a flaky base test outside
  this change, so I have not fixed it.
- L0 is now a script that stops the run (10.3 and 10.4). The interactive console has no
  colour now, which is R15, accepted at gate 1.
- Not run: Vitest, Playwright and the end-to-end suite. Nothing under `website/` or `studio/`
  changed. CI's `website`, `website-browser` and `studio` jobs cover them.

Status: READY FOR TEST
