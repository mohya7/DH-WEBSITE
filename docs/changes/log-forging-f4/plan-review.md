# log-forging-f4: plan review

## Round 1

Reviewed `docs/changes/log-forging-f4/plan.md` (round 1) on `change/log-forging-f4`, base
`266b1240023f536958cdfeca6c3e4e51aa37b022`. No earlier review rounds exist. I read the
standards set, ISO-2 `test-report.md` F4 and O-2, `delivery-approval.md` "F4 weighed", ISO-2
`plan.md` group table (lines 682-686), and checked the plan against the code and the base CI
run with read-only commands.

### Findings, most severe first

**1. Major. 5.1 T1: the way T1 picks its request-log event cannot pass as written.**
- What is wrong, part (a). The event is "the one whose `MessageTemplate.Text ==
  LogFormat.RequestTemplate` and whose `RequestPath` contains the row's marker". Assertion 2
  says "Exactly one request-log event carries the marker". But the control request for the
  path rows is `/api/v1/xFAKE-LINE-<guid8>`, which carries the same marker
  `FAKE-LINE-<guid8>`. So two request-log events match. Assertion 2 fails at commit 3 and at
  commit 4, and the wait can return the control's event instead of the probe's. That
  contradicts "Assertions 1 and 2 pass at commit 3" and C6/C7 `Passed: 8`.
- Part (b). In the `method` row the path is a plain `/api/v1/x` and the marker is in
  `RequestMethod`. No event has the marker in `RequestPath`, so the wait times out at commit 4
  too. That row can never go green.
- Evidence: plan 5.1, the paragraph on waiting, the control text in assertion 1, and the
  `method` row in the T1 table.
- What would satisfy me: the probe and its control get different markers, or each request is
  identified some other way, for example a unique, acceptable `X-Correlation-ID` per request
  selected by `CorrelationId`. The selection predicate must work for the `method` row too,
  for example "`RequestPath` or `RequestMethod` contains the marker". Restate the commit-3
  and commit-4 outcomes of assertions 1 and 2 to match.

**2. Major. 5.1 T2: the guard can pass without testing anything, and nothing shows it can fail.**
- What is wrong. For `query`, `user-agent` and `referer`, T2 asserts only an absence: "no
  string in any captured event contains the marker". All four rows send the same path,
  `/api/v1/x`, so no row has its own request-log event to wait for. Two problems follow.
  If the sink saw nothing, or the assertion ran before the late request-log line (R8, the
  `aborted-request-log-race` lesson), T2 would pass anyway. R8's claim that "every T1 to T3
  assertion waits for its event first" is not true for three of T2's four rows. T2 is also
  green at both commits, and no one-off is planned to show it can go red (C12 does this only
  for the parity row).
- Evidence: plan 5.1 T2, R8, C12.
- What would satisfy me: each T2 row identifies its own request (a unique path segment or a
  correlation id) and waits for that request-log event. Only then does it assert the marker
  is absent. Add a one-off, not committed and recorded like C12, that shows T2 failing.
  For example, set `IncludeQueryInRequestPath = true` locally for the `query` row, or set
  `Serilog:MinimumLevel:Override:Microsoft.AspNetCore` to `Information` through `UseSetting`
  so that hosting's "Request starting" event logs the query (see finding 3).

**3. Minor. 2.2: the list of logged attacker values leaves out ASP.NET Core's own loggers.**
- What is wrong. The table lists only project log calls and the request logger. ASP.NET
  Core's `Microsoft.AspNetCore.Hosting.Diagnostics` "Request starting" event carries the raw
  `Path`, `QueryString` and `Host`. Kestrel's `BadRequests` category logs at Debug, and the
  admin's static files middleware logs paths. Today these are silenced only by
  `"Microsoft.AspNetCore": "Warning"` in both `appsettings.json` files (lines 3-8 and 46-53).
  The Testing environment has no override, so the tests run under the same filter. A
  deploy-time level change would bring them back. The design covers them, because
  `UseSerilog` replaces the logger factory and every MEL event goes through the enricher. But
  the plan does not say so. T2's "query is not logged" result depends on that override,
  which the plan does not mention either. Separately, the hosting scope's `RequestPath` is
  built from `PathString.ToString()`, which percent-encodes, so it is attacker-influenced but
  not raw. The table's "`RequestPath` yes" overstates it. T3 uses a forged scope, not the
  hosting scope, so the point is not tested anyway.
- What would satisfy me: add rows for the framework categories, with their level and the
  override that hides them. Say that they reach the escaper through the Serilog factory. Say
  that T2's `query` row also pins the override. Optionally, a T1 variant run with the
  `Microsoft.AspNetCore` override at `Information` would show the "Request starting" event
  escaped too.

**4. Minor. 4.4 and R4: "Today no code logs an exception object" is not accurate.**
- What is wrong. `ExceptionShieldMiddleware` (both copies, the `throw;` at about line 76)
  rethrows when the response has started. The exception then passes through Serilog's
  `RequestLoggingMiddleware`, which logs the event with the exception attached. The shield's
  own summary says it exists so that "Serilog's request logger" does not "record the
  exception message". Kestrel then logs "An unhandled exception was thrown by the
  application" with the exception, at Error, which passes the `Warning` override.
  Leaving the `{Exception}` slot unescaped is a reasonable choice. The facts behind it need
  correcting.
- What would satisfy me: R4 names these two paths. It says why their messages are not
  attacker-controlled today, or records them as the residual. The mitigation should rest on
  that reasoning, not on "no code logs an exception object".

**5. Minor. 5.1 T1 assertion 5: it may not compile at the red commit.**
- What is wrong. "Finds no string with a character that `Escape` would change". At commit 3,
  `LogValueEscaper` does not exist. A test that calls `LogValueEscaper.Escape` would break
  the red commit's build. The plan itself gives this as the reason T4 waits for commit 4.
- What would satisfy me: state that the test uses its own predicate (`char.IsControl`, or
  U+2028, or U+2029), defined in the test file.

**6. Minor. 3.1: "every property of every event" claims more than the rules do.**
- What is wrong. "A non-string scalar is left alone." Serilog keeps some types as scalars
  rather than turning them into strings, among them `char` and `Uri`. Sinks render them with
  `ToString()`. So a logged `char` `'\n'` would still split a line. The claim "any value a
  later change logs, with no list to keep current" is therefore too broad. A second effect
  is not stated: the enricher rewrites values for structured sinks as well, so a JSON sink
  added in configuration would show `\\r\\n` where it used to show an escaped CR LF. That is
  an acceptable trade-off, but it should be recorded as one.
- What would satisfy me: either escape `char` (and say how `Uri` behaves) and add a T4 row,
  or narrow the claim to string values and record the rest as a residual. Record the
  structured-sink effect in 3.1 or in the risks.

**7. Minor. 3.1: bidirectional formatting characters are not escaped.**
- What is wrong. U+202A to U+202E and U+2066 to U+2069 are format characters (category Cf),
  not controls, so `char.IsControl` is false for them. They cannot split a line. They can,
  however, reorder how a line displays in a viewer, which is the same family of log spoofing.
- What would satisfy me: escape them too, or name them as an accepted residual next to R5.

**8. Minor. 2.2 and 4.4: the O-2 citation does not support two of the claims made with it.**
- What is wrong. ISO-2 `test-report.md` O-2 (lines 222-225) covers `%00`, absolute-form
  targets and an empty `Host`. It says nothing about non-token methods. It also says nothing
  about Kestrel logging "below `Warning`".
- What would satisfy me: cite a source that does support them, or show the evidence directly.
  Kestrel's method validation plus the `BadRequests` category level would do.

**9. Minor. 5.4 C11: the command is not given exactly.**
- What is wrong. "Sorted `testName` lists ... hashed with `sha256sum`" leaves the extraction
  step open. I reproduced both base hashes with
  `grep -o '<UnitTestResult [^>]*testName="[^"]*"' | sed 's/.*testName="//;s/"$//' | sort | sha256sum`.
  The admin `.trx` has 596 results but only 580 unique names. So `sort -u`, or extracting
  from `<UnitTest>` elements, gives a different hash (with `sort -u` I got `1252acca…`).
- What would satisfy me: write out the exact pipeline, including the `grep -v` for the new
  names.

**10. Minor. 5.4 C14: database and shell details for the manual probe.**
- What is wrong. The manual probe runs "against `DigitalHubContent_Test`". `CLAUDE.md`
  reserves `DigitalHubContent_Test` for integration tests and gives manual review
  `DigitalHubContent_Studio`. The probe would also open a session that L0's check counts.
  `-o NUL` is a cmd idiom. In Git Bash use `/dev/null`.
- What would satisfy me: name the database the probe uses, in line with `CLAUDE.md`, and
  confirm the user-secret points there without printing it. Use `-o /dev/null`.

### Checked and found sound

- **Fit.** The gate-2 quote matches `delivery-approval.md:117-121` word for word, and F4's
  "Expected" matches `test-report.md:212`. Both APIs are covered, with a red test in each
  suite. The kebab-case records folder follows `docs/changes/README.md:25`. The owner's
  request is quoted with its date.
- **Defect reproduced in code.** Both `Program.cs` files have `{Message:lj}` and the request
  template (public 26 and 137, admin 37 and 267). `SensitiveDestructuringPolicy` is the only
  Serilog hook. `RateLimitLog` logs `Request.Method` and `Request.Path.Value` raw.
  `CorrelationIdMiddleware.IsAcceptable` accepts only ASCII letters, digits and `-` (at most
  64), and otherwise uses `Guid.NewGuid().ToString("N")`, so the 32-hex assertion in T2 is
  right. The project's other log calls have constant text or type names (grep of `api/src`).
- **Layer (caller point 1).** An enricher is the right layer, and alternatives (a) to (h)
  are real. The `Enrich.With<LogValueEscaper>()` line goes after `ReadFrom.Configuration`,
  `ReadFrom.Services` and `FromLogContext`, so it runs after every configured enricher and
  before every sink, including the services sinks the tests use. Serilog.Extensions.Logging
  adds MEL scope properties in a child logger, before the root enrichers run, and T3 tests
  this rather than assuming it. The cost is one scan per string property, with no
  allocation when nothing changes. That is acceptable, and there is no throughput rule.
  Existing log assertions (`AbortedRequestTests`, `RateLimitLogTests`, `ReactivationLogTests`)
  use clean values, so they are unaffected.
- **Escape rather than strip (caller point 3).** Escaping is allowed by "escape or strip". It
  keeps the evidence for the operator. Keeping the backslash, with R5 as the residual, is a
  defensible choice and is recorded.
- **Red tests (caller point 4), apart from findings 1 and 2.** T1 is red at commit 3 on
  assertions 3 and 4, and the `decoded-path` row does not depend on how the test client
  encodes. R3 is well reasoned: if the server did not decode, the `encoded-path` row would
  fail at commit 4 rather than pass by accident. T3 is red at commit 3. T4 waits for the fix
  for a stated compile reason, and B-6 is met by T1 and T3.
- **Parity (caller point 5).** `InfrastructureParityTests` (T-D1) needs exactly one
  `namespace` line per file, which both new files have. The counts check out: 8 at commit 2
  (7 rows and T-D2), and 21 at C8 (12 for T4, 8 rows and T-D2). C12 runs with `--no-build`,
  which works because T-D1 reads the source files at run time. The `Program.cs`
  registration stays in group C (`ISO-2/plan.md:684`), but each API's own T1 and T3 prove
  its escaper is registered.
- **Counts and baselines.** CI run `45004337026` is `CI`, `push`, `success`, on head
  `266b124`. I downloaded its `api-test-report`: 596 and 102 tests passed, and both name
  hashes reproduce (`6fb675a4…1858`, `6eb8f674…8740`). The targets add up: 124 = 102 + 8 + 12
  + 2, and 604 = 596 + 8. C4 and C5 expect 4 failed and 4 passed. Both collections are
  `DisableParallelization = true` (`ApiFactory.cs:13`, `PublicApiFactory.cs:7`), so the
  static request logger does not leak events across hosts. The test databases are
  `DigitalHubContent_Test`, through the existing factories.
- **Quality gates (P-6).** No gate, baseline, guard or test is weakened. The six T-D1 files
  are unchanged. No workflow or package changes. Release only.
- **Security.** No route, policy, middleware, response, secret, dependency or migration
  changes. `Serilog` 4.3.0 already provides every type the fix uses.
- **Excluding exception text (caller point 6).** The choice is acceptable, subject to the
  correction in finding 4.
- **ISO-5 overlap (caller point 7).** `change/ISO-5` exists at the same base, and no ISO-5
  plan is on disk yet. This plan touches only `api/` and its own records folder: no
  `website/`, no `web.config`, no e2e harness, no `ci.yml`. The new tests run in the
  existing `api` job steps (`ci.yml:142-157`). R9 covers a rebase if ISO-5 touches `api/`
  (for example the `KnownProxies` hand-off).
- **Owner decisions, rollback, scope.** No owner decision is needed: response behaviour is
  unchanged, and the mechanism fits the gate-2 wording. Rollback by revert is real. Moving
  the templates into `LogFormat` is a pure move in its own commit (B-6), and it serves the
  test. Scope stays one topic (B-8).

Round 1 verdict (superseded by Round 2): CHANGES NEEDED.

## Round 2

Reviewed the revised `plan.md` (Round 2, 698 lines). I checked each Round 1 finding against
the new text and the code, and looked for anything new the revision introduced.

### Round 1 findings, rechecked

| # | Round 1 finding | Status | Evidence |
|---|---|---|---|
| 1 | T1 event selection (Major) | **Resolved** | 5.1: each request carries its own fresh `Guid.ToString("N")` correlation id, which `IsAcceptable` keeps (ASCII letters and digits, 32 characters). The event is selected by `CorrelationId` together with `LogFormat.RequestTemplate`. That works because `CorrelationIdMiddleware` runs before `UseSerilogRequestLogging` (public `Program.cs:131-136`, admin `Program.cs:261-266`), so the request-log event is written inside the `LogContext` scope. The probe is marked `FAKE-LINE-<p8>` and the control `CONTROL-<c8>`, and a cross-check confirms neither event carries the other's marker. Assertion 2 reads `RequestPath` or `RequestMethod`, so the `method` row can be reached. The commit-3 outcome is restated correctly: assertions 1 and 2 pass, assertion 3 fails, and xUnit stops at the first failure |
| 2 | T2 could pass without testing (Major) | **Resolved** | Each row uses its own path `/api/v1/t2-<r8>` and waits for its own event before asserting an absence. A timeout fails the test. C15 fails each row a different way. (a): the "Request starting" event carries `QueryString.Value`, so the `query` row fails. (b): an `EnrichDiagnosticContext` user agent fails the `user-agent` row. (c): a permissive `IsAcceptable` fails the `correlation-id` row. Every edit is reverted, and the run ends with `git status` clean. The `referer` row has no failure demonstration of its own. It shares the code path that (b) shows, which I accept |
| 3 | Framework loggers | **Resolved** | 2.2 rows for hosting, Kestrel `BadRequests`, `StaticFiles` and the Error-level exception events. The scope row now says the path is percent-encoded. T5 is added (see new finding A) |
| 4 | Exception facts | **Resolved** | 4.4 and R4 name the `throw;` at line 76, Serilog's request logger and Kestrel's event. The reasoning is stated as reasoning, with a residual |
| 5 | Assertion 5 at the red commit | **Resolved** | Each test file has its own `IsUnsafe(char)` and walker, with no reference to `LogValueEscaper` before commit 4 |
| 6 | Non-string scalars; JSON | **Resolved** | `char` and `Uri` are handled, and T3 and T4 test them. The claim is narrowed, and `AsScalar` is R11. I confirmed `Destructure.` appears only for `SensitiveDestructuringPolicy`. The JSON double-escaping trade-off is recorded (3.1, (i), R13) |
| 7 | Bidirectional characters | **Resolved in design** | 3.1 escapes U+061C, U+200E, U+200F, U+202A to U+202E and U+2066 to U+2069, the Trojan Source set. It keeps ZWJ and ZWNJ, with a reason. Alternative (j) and R12 record the other format characters. I agree: escaping all of category Cf would damage Arabic text, which this site serves. See new finding B for how it is written down |
| 8 | O-2 citation | **Resolved** | O-2 is now cited only for what it covers. The method claim is to be shown by C14b, with a non-token method (ESC inside `GET`), a 400, and Kestrel's `BadRequests` line quoted |
| 9 | Exact hash command | **Resolved** | 2.5 and C11 give the full pipeline. It matches what I ran in Round 1 and reproduces both base hashes. It says never to use `sort -u` |
| 10 | Manual probe database and shell | **Resolved** | C14a names `DigitalHubContent_Studio` with Windows authentication, given on the command line, so no secret is used. The csproj comment confirms there is no `UserSecretsId`. Public `Program.cs` has no `EnsureCreated`, `Migrate` or health check, and `PublicRouteGate` answers 404 before any controller or `DbContext` runs. So "no connection opened" is credible, and the before-and-after session count proves it. The probe uses `-o /dev/null` and port 4291, which is in the Claude Code range |

### New findings, most severe first

**A. Minor. 5.1 T5: if T5 is green at the red commit, the developer may carry on.**
- What is wrong. If T5 is green at commit 3, it proves nothing about the fix: a test that
  passes without the escaper cannot show the escaper works. The plan's line "either way T5
  proves the framework event reaches the sink as one line" is true but beside the point.
  I judge the contingency acceptable only because T3 already proves that MEL events go
  through the escaper, and framework events use the same factory.
- I also expect T5 to be red. `HostingRequestStartingLog` carries `Request.Path.Value`,
  `Method` and `QueryString.Value` as raw values; only the hosting scope uses
  `PathString.ToString()`.
- A cheap way to make it red in every case: T5 also sends T1's `method` probe. "Request
  starting" carries `Request.Method` raw, so T5 would be red at commit 3 whatever the
  framework does with `Path`.
- What would satisfy me: either add the `method` probe to T5, or, if T5 is green at
  commit 3, the implementation record quotes the captured `Path`. In that case it must also
  say that the coverage row "ASP.NET Core's own events ... are escaped" rests on T3, not T5.
  Either is fine.
- A related wording point. T5's factory adds the `Microsoft.AspNetCore.Hosting: Information`
  override. It must be a separate factory (its own test class, or a factory the test builds
  and disposes), never the fixture T1 to T3 share. Otherwise T2's `query` row would fail,
  for the reason C15 (a) gives. "Its factory" implies this; the developer should make it
  explicit.

**B. Minor. 5.1 T3 and 5.2 T4: the expected values contain the raw characters, not the escapes.**
- What is wrong. The revision introduced this. Plan lines 462, 466 and 510 to 513 contain
  the actual characters U+2028, U+2029, U+202E, U+2066, U+2069, U+061C, U+200E and U+200F.
  The intended six-character escape text (backslash, `u`, four hex digits) is missing. I
  confirmed this with `od -c` and a Unicode-class search of `plan.md`.
- Taken literally, the result is wrong in three ways. T3's expected `Value` would hold raw
  U+2028 and U+202E. T4 rows 10 to 13 would expect the input unchanged. Both contradict 3.1.
- The plan file itself now carries a right-to-left override (U+202E). That is the very
  spoofing character this change escapes, and commit 1 would commit it.
- A literal copy fails loudly, not silently. A raw U+2028 inside a C# string literal ends
  the line and does not compile, and an expectation of raw output fails against the
  escaped output. Section 3.1 states the intent without ambiguity. So this is not a Major.
- What would satisfy me, as conditions of approval:
  - Before commit 1, the records commit, the architect replaces those characters with
    their escape text.
  - In the tests, inputs are built with C# escapes or from code points, and expected values
    are the literal escape text, written in C# as a doubled backslash.
  - Neither the commit-1 record nor the commit-4 diff contains a raw character from the
    3.1 set. Check with a Unicode-class search of `git diff 266b124...HEAD`, quoted in
    `implementation.md`.

**C. Minor. 5.1 T3: what "`Letter` renders as `\n`" means is not pinned down.**
- What is wrong. Serilog renders a `char` scalar with single quotes and a string with double
  quotes. After the fix the property is a string, so `RenderMessage()` shows the escape
  inside double quotes.
- What would satisfy me: assert on the property itself. The value is a `ScalarValue` whose
  `Value` is the two-character string backslash and `n`. That is unambiguous.

### Checked and found sound in the revision

- **Counts.** There are 9 log-forging tests per API (T1 3, T2 4, T3 1, T5 1), and T4 has 18
  test cases (14 + 1 + 1 + 1 + 1). Expected results: C4 and C5 at commit 3, 9 run, 5
  failed, 4 passed. C8 passes 27 (18 + 8 + 1). Totals are 131 (102 + 9 + 18 + 2) and 605
  (596 + 9), and 5.5 matches.
- **C15 hygiene.** (b) and (c) each edit one copy only. During (c), `CorrelationIdMiddleware.cs`
  breaks T-D1, as the plan says and expects. Every edit is reverted, with `git status`
  clean at the end. Nothing in a gate or a baseline changes.
- **C14b.** The `Microsoft.AspNetCore.Server.Kestrel=Debug` override covers the `BadRequests`
  category by prefix. Getting no request-log line for a 400 from Kestrel is the right
  expectation. The process is started and stopped by the developer, and only theirs.
- **Bidirectional set.** It is the standard Trojan Source list. Keeping ZWJ and ZWNJ is right
  for Arabic and Persian text and for emoji, and R12 records the rest honestly.
- **Scope, ISO-5, security, owner.** Nothing has changed since Round 1. The files are still
  all under `api/` plus the records, and no `ci.yml`, website, `web.config` or e2e harness
  is touched. There is no route, policy, secret, dependency or migration. No owner
  decision is needed.

No Blocker or Major remains. Findings A to C are Minors. B is a condition to meet at commit 1
and in the tests, not a reason to return the plan.

Round 2 verdict (superseded by Round 3): APPROVED.

## Round 3

I reviewed the revised `plan.md`: 1019 lines, with new sections 3.5, 4.1.1, 4.2 commits 6 to
9, 5.7, 5.7.1, risks R14 to R19, and revision rows 3 and 4. I read it against
`test-report.md` Round 1 (untracked; F1 Major, F2 and F3 Minor) and `implementation.md`
section 9 (options A to D). The branch head is `4d7c652`.

### What I ran for this round

- **The encoder behind T6's precondition.** I wrote a file-based C# check in my scratchpad
  and ran it in Release with `dotnet run -c Release`. It uses
  `CodePagesEncodingProvider.Instance.GetEncoding(cp)` without registering the provider, as
  T6 does, and the same unsafe set as the plan. For each code page it counts S: the BMP
  characters, surrogates excepted, that the plan keeps but that encode to a byte from 0x00 to
  0x1F, or 0x7F. Results:
  - 437: S has 35 characters. U+25D9 gives 0A, U+266A gives 0D and U+2190 gives 1B, so
    **the precondition holds**. S also includes U+2022 (07), U+00A7 (15), U+00B6 (14) and
    U+20DD (09, a tab).
  - 850: 32 characters, among them U+2190 (1B).
  - 864: 32 characters.
  - 720, 1252 and 1256: 0 characters each.

  So the managed encoder reproduces F1 on Windows. The tables are managed data, so I expect
  the same on the Linux CI runner, but I did not run it there.
- **Raw characters in the records.** I searched `plan.md` and `plan-review.md` for
  bidirectional and separator characters (`LC_ALL=C.UTF-8 grep -cP`), for C0 controls and DEL
  other than tab and LF (`LC_ALL=C grep -caP`), for C1 controls, and for CR. Every count was
  `0` in both files. Positive controls (a U+202E and an ESC piped in) each gave `1`. A byte
  census (`[\x80-\xFF]`) of `plan.md` finds non-ASCII on only three lines: line 347, Arabic in
  the example path `/ar/...`; line 694, T4 row 2's accented Latin, CJK and Arabic; and
  line 1010, the ellipsis in a hash. **Nothing raw is left in the plan.**
- **The in-box claim.** `C:/Program Files/dotnet/shared/Microsoft.NETCore.App/10.0.12/` holds
  `System.Text.Encoding.CodePages.dll`, so T6 needs no new package.

### The questions asked

**Does the sink close F1 on every host?** Yes, as far as the process's own bytes go.
- **Linux CI runner.** Stdout is a pipe, which receives raw bytes.
- **Redirected stdout.** A file, a pipe, or the ASP.NET Core Module's stdout file also
  receives raw bytes.
- **Windows interactive console on code page 437.** `OpenStandardOutput` writes bytes with
  `WriteFile`. The console decodes them with code page 437, where bytes 0x80 to 0xFF are all
  graphic characters. The console's VT parser reads decoded characters, so a UTF-8
  continuation byte such as 0x9B shows as a graphic character, not as a C1 control.
- **Every byte UTF-8 can produce.** Non-ASCII becomes 0x80 to 0xF4, and every ASCII and C1
  control is already escaped text. That leaves CR and LF as the only control bytes.
- **What it does not close.** How a viewer later decodes the file: a reader that treats the
  file as 8-bit Latin-1 with C1 controls live. That is R14, a fair residual. How Phase D
  stores and reads the log is R16, a fair hand-off, because the process's output is safe
  whatever the host. The IIS path is reasoned, not measured, and the plan says so.
- **R18.** Its precondition holds on this machine (see above), and C23 checks the real
  console in any case.

**Do T6 and T7 prove the defect, and does T6's precondition hold?** Yes.
- **T6.1.** At commit 7, `ForConsole` passes the code-page encoding through, so rows 437,
  850 and 864 write control bytes and fail. Row 437 must be among the failures.
- **T6.2.** It fails on code page 437's `?`.
- **T6.3.** It fails on the raw 0x1B from exception text, because exceptions are not
  properties, so the enricher never sees them.
- **T7.** It fails on a raw CR LF in a scope key.
- **T6.4 and T6.5.** These are guards, and are labelled as such.
- **Compiling at commit 7.** None of these tests references `EscapeKeepingLineBreaks`,
  which arrives at commit 8, so commit 7 compiles.
- **The precondition.** Stopping the work rather than weakening the test is the right way
  to handle R18, and the precondition holds today. One small error: the plan expects S to be
  empty for 1252, 1256 and 65001, but **720 is empty too** (see finding D).

**Is the whole-line pass safe for stack traces?** Yes. .NET stack frames are spaces plus
`at`, file paths with backslashes (which are kept), and CR LF or LF line breaks. None of
these is escaped. Property values are already ASCII escape text, so nothing is escaped twice.
One gap could be closed cheaply (finding A).

**Is losing colour an owner decision?** No.
- The colours exist only on an interactive developer console. Redirected output, which is
  IIS and CI, never had a theme (`applyThemeToRedirectedOutput` defaults to false).
- No response, header or log text changes, so P-7 does not apply.
- The settled design in `CLAUDE.md` covers the website and the Studio, not console colours.
- The theme's colours were themselves ESC sequences. Removing them is consistent with "no
  ESC byte on the console".
- R15 correctly does not claim the owner's words. Gate 1 may still ask the owner, but
  nothing has to be BLOCKED.

**Do the parity rows cover `ConsoleLogSink`?** The file, yes.
- A ninth `MustNotDrift` row is added. T-D1's normaliser needs exactly one `namespace` line,
  which a copied file has.
- The `LogValueEscaper.cs` edits are covered by its existing row.
- T6 runs in each suite against that API's own copy.
- The registration, no. The `.WriteTo.Sink(ConsoleLogSink.ForConsole(...))` line in each
  `Program.cs` is group C and is checked only by C17's diff. That is finding B.

### Findings, most severe first

**A. Minor. 3.5.2 and R4: the pass keeps a lone CR, which no stack trace needs.**
- What is wrong. `EscapeKeepingLineBreaks` keeps every CR and every LF. .NET writes
  `Environment.NewLine`, so a real break is CR LF on Windows and LF on Linux. A lone CR is
  never a real break. On a terminal it moves to column 1 and lets the rest of the text
  overwrite the timestamp and the correlation id: a visual forgery that R4 leaves open.
- What would satisfy me: escape a CR unless an LF follows it, with one more T4 row
  (`000D` alone gives `\r`; `000D 000A` is unchanged). Or record the lone CR explicitly in R4.

**B. Minor. 4.1.1 and R7: nothing automated holds the sink registration in either `Program.cs`.**
- What is wrong. For the enricher, T1, T3 and T5 run each API's real pipeline, so a missing
  `.Enrich.With` line fails a test. For the sink, T6 tests the class on its own, and no
  integration test sees the console. If one `Program.cs` went back to `.WriteTo.Console(...)`,
  every suite would stay green.
- What would satisfy me: a small text test in each suite, in the style of T-D1. It asserts
  that the API's `Program.cs` contains `ConsoleLogSink.ForConsole(` and no `WriteTo.Console(`.
  Or record the gap as a named residual next to R7.

**C. Minor. 3.5.2: who owns the stdout stream is not stated.**
- What is wrong. The sink keeps `Console.OpenStandardOutput()`. If it implements
  `IDisposable`, Serilog disposes it when each logger shuts down, which happens once per test
  factory in the suites. The plan should say that the sink never closes the process's stdout.
- A related point: the product encoder should be the non-throwing `new UTF8Encoding(false)`,
  so a lone surrogate becomes U+FFFD instead of an exception. Serilog would swallow such an
  exception and lose the line.
- What would satisfy me: one sentence in 3.5.2 on each point.

**D. Minor. 5.7 T6.1 and C19: the expected empty-S rows.**
- What is wrong. "Expected to be 1252, 1256 and 65001" leaves out 720, which I measured as
  empty. The test is driven by its data, so the outcome is correct either way. Only the
  wording of the expectation is wrong.
- What would satisfy me: the developer quotes the measured size of S per row (C19 already
  asks for it) and treats 720 passing at commit 7 as expected.

**E. Minor. 4.4 and 6: two passages are now out of date.**
- What is wrong. 4.4 still says the `{Exception}` slot "is not escaped", but 3.5.5 now
  escapes every unsafe character in it except line breaks. Section 6's "Dependencies"
  paragraph does not mention `CodePagesEncodingProvider`. It is in-box, as I checked, but the
  paragraph should name it.
- What would satisfy me: align 4.4 with 3.5.5 and R4, and add one clause to section 6.

### Checked and found sound in this revision

- **Option B over A, C and D.** The reasons in 3.5.3 are real. A is process-wide and
  changes the operator's console code page. C can never be complete, as my count shows: 437,
  850 and 864 each map a different set of symbols. D makes Arabic unreadable. B is scoped to
  the sink and can be tested on a `MemoryStream`.
- **Commit order.** Commits 1 to 5 and `4d7c652` are not rewritten. Commit 6 is a refactor
  that changes no bytes, and C18 compares the line text with today's. Commit 7 is red, and
  commit 8 alone changes behaviour (B-6).
- **Counts.**
  - T6: 7 rows + 4 facts = 11.
  - T7: 1.
  - T4 additions: 3 + 1 = 4.
  - Public: 131 + 11 + 1 + 4 + 1 = 148.
  - Admin: 605 + 12 = 617.
  - After commit 6: public 132, admin 605.
  - C21: 21 passed in each suite.
  - 5.5 matches all of these.
- **F2 in scope, F3 split.**
  - The pass covers Kestrel's `Host` text, which is ESC, VT, FF, BS and DEL. Raw CR and LF
    are refused by Kestrel in headers ("Invalid request header").
  - Escaping property names, top-level and inside structures, closes the tester's harness
    row 12. An escaped name always contains a backslash escape, so an attacker cannot make it
    collide with a real property name.
  - Handing CA2254 to rollout step 4b follows B-8 (one gate per pull request). R17 is honest
    that the pass still blocks every control except CR and LF.
- **Process hygiene.**
  - Manual runs C18 and C23 use ports 4291 and 4292, in the Claude Code range.
  - The admin run makes no database contact.
  - `DigitalHubContent_Studio` sessions are counted before and after.
  - C25 repeats condition 2's raw-character check on the diff.
- **No gate weakened.** No package, workflow, `ci.yml`, website, Studio or migration
  change, and ISO-5's area is untouched. The base name hashes are kept (C22), with
  `ConsoleLogSink` added to the exclusions.
- **Owner decisions.** None is needed. R15 and R16 are correctly not presented as owner
  decisions. If gate 1 puts colour to the owner, that is gate 1's call.

No Blocker or Major. Findings A to E are Minors that the developer or gate 1 can take up
without returning the plan.

Verdict: APPROVED
