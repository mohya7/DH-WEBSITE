# log-forging-f4: Escape control characters in logged values, in both APIs

Architect, step 1. Change branch `change/log-forging-f4`, worktree
`D:\work\DigitalHub\dh-platform-claude-log-forging`, cut from `origin/rebuild/dotnet-platform`
at `266b1240023f536958cdfeca6c3e4e51aa37b022` (ISO-3, #79). **Round 2**, revised after
`plan-review.md` Round 1 (`Verdict: CHANGES NEEDED`, two Majors and eight Minors). Every
point is answered in section 12. **Round 4** (section 3.5, 4.1.1, 5.7, revision rows 4) answers `test-report.md` Round 1 (F1 to F3) after `implementation.md` section 9 sent the change back to the architect at `4d7c652`.

Read first: `docs/changes/README.md`, `AGENTS.md`, `ENGINEERING_STANDARDS.md`,
`docs/PROJECT_PROFILE.md`, `docs/quality/refinement-plan-2026-10-28.md`,
`docs/changes/ISO-2/test-report.md` (F4), `docs/changes/ISO-2/delivery-approval.md`
("F4 weighed", V10), and `docs/changes/ISO-2/plan.md` 3.4 to 3.4.3 (the copied
infrastructure and its parity test). All exist. For round 2 I also read
`docs/changes/log-forging-f4/plan-review.md`. No `plan-approval.md` or `implementation.md`
exists yet.

## 1. Item

- **Closes:** ISO-2 test-report finding **F4** (Minor): "CR/LF in the request path forges a
  console log line (A-13)". CWE-117, improper output neutralisation for logs. It has no
  plan or audit id of its own, so the records folder uses a kebab-case name
  (`docs/changes/README.md`, "Where the records live").
- **Track:** a G1-style security fix to the API. It applies S-3 (a security fix ships with
  its regression test, written red first) and B-6 (the red test is committed before the
  fix). It is one fix per pull request (B-8).
- **Carried by:** ISO-2 gate 2 as a precondition on ISO-5. `delivery-approval.md`, "F4
  weighed": "At ISO-5's gate 1, I will not approve the plan until one of two things is
  true: the F4 fix has merged for both APIs (escape or strip control characters in logged
  request values, with a red test that sends `%0d%0a` and asserts one line), or the owner
  has recorded their own words accepting it."
- **Owner's request:** asked "Should I run the F4 log-forging fix now as its own change, or
  will you accept F4 for now so ISO-5 doesn't wait?", the owner answered on 22 November
  2026, in the Claude Code session: "Run F4 fix now".
- **"Done when"** (there is no refinement-plan row; these are the gate-2 words above,
  together with F4's expected result in `test-report.md` line 212): "Expected: one log
  line, with the control characters escaped." In both `DigitalHub.Api` and
  `DigitalHub.PublicApi`, a red test sends `%0d%0a` in the path and asserts one log line.
- **Rule served:** A-13, "One structured log line per request, with correlation id, never
  secrets or bodies" (`ENGINEERING_STANDARDS.md` section 5).

## 2. Current state

### 2.1 The defect, as found

`docs/changes/ISO-2/test-report.md:210-217`:

> Steps: `curl --path-as-is 'http://127.0.0.1:4211/api/v1/x%0d%0aFAKE-LINE'`.
> Expected: one log line, with the control characters escaped.
> Actual: `404` (correct), but the console log shows
> `... HTTP GET /api/v1/x` then a new line `FAKE-LINE responded 404 in 0.1450 ms`.

Gate 2, V10, found the same templates in the admin API, so the defect is in both processes.
I re-ran that check on this branch's base:

```
$ grep -n 'Message:lj\|MessageTemplate\|Enrich\.' api/src/DigitalHub.Api/Program.cs api/src/DigitalHub.PublicApi/Program.cs
api/src/DigitalHub.Api/Program.cs:35:    .Enrich.FromLogContext()
api/src/DigitalHub.Api/Program.cs:37:    .WriteTo.Console(outputTemplate: "[{Timestamp:O} {Level:u3}] {CorrelationId} {Message:lj}{NewLine}{Exception}"));
api/src/DigitalHub.Api/Program.cs:267:    options.MessageTemplate = "HTTP {RequestMethod} {RequestPath} responded {StatusCode} in {Elapsed:0.0000} ms";
api/src/DigitalHub.PublicApi/Program.cs:24:    .Enrich.FromLogContext()
api/src/DigitalHub.PublicApi/Program.cs:26:    .WriteTo.Console(outputTemplate: "[{Timestamp:O} {Level:u3}] {CorrelationId} {Message:lj}{NewLine}{Exception}"));
api/src/DigitalHub.PublicApi/Program.cs:137:    options.MessageTemplate = "HTTP {RequestMethod} {RequestPath} responded {StatusCode} in {Elapsed:0.0000} ms";
exit 0
```

Why it splits:

- Kestrel percent-decodes the path, so `%0d%0a` reaches `HttpRequest.Path` as a real CR and LF.
- `UseSerilogRequestLogging` puts that decoded path into the `RequestPath` property
  (`IncludeQueryInRequestPath` defaults to `false`: "The default is `false`", from
  `Serilog.AspNetCore` 10.0.0's XML docs in the local NuGet cache).
- `{Message:lj}` writes string properties literally (`l`), with no quotes and no escaping.
- Nothing in the pipeline neutralises control characters. The only Serilog hook is the
  `SensitiveDestructuringPolicy`, which redacts names and does not touch strings.

### 2.2 Every logged value an attacker controls

I listed every log call in `api/src` (`grep -rn "Log\(Warning\|Information\|Error\|Critical\|Debug\)" api/src --include=*.cs`)
and every template:

| Value | Where it is logged | Attacker-controlled? | Today |
|---|---|---|---|
| `RequestPath` (decoded path) | Request-log template, both `Program.cs` (admin 267, public 137) | **Yes.** `%0d%0a`, `%1b` (ANSI escape), `%c2%85` (NEL), `%e2%80%a8` (U+2028) all decode into the path | **Forges lines (F4)** |
| `RequestMethod` | Request-log template | Not expected over Kestrel. RFC 9110 makes the method a token, which cannot hold a control character. Kestrel's request-line parser should reject anything else with a 400 before any middleware runs. **That is not yet shown in this repository.** ISO-2's O-2 covers `%00`, absolute-form targets and an empty `Host`, and not methods. So C14b probes it and quotes the result. A test server or a future front end could pass such a method | Defence in depth (T1 `method` row) |
| `StatusCode`, `Elapsed` | Request-log template | No: numbers | Safe |
| `Path`, `Method` | `RateLimitLog.Refused` (`Infrastructure/RateLimitLog.cs:19-24`, both copies) | The same values as above. In practice only paths that matched a rate-limited route reach it, and a path with CR/LF matches none | Covered by the same fix |
| `Limit`, `ClientNetwork` | `RateLimitLog.Refused` | No: a policy name, and `RateLimitLog.Network(IPAddress)` | Safe |
| `CorrelationId` | Console output template, via `LogContext` | The `X-Correlation-ID` header, but `CorrelationIdMiddleware.IsAcceptable` (lines 32-48, both copies) accepts only ASCII letters, digits and `-`, at most 64, and otherwise uses a new GUID | Safe; a guard test is added |
| Query string | Not logged by project code: `IncludeQueryInRequestPath` is `false`, and `RateLimitLog` uses `Path.Value` only, as its line 9 says. **But** the framework's "Request starting" event carries it (the framework rows below), and it is hidden only by the `Microsoft.AspNetCore: Warning` override | Yes | Not logged at the shipped levels. T2 `query` pins both facts |
| Headers (`User-Agent`, `Referer`, ...) | Not logged by project code: no `EnrichDiagnosticContext`, no header-logging middleware. `Host` is in the framework's "Request starting" event | Yes | Not logged at the shipped levels. T2 guards it |
| `StatusCode` in `ExceptionShieldMiddleware` (line 43), `ExceptionType` (line 79; `UnhandledExceptionHandler` line 19) | Exception type name, status number | No | Safe |
| `DigitalHub.Forms` messages (`ApplicationIntake.cs:105,146`, `EmailSender.cs:23,37,71`) | Constant text, no properties | No | Safe |
| MEL scope properties (`RequestPath`, `RequestId`, `ConnectionId` from ASP.NET Core hosting) | Attached by `Serilog.Extensions.Logging` to every event logged through `ILogger<T>` | Influenced, but not raw. The hosting scope builds `RequestPath` from `PathString.ToString()`, which percent-encodes, so a CR LF arrives as `%0D%0A`. Any scope a later change adds could be raw | Covered by the same fix. T3 tests it with a forged scope that holds raw characters, not with the hosting scope |
| **Framework:** `Microsoft.AspNetCore.Hosting.Diagnostics` "Request starting" (Information), with `Method`, `Host`, `PathBase`, `Path`, `QueryString` | ASP.NET Core hosting, both APIs | Yes | Hidden today by `"Microsoft.AspNetCore": "Warning"` in both `appsettings.json` files (`Serilog:MinimumLevel:Override`). There is no `appsettings.Testing.json` or `appsettings.Development.json`, so the tests run under the same filter. An operator who lowers the level brings it back. It reaches the escaper, because `UseSerilog` replaces the logger factory and every MEL event goes through the Serilog pipeline. **T5** turns the level up and proves the event is escaped |
| **Framework:** `Microsoft.AspNetCore.Server.Kestrel.BadRequests` (Debug), "bad request data" | Kestrel, both APIs | Yes: the rejected request's text | Hidden by the same override. Kestrel is expected to escape non-printable bytes in its own message, and the enricher would escape the property anyway. C14b quotes the line with the level turned up |
| **Framework:** `Microsoft.AspNetCore.StaticFiles` (Debug and Information), file served or not found, with the path | Admin only (`/media`) | Yes: the path | Hidden by the same override. Reaches the escaper through the same factory |
| **Framework:** Kestrel "An unhandled exception was thrown by the application" (Error); Serilog's request logger with the exception attached (Error) | Both APIs, when `ExceptionShieldMiddleware` rethrows (line 76) because the response has already started | Message and stack trace: see R4 | **Passes the `Warning` override.** The properties are escaped, but the `{Exception}` slot is not (4.4, R4) |

### 2.3 Sinks

- **Console:** `WriteTo.Console(outputTemplate: ...)` in both `Program.cs`. Under IIS this is
  the stdout that the ASP.NET Core Module writes to its log file, so it is the operator's log.
- **Services:** `ReadFrom.Services(services)`. The tests register an `ILogEventSink` here
  (for example `PublicRateLimitLogTests.cs:79`, `AbortedRequestTests.cs`).
- **Configuration:** `ReadFrom.Configuration(context.Configuration)`. Neither
  `appsettings.json` has a `Serilog:WriteTo` section today (`grep -rn "WriteTo\|Serilog" api/src/*/appsettings*.json`
  finds only the `"Serilog": {` lines with `MinimumLevel`). But `Serilog.AspNetCore`
  10.0.0 brings `Serilog.Sinks.File` 7.0.0 and `Serilog.Formatting.Compact` 3.0.0
  (from its `.nuspec`), so an operator can add a file sink in configuration at deploy time
  with no code change. The fix must cover that sink too.
- **No other provider.** `UseSerilog` replaces the logger factory, so the default console,
  debug and event-log providers of `WebApplication.CreateBuilder` do not write.

### 2.4 Copies that must stay identical

`api/tests/DigitalHub.PublicApi.Tests/InfrastructureParityTests.cs` (T-D1,
`The_shared_infrastructure_matches_the_admin_copy`) compares six files in both
`Infrastructure` folders as text, with only the `namespace` line and
`RateLimitLog.Category` allowed to differ: `ProblemResults.cs`,
`CorrelationIdMiddleware.cs`, `SecurityHeadersMiddleware.cs`,
`UnhandledExceptionHandler.cs`, `RateLimitLog.cs`, `SensitiveDestructuringPolicy.cs`.
The Serilog set-up in `Program.cs` is ISO-2's group C ("Permanent duplicate. No parity
test (it is not a file); named follow-up F-1", `ISO-2/plan.md:684`).

### 2.5 Baselines

The latest CI run on the base, `45004337026` (workflow CI, `push`, `success`, head
`266b1240023f536958cdfeca6c3e4e51aa37b022`). I downloaded `api-test-report` to the
session scratchpad:

```
api-tests.trx:        <Counters total="596" executed="596" passed="596" failed="0" ...>
public-api-tests.trx: <Counters total="102" executed="102" passed="102" failed="0" ...>
$ grep -o '<UnitTestResult [^>]*testName="[^"]*"' <file> | sed 's/.*testName="//;s/"$//' \
    | grep -v -e 'LogForgingTests' -e 'LogValueEscaperTests' -e 'LogFormat.cs' -e 'LogValueEscaper.cs' \
    | LC_ALL=C sort | sha256sum
api-tests.trx:        596 lines, 6fb675a4da363d19f35ebc20ba0202dd6a348baf502ac46ed07fa73518d41858
public-api-tests.trx: 102 lines, 6eb8f6741f4ca12d88fbe0dbc84408b27b0d05da92357e2ccb5bb37c81738740
grep -c InfrastructureParityTests public names: 7   (six T-D1 rows and T-D2)
```

The `grep -v` removes nothing at the base, so the hashes are those of the full lists. I
re-ran the pipeline with plain `sort` in place of `LC_ALL=C sort`, and it gives the same two
hashes. Use plain `sort`, never `sort -u`. The admin file has 596 results but 580 unique
names (theory rows that share a display name), so `sort -u` gives a different hash
(`plan-review.md` Round 1, finding 9).

Local tools: `dotnet --version` gives `10.0.401`. Serilog packages in the cache: `serilog`
4.3.0 (the version `Serilog.AspNetCore` 10.0.0 depends on), `serilog.sinks.console` 6.1.1.

## 3. Design

### 3.1 The approach: one Serilog enricher, in both processes

A new `LogValueEscaper : ILogEventEnricher` rewrites every **string** in every log event's
properties, before any sink sees the event. Each control character becomes a visible
escape:

- CR, LF and tab become `\r`, `\n` and `\t`.
- Every other character for which `char.IsControl` is true becomes `\uXXXX` (four
  upper-case hex digits). That covers C0 (U+0000 to U+001F, including ESC, U+001B, used
  by ANSI terminal sequences), DEL (U+007F) and C1 (U+0080 to U+009F, including NEL, U+0085).
- U+2028 (line separator) and U+2029 (paragraph separator) also become `\u2028` and
  `\u2029`. They are not controls, but some log viewers break lines on them.
- **Bidirectional formatting characters** also become `\uXXXX` (finding 7). These are
  U+061C (Arabic letter mark), U+200E and U+200F (left-to-right and right-to-left marks),
  U+202A to U+202E (embeddings, overrides and the pop) and U+2066 to U+2069 (isolates).
  They cannot split a line, but they can reorder how a line displays, which is the same
  kind of spoofing (CVE-2021-42574, "Trojan Source"). Real paths do not need them: Arabic
  letters are displayed in order without them.
- Every other character is kept as it is. That includes non-ASCII letters (Arabic among
  them, since this is an Egyptian site), the backslash, and the other format characters.
  ZWJ and ZWNJ (U+200C, U+200D) are needed in Arabic and Persian text and in emoji, so they
  are kept on purpose.

The rules:

- It recurses into `StructureValue`, `SequenceValue` and `DictionaryValue` (keys and
  values), so destructured objects are covered too.
- **Scalars:** a `string` is escaped. So are the two other scalar types that Serilog keeps
  as objects and that can hold text (finding 6):
  - A **`char`** is escaped as a one-character string. A logged `'\n'` becomes the string
    `\n`, and the property's type changes from `char` to `string` only in that case.
  - A **`Uri`** is checked through its `ToString()`, which is what sinks render. If that
    text has nothing to escape, the `Uri` scalar is kept as it is. Otherwise it is replaced
    by the escaped string. A `Uri` usually keeps CR and LF percent-encoded, but the plan
    does not depend on that.
  
  Every other scalar Serilog keeps as an object (numbers, `bool`, `DateTime`,
  `DateTimeOffset`, `TimeSpan`, `Guid`, enums, `byte[]`) cannot render a control character,
  and is left alone. Any other object is already turned into a string when it is captured,
  so the string rule covers it. The one gap is a type registered with
  `Destructure.AsScalar<T>()`, which keeps its object. None is registered today. That is
  residual R11.
- A value with nothing to escape is returned as the same instance. The property is updated
  (`LogEvent.AddOrUpdateProperty`) only when it changed, after enumeration, so normal events
  are untouched.
- It exposes `public static string Escape(string value)` for the unit tests.

**Trade-off on structured sinks (finding 6).** The escaper rewrites the value itself, so
every sink receives the escaped text. A JSON sink added through configuration would write
the path as `"/api/v1/x\\r\\nFAKE-LINE"`, a literal backslash and `r`. Without the escaper
it would write `"/api/v1/x\r\nFAKE-LINE"`, a JSON-escaped real CR LF. A JSON reader then
sees the escaped text, not the original bytes. The bytes can still be recovered by reading
the escapes back. This is accepted: one rule for every sink is simpler and safer than
trusting each sink's formatter, and the console, which is the sink this project ships, has
no such escaping (alternative (i)).

It is registered in both `Program.cs` files directly after `.Enrich.FromLogContext()`:

```csharp
.Enrich.FromLogContext()
.Enrich.With<LogValueEscaper>()
```

That is after the `LogContext` enricher, so `CorrelationId` passes through it too. Events
logged through `ILogger<T>` are enriched with their MEL scope properties by a child logger
before the parent's enrichers run, so those properties reach the escaper as well. T3 proves
this rather than assuming it (risk R2).

Why this meets each requirement:

- **Every attacker value.** It works on every string, `char` and `Uri` value in every
  property of every event. That covers `RequestPath`, `RequestMethod`, `RateLimitLog`'s
  `Path` and `Method`, `CorrelationId`, MEL scope values, the framework events in 2.2 at
  any level, and any string a later change logs, with no list of properties to keep
  current. It does not cover the message template's own text, which is constant (2.2), the
  `{Exception}` slot (4.4, R4), or a future `AsScalar` type (R11).
- **Every sink.** Enrichers run in the logger, before dispatch to the console, to the
  services sinks (the tests), and to any file or JSON sink added through configuration. The
  framework's MEL events reach it too, because `UseSerilog` replaces the logger factory
  (T5 proves it for hosting's "Request starting").
- **Diagnosis kept: escape, not drop.** The operator still sees exactly which bytes were
  sent: `HTTP GET /api/v1/x\r\nFAKE-LINE responded 404 in ...` on one line. The gate-2 text
  allows "escape or strip". I choose escape because stripping would hide the attack from
  the person reading the log, and A-13 wants the log to be the record of the request.
- **No change to responses.** It touches only log events. No middleware, header, status or
  body changes. T1 compares each probe's response with a control request's to show it.
- **No change to normal log lines.** Values with no control character come out byte for
  byte as today, so every existing log assertion keeps passing (the base suites, run in
  full).

### 3.2 The two templates become constants (a refactor, its own commit)

The red test must render a captured event through **the real console template**, not a
copy that could drift. So both templates move, unchanged, into a new `LogFormat` class in
each `Infrastructure` folder:

```csharp
public static class LogFormat
{
    public const string ConsoleTemplate = "[{Timestamp:O} {Level:u3}] {CorrelationId} {Message:lj}{NewLine}{Exception}";
    public const string RequestTemplate = "HTTP {RequestMethod} {RequestPath} responded {StatusCode} in {Elapsed:0.0000} ms";
}
```

`Program.cs` (both) uses `LogFormat.ConsoleTemplate` at the `WriteTo.Console` line and
`LogFormat.RequestTemplate` at `options.MessageTemplate`. The strings are identical, so log
output does not change. This is a pure move. It is its own commit, before the red test (B-6:
"A pure rename is its own commit"). A side benefit: the two templates, which are group C
today, come under T-D1.

### 3.3 Parity: both new files are under T-D1

`LogFormat.cs` and `LogValueEscaper.cs` are written once and copied into both
`Infrastructure` folders, with only the `namespace` line different. Two rows are added to
`InfrastructureParityTests.MustNotDrift`, and the class summary's "six" becomes "eight".
The six existing files are not changed, so their rows still pass unchanged. The
`Program.cs` edit (one `.Enrich.With<LogValueEscaper>()` line and two constant references)
is made identically in both files.

### 3.4 Alternatives rejected

| Alternative | Why rejected |
|---|---|
| (a) Change the console template to `{Message:j}` | Fixes the console only. A file sink or a `{Properties}` template added in configuration would still split, and so would the test sinks, so the red test could not see the fix. It would also put quotes around every string in every console line, which changes normal output |
| (b) Escape only `RequestPath`, through `RequestLoggingOptions.GetMessageTemplateProperties` | Covers one property of one event. `RateLimitLog`'s `Path`, MEL scopes and any future logged value stay open. The enricher costs the same and covers all of them |
| (c) Escape at each call site (`RateLimitLog`, the request logger) | The same gap as (b), plus every future log call must remember it. `RateLimitLog.cs` is a T-D1 file, so this would also change the six files for no gain |
| (d) Strip control characters | Hides the attack from the operator (diagnosis). The gate-2 text allows it, but escaping is the stricter choice |
| (e) A custom `ITextFormatter` for the console | Console only, as (a) |
| (i) Rely on each sink's own escaping (JSON sinks escape CR LF) and fix only the console | The console, the sink this project ships, does not escape. Every sink added later would need checking. The double-escaping cost on a JSON sink is accepted instead (3.1) |
| (j) Escape every format character (Unicode category Cf) | It would also escape ZWJ and ZWNJ, which Arabic and Persian text and emoji need, and change normal values. The bidirectional list in 3.1 is the part that spoofs |
| (f) Reject requests with control characters in the path (a 400) | A behaviour change to responses, which this change must not make, and only the owner decides those (P-7). The probe must keep its 404 |
| (g) One shared library for both APIs | ISO-2 rejected it ("a second ISO-1-sized move"); it is follow-up F-1, `iso-shared-hosting`. This change follows ISO-2's copy-plus-parity pattern |
| (h) Also escape the backslash, so a literal `\r\n` text in a path cannot look like an escaped CR LF | It would change how every path with a backslash (`%5C`) logs today. The defect is line splitting, and a literal backslash cannot split a line. The ambiguity is recorded as a residual (risk R5) |

### 3.5 Round 4: the bytes the console writes (test-report F1), exception text (F2), templates and names (F3)

This section was added after the tester's Round 1 (`test-report.md`, `Verdict: CHANGES NEEDED`)
and the developer's `implementation.md` section 9 (`BACK TO ARCHITECT`, head `4d7c652`). The
developer's commits `4c5a0f6` to `4d7c652` stay on the branch. The work below adds commits
on top of them (4.2).

#### 3.5.1 What F1 shows, and why the 3.1 design misses it

`LogValueEscaper` works on UTF-16 characters. Serilog's console sink then writes the line to
`Console.Out`, which encodes it with the process's console code page. On code page 437,
which is the tester's machine and the default OEM code page of an en-US Windows Server, the
encoder maps printable symbols to control bytes. The tester showed this with `cat -A`:

- U+25D9 becomes 0x0A (LF);
- U+266A becomes 0x0D (CR);
- U+2190 becomes 0x1B (ESC);
- U+2022 becomes 0x07 (BEL), U+25D8 becomes 0x08 (BS), and U+2302 becomes 0x7F (DEL).

So `GET /api/v1/x%e2%97%99FORGED-LF-25D9` still forges a line in both APIs, and the ESC
variant runs a live ANSI sequence. Under code page 65001 the same request stays on one line
and Arabic is intact. Section 3.1 stops at the rendered string, and T1 assertion 3 checks
that string, not the bytes. So the gap is in the design, not in the code the developer wrote.

#### 3.5.2 The remedy: the operator log is always written as UTF-8 bytes (the developer's option B)

A new sink, `ConsoleLogSink : ILogEventSink`, replaces `WriteTo.Console(...)` in both
`Program.cs` files. Its parts:

- **Rendering.** It renders each event with
  `new MessageTemplateTextFormatter(LogFormat.ConsoleTemplate)`, the template the console
  uses today, so the text of each line is unchanged.
- **Encoding.** It encodes the line as **UTF-8 without a byte-order mark**, whatever the
  console's code page.
- **Writing.** It writes the bytes to a `Stream`, which is `Console.OpenStandardOutput()` in
  the product. It writes under a lock, one event at a time, and flushes after each event.
- **The factory.** `Program.cs` calls
  `.WriteTo.Sink(ConsoleLogSink.ForConsole(Console.OpenStandardOutput(), Console.OutputEncoding))`.
  `ForConsole` is the one place that decides which encoding the operator log uses, given the
  console's own. At the refactor commit (4.2, commit 6) it uses the console's encoding, which
  is exactly what `Console.Out` does today. At the fix commit (commit 8) it uses UTF-8 and
  ignores the console's encoding. The parameter stays, so the byte test can prove the
  console's code page no longer matters. The summary says so.
- **Line-break-preserving pass (F2).** Before encoding, the sink escapes every unsafe
  character in the rendered line except CR and LF. It uses a new
  `LogValueEscaper.EscapeKeepingLineBreaks(string)` with the same unsafe set and escape text
  as `Escape`. Property values are already escaped by the enricher, so they hold no raw CR
  or LF and nothing is escaped twice. The CR and LF that remain come from `{NewLine}` and from
  the `{Exception}` slot's stack trace. These are kept, so the stack trace stays readable.

Why UTF-8 closes F1 for every code page:

- In UTF-8, every non-ASCII character becomes bytes from 0x80 to 0xF4. No such byte is in
  0x00 to 0x1F or equals 0x7F.
- Every ASCII control character, and every C1 control (U+0080 to U+009F), is already
  escaped to ASCII text: by the enricher for property values, and by the sink's pass for
  everything else.
- So the only control bytes the sink can write are the CR LF (or LF) of `{NewLine}` and the
  line breaks of the stack trace. T6 proves this for each code page (5.7).

Arabic stays readable. A path such as `/ar/مرحبا` is written as its UTF-8 bytes. A UTF-8
viewer, the IIS log opened in any current editor, or `type` after `chcp 65001` shows it as
Arabic. Today, on code page 437, it is written as `?????`, so this change *restores* it.

#### 3.5.3 Options rejected for F1

| Option (from `implementation.md` section 9) | Why rejected |
|---|---|
| A. Set `Console.OutputEncoding` to UTF-8 at start-up | Process-wide. With a real console attached, it changes that console's code page (`SetConsoleOutputCP`), which outlives the process in the operator's window. In tests it would change the shared `testhost` console for every other test. It cannot be byte-tested without a child process. B gets the same bytes scoped to the log sink |
| C. Also escape the code-page "graphic" symbols (U+263A to U+266B, U+2190 to U+2195, U+25xx, U+2302) | The list depends on the code page. Code pages 720, 850, 864 and others map other symbols, so the list is never complete. It would also change normal values |
| D. Escape every non-ASCII character | Arabic paths become unreadable in the log. 3.1 rejects that |
| B plus A | A adds nothing once B writes bytes itself |

#### 3.5.4 What B changes besides the bytes, and why that is acceptable

- **No colour on an interactive console.** Serilog's console sink applies its default
  `SystemConsoleTheme.Literate` only when output is not redirected
  (`applyThemeToRedirectedOutput` defaults to false, per `Serilog.Sinks.Console` 6.1.1's XML
  docs). Under IIS and in CI, output is redirected, so nothing changes there. On a
  developer's interactive console the lines lose their colours. That is not product
  behaviour: no response, header or log text changes. I record it as R15, for the reviewer
  and gate 1 to confirm.
- **An interactive console on code page 437 shows mojibake for non-ASCII**, instead of `?`.
  These are bytes 0x80 and up, which code page 437 shows as graphic characters, never as
  controls. Arabic was already unreadable there.
- **No dependency change.** `Serilog.Sinks.Console` stays a transitive dependency of
  `Serilog.AspNetCore` and is no longer called. `MessageTemplateTextFormatter` is in
  `Serilog` 4.3.0. The byte tests use `CodePagesEncodingProvider.Instance`, which is in-box
  (`System.Text.Encoding.CodePages.dll` ships in `Microsoft.NETCore.App` 10.0.12, checked in
  `C:/Program Files/dotnet/shared/Microsoft.NETCore.App/10.0.12/`).
- **IIS.** Under the ASP.NET Core Module the process's stdout is a pipe, and the sink writes
  UTF-8 bytes into it. What reaches the operator is then the module's stdout log file, or
  whatever Phase D configures. **No owner decision is needed for this change.** After it,
  the process never writes a control byte except line breaks, whatever the code page or
  host. How Phase D stores and reads the log (the module's stdout file, or a file sink in
  configuration, which goes through the same enricher), and that viewers read it as UTF-8,
  is a hand-off for the Phase D deploy plan. It goes in the PR's Open items (R16).

#### 3.5.5 F2: Kestrel's exception text

The tester showed raw ESC, VT, FF, BS and DEL from the `Host` header in
`BadHttpRequestException` text, at Kestrel's Debug level. Kestrel refuses a raw CR or LF in a
header earlier ("Invalid request header"). **In scope:** the sink's line-break-preserving pass
(3.5.2) escapes those characters wherever they appear in the line, the `{Exception}` slot
included. What is left is a CR or LF *inside* an exception message, which the sink cannot
tell apart from a stack-trace line break. R4 is corrected to say exactly that (section 10).

#### 3.5.6 F3: non-constant templates and attacker text as a property name

- **Property names: in scope.** The enricher also escapes property **names**. A top-level
  property whose name holds an unsafe character is removed and added again under the
  escaped name (`RemovePropertyIfPresent`, then `AddOrUpdateProperty`). The same is done for
  the names inside a `StructureValue`. Dictionary keys are already escaped. This covers the
  tester's harness row 12, a scope key taken from the request.
- **Template text: a residual, with a partial guard.** The sink's pass (3.5.2) escapes every
  unsafe character in the rendered line except CR and LF. So a non-constant template today
  could still forge a line only through a raw CR or LF, and could no longer run an ANSI
  sequence. Enforcing constant templates (CA2254 as an error) is an analyzer gate, and
  analyzer gates are rollout step 4b (`ENGINEERING_STANDARDS.md` section 10, ".NET analyzers
  and warnings counted, with a baseline"). B-8 allows one gate per pull request, and this
  change is a fix, not a gate. So CA2254 is handed to step 4b, named in the PR's Open items,
  and recorded as R17. All 15 log calls in `api/src` use constant templates today (the
  tester's grep).

## 4. Scope

### 4.1 Files to create or change

All under `api/`. Nothing in `website/`, `studio/`, `.github/`, `packages/`, migrations or
lockfiles.

| File | Change |
|---|---|
| `api/src/DigitalHub.Api/Infrastructure/LogFormat.cs` | **New.** `ConsoleTemplate` and `RequestTemplate`, as 3.2 |
| `api/src/DigitalHub.PublicApi/Infrastructure/LogFormat.cs` | **New.** The same text, namespace `DigitalHub.PublicApi.Infrastructure` |
| `api/src/DigitalHub.Api/Infrastructure/LogValueEscaper.cs` | **New.** The enricher and `Escape`, as 3.1, with a summary naming F4 and A-13 |
| `api/src/DigitalHub.PublicApi/Infrastructure/LogValueEscaper.cs` | **New.** The same text, its own namespace |
| `api/src/DigitalHub.Api/Program.cs` | Line 37 uses `LogFormat.ConsoleTemplate`; line 267 uses `LogFormat.RequestTemplate` (commit 2). After line 35, `.Enrich.With<LogValueEscaper>()` (commit 4). No other line |
| `api/src/DigitalHub.PublicApi/Program.cs` | The same at lines 26, 137 and after 24 |
| `api/tests/DigitalHub.PublicApi.Tests/InfrastructureParityTests.cs` | Two `MustNotDrift` rows, `"LogFormat.cs"` (commit 2) and `"LogValueEscaper.cs"` (commit 4); "six" becomes "eight" in the summary |
| `api/tests/DigitalHub.PublicApi.Tests/PublicLogForgingTests.cs` | **New.** T1, T2, T3, T5 against the public API (commit 3) |
| `api/tests/DigitalHub.PublicApi.Tests/LogValueEscaperTests.cs` | **New.** T4, unit tests of the public copy (commit 4) |
| `api/tests/DigitalHub.Api.Tests/LogForgingTests.cs` | **New.** T1, T2, T3, T5 against the admin API (commit 3) |
| `docs/changes/log-forging-f4/*.md` | The pipeline records |

#### 4.1.1 Round 4 files (3.5), all under `api/`

| File | Change |
|---|---|
| `api/src/DigitalHub.Api/Infrastructure/ConsoleLogSink.cs` | **New.** The sink and `ForConsole`, as 3.5.2. The summary names test-report F1 and F2 |
| `api/src/DigitalHub.PublicApi/Infrastructure/ConsoleLogSink.cs` | **New.** The same text, its own namespace |
| `api/src/DigitalHub.Api/Infrastructure/LogValueEscaper.cs`, `api/src/DigitalHub.PublicApi/Infrastructure/LogValueEscaper.cs` | Add `EscapeKeepingLineBreaks`, and escape property names (3.5.6). The same edit in both |
| `api/src/DigitalHub.Api/Program.cs`, `api/src/DigitalHub.PublicApi/Program.cs` | The `.WriteTo.Console(outputTemplate: LogFormat.ConsoleTemplate)` line becomes `.WriteTo.Sink(ConsoleLogSink.ForConsole(Console.OpenStandardOutput(), Console.OutputEncoding))`. No other line |
| `api/tests/DigitalHub.PublicApi.Tests/InfrastructureParityTests.cs` | One `MustNotDrift` row, `"ConsoleLogSink.cs"`; "eight" becomes "nine" in the summary |
| `api/tests/DigitalHub.PublicApi.Tests/ConsoleLogSinkTests.cs`, `api/tests/DigitalHub.Api.Tests/ConsoleLogSinkTests.cs` | **New.** T6 (5.7), against each API's own copy |
| `api/tests/DigitalHub.PublicApi.Tests/PublicLogForgingTests.cs`, `api/tests/DigitalHub.Api.Tests/LogForgingTests.cs` | Add T7 (5.7) |
| `api/tests/DigitalHub.PublicApi.Tests/LogValueEscaperTests.cs` | Add the T4 cases of 5.7 |

Still nothing in `website/`, `studio/`, `.github/`, `packages/`, migrations, lockfiles or
package references. No `ci.yml` change. ISO-5's area (4.3) is untouched.

### 4.2 Commits, in order

1. `log-forging-f4: Plan the log-forging fix` (the plan records).
2. `log-forging-f4: Move the two log templates into LogFormat` (both `LogFormat.cs`, both
   `Program.cs` constant references, the `LogFormat.cs` parity row). Pure move: the suites
   are green and the template strings are byte-identical.
3. `log-forging-f4: Add the log-forging tests (red)`: both `*LogForgingTests.cs`. They
   compile against commit 2 and fail as 5.1 says.
4. `log-forging-f4: Escape control characters in logged values`: both
   `LogValueEscaper.cs`, the `.Enrich.With` line in both `Program.cs`, the second parity
   row, and `LogValueEscaperTests.cs`.
5. `log-forging-f4: Implementation record`.

Each commit has a B-4 body saying why and the attribution trailer. Only commit 4 changes
behaviour.


**Round 4 commits.** Commits 1 to 5 are on the branch (`4c5a0f6`, `51a6eb8`, `2b6d59e`,
`26ac209`, `1b7377a`), and so is the rework record `4d7c652`. None is rewritten. The new
commits come after them:

6. `log-forging-f4: Write the console log through ConsoleLogSink`. This adds both
   `ConsoleLogSink.cs` files with `ForConsole` using the **console's** encoding, plus the
   `Program.cs` line in both and the parity row. It changes no bytes: the sink writes what
   `Console.Out` writes today, except the interactive colour (R15). All suites stay green.
   Its body says why it is separate (B-6).
7. `log-forging-f4: Add the console-bytes tests (red)`. This adds both
   `ConsoleLogSinkTests.cs` files (T6) and T7 in both log-forging files. They compile
   against commit 6 and fail as 5.7 says.
8. `log-forging-f4: Write the console log as UTF-8 and escape names`. In both copies,
   `ForConsole` uses UTF-8, the sink's line-break-preserving pass is added, and
   `LogValueEscaper` gets `EscapeKeepingLineBreaks` and the property-name escaping. This
   commit also adds the T4 cases.
9. `log-forging-f4: Record rework round 1` (the `implementation.md` update).

Only commit 8 changes behaviour.

### 4.3 Kept apart from ISO-5

ISO-5 is planned in parallel (worktree `D:\work\DigitalHub\dh-platform-claude-iso-5`, branch
`change/ISO-5`, at the same base). Its area is the website's `web.config` generation, the
end-to-end harness and possibly `.github/workflows/ci.yml`. This change touches none of
them. **It does not need `ci.yml`:** the new tests live in the two test projects that the
`api` job already runs ("Integration tests (Release)" and "Public API integration tests
(Release)", `ci.yml:142-157`). The only files both could touch are the records folders,
which differ.

### 4.4 Out of scope, deliberately

- **The `{Exception}` slot.** Exception text is multi-line by nature (stack traces), so it is
  not escaped. Exceptions **are** logged with their message in two cases (finding 4). The
  project's own handlers log the type name only: `ExceptionShieldMiddleware` line 79 and
  `UnhandledExceptionHandler` line 19. But when the response has already started, the shield
  rethrows (`throw;`, line 76, both copies). The exception then passes through Serilog's
  request logger, which writes its Error event with the exception attached. Kestrel then
  logs "An unhandled exception was thrown by the application" at Error, with the exception.
  Both pass the `Warning` override. Why their messages are not attacker-controlled today, and
  what is left over, is in R4.
- **The message template text itself.** Every template is a constant in the code (2.2).
- **Kestrel's own rejections** (`%00`, absolute-form targets and an empty `Host`, per ISO-2
  O-2; a method that is not a token, per C14b). Kestrel answers 400 before any middleware.
  Its "bad request data" event is in `Microsoft.AspNetCore.Server.Kestrel.BadRequests` at
  Debug, hidden by the `Warning` override. C14b turns the level up and quotes the line.
  Unchanged.
- **`ENGINEERING_STANDARDS.md` A-13's "Enforced by" cell.** Naming `LogValueEscaper` there
  would be accurate, but the file is often changed by parallel work. It is left for the next
  change to that file, and this plan proposes it there (Open items in the PR body).
- **F1 to F3** of ISO-2, the `AllowedHosts` and `KnownProxies` hand-offs, and F-1
  `iso-shared-hosting`. Each is named in ISO-2's gate 2 and is not this fix.
- **The admin tests' `RequestLogTemplatePrefix` copies** (`AbortedRequestTests.cs:164`,
  `PublicAbortedRequestTests.cs:161`). They keep working, because the template text is
  unchanged. Moving them to `LogFormat` is a tidy-up for another change.

## 5. Test plan

### 5.1 Tests written first (commit 3, red)

Both files use the existing pattern: a factory subclass that adds a collecting
`ILogEventSink` through `ConfigureTestServices` (`PublicRateLimitLogTests.cs:71-81`,
`AbortedRequestTests.cs`). The sink keeps the **`LogEvent` objects**, not only their text.
They run in the existing collections, `[Collection("PublicFormsSql")]` and
`[Collection("SqlServer")]`. Both are `DisableParallelization = true`
(`PublicApiFactory.cs:7`, `ApiFactory.cs:13`). So they use `DigitalHubContent_Test` through
the existing factories and never `DigitalHubContent`.

**How each request's own event is found (findings 1 and 2).** Every request a test sends
carries its own fresh `X-Correlation-ID`, `Guid.NewGuid().ToString("N")`: 32 lower-case hex
characters, which `CorrelationIdMiddleware.IsAcceptable` keeps. Its request-log event is the
one with `MessageTemplate.Text == LogFormat.RequestTemplate` and a `CorrelationId` property
equal to that id. Selecting by correlation id works whether the attack is in the path or in
the method. A probe and its control are two requests with two ids, so neither can match the
other's event. The one exception is T2's `correlation-id` row, which forges that header, and
it uses a unique path segment instead (below).

**Waiting.** The request-log event can land after the client has its answer (the lessons of
`aborted-request-log-race` and `rate-limit-log-race`). So every assertion about a request's
log comes after a wait of up to 5 s, as `CollectingSink.WaitForAsync` does, for that
request's own event. For a probe and its control, the test waits for both. If the wait
times out, the test fails on "no request-log event for <id>". It never passes for lack of
an event.

**The unsafe-character predicate is the test's own.** It is a private static
`IsUnsafe(char)` in each test file: `char.IsControl(c)`, or U+2028 or U+2029, or a
bidirectional formatting character from the 3.1 list. It does not call
`LogValueEscaper.Escape`, which does not exist at commit 3, so commit 3 compiles (finding 5).
A private walker applies it to every property of an event. It recurses through
`StructureValue`, `SequenceValue` and `DictionaryValue` (keys too), and checks each
`ScalarValue` by its rendered text (`ToString()` of a `string`, `char` or `Uri`).

The theory rows are passed as **printable labels**, and the control characters are built
inside the test. That keeps every test name in the `.trx` free of control characters (risk R6).

**T1 `A_line_break_in_the_request_line_stays_on_one_log_line`** (theory, 3 rows), in
`PublicLogForgingTests.cs` and `LogForgingTests.cs`. Each row sends a **probe** with the
marker `FAKE-LINE-<p8>` and a **control** with the different marker `CONTROL-<c8>`. `<p8>`
and `<c8>` are two fresh 8-hex values. Each request has its own correlation id.

| Row | Probe | Control | Why |
|---|---|---|---|
| `encoded-path` | `HttpClient` from `factory.CreateClient()`, `GET /api/v1/x%0d%0aFAKE-LINE-<p8>`, the owner's and the tester's exact probe | `GET /api/v1/xCONTROL-<c8>`, the same client | The "Done when" test |
| `decoded-path` | `factory.Server.SendAsync`, `ctx.Request.Path = "/api/v1/x\r\nFAKE-LINE-<p8>"`: what Kestrel hands the pipeline after decoding | `SendAsync`, path `/api/v1/xCONTROL-<c8>` | Independent of how the test client encodes |
| `method` | `SendAsync`, `ctx.Request.Method = "GET\r\nFAKE-LINE-<p8>"`, path `/api/v1/x` | `SendAsync`, method `GETCONTROL-<c8>`, path `/api/v1/x` | Defence in depth (2.2) |

Each row asserts:

1. **No change to the response.** The probe's status code, `Content-Type`, and problem-body
   `code` (when there is a body) equal the control's. On the public API it also asserts
   `404`, as `PublicRouteTests` does. The control's event must exist too, which shows the
   selection works on a clean request.
2. **One event.** Exactly one request-log event has the probe's correlation id. Its
   `RequestPath` (the path rows) or `RequestMethod` (the `method` row) contains
   `FAKE-LINE-<p8>`. No event of the probe's carries `CONTROL-<c8>`, and the reverse.
3. **One line.** That event, rendered through
   `new Serilog.Formatting.Display.MessageTemplateTextFormatter(LogFormat.ConsoleTemplate)`,
   ends with `Environment.NewLine`, and the text before it has no character for which
   `IsUnsafe` is true. This is the console line the operator reads.
4. **Escaped, not dropped.** `RenderMessage()` contains the literal text
   `x\r\nFAKE-LINE-<p8>` (backslash, r, backslash, n) for the path rows, or
   `GET\r\nFAKE-LINE-<p8>` for the `method` row. For `encoded-path`, this also proves the
   server decoded `%0d%0a` into CR LF. Without the decode it would read `x%0D%0A...`, and
   the test would fail rather than pass by accident.
5. **No raw unsafe character anywhere.** The walker finds no unsafe character in any
   property of any event captured during the row.

**At commit 3 (red):** assertions 1 and 2 pass on every row. That shows the probe's
response is the base behaviour and the selection is sound. Every row then fails assertion 3,
whose message shows the rendered text with its line break. (Assertions 4 and 5 would fail
too, but an xUnit test stops at its first failure.)
**At commit 4:** all five pass on every row.

**T2 `Request_values_that_are_not_logged_stay_out_of_the_log`** (theory, 4 rows), in both
files. Each row sends one `GET` through `SendAsync` to its own path,
`/api/v1/t2-<r8>`. It carries a marker `NOTLOGGED-<m8>` behind a CR LF in:

- `query`: `QueryString = "?q=%0d%0aNOTLOGGED-<m8>"`;
- `user-agent`: the `User-Agent` header;
- `referer`: the `Referer` header;
- `correlation-id`: the `X-Correlation-ID` header, `"abc\r\nNOTLOGGED-<m8>"`.

The first three rows also send their own valid correlation id, and select their request-log
event by it. The `correlation-id` row selects its event by `RequestPath` equal to its unique
`/api/v1/t2-<r8>`. Each row **first waits for its own request-log event** (and fails if it
never comes). Only then does it assert that no string in any captured event contains
`NOTLOGGED-<m8>`. For `correlation-id` it also asserts that the event's `CorrelationId` is
32 lower-case hex characters, not the forged value.

This is a guard, not a red test: it is green at commits 3 and 4. It pins section 2.2's "not
logged" rows. The `query` row also pins the `Microsoft.AspNetCore: Warning` override,
because hosting's "Request starting" event would carry the query if that level were lowered.
**C15 shows T2 can fail** (finding 2).

**T3 `Values_and_scopes_logged_through_ILogger_are_escaped`** (fact), in both files. It
resolves `ILoggerFactory` from `factory.Services` and creates a logger for category
`LogForgingTests`.

- **Inputs.** Every input is built in C# from escape sequences or code points, never typed
  as raw characters. The scope is
  `logger.BeginScope(new Dictionary<string, object> { ["ForgedScope"] = "s\r\nFAKE-<m8>" })`.
  Within it, the test calls
  `logger.LogWarning("Forged {Value} {Items} {Letter}", "v\r\nFAKE\u001b[31m\u2028\u202e", new[] { "i\nFAKE" }, '\n')`.
  Here `\u2028` and `\u202e` are C# escapes in the source, so the string holds U+2028 and U+202E
  at run time.
- **Wait.** It waits for the event whose `Value` contains `FAKE` and whose `ForgedScope`
  contains the marker.
- **Expected values.** Each is the **literal escape text**, a backslash followed by
  letters and digits, written in C# with a doubled backslash. For example the expected
  `Value` is `"v\\r\\nFAKE\\u001B[31m\\u2028\\u202E"`.
  The test asserts on the **property value itself**, not on its rendered text:
  - `Value` is a `ScalarValue` whose `Value` is the string `v\r\nFAKE\u001B[31m\u2028\u202E` (escape
    text);
  - `Items` is a `SequenceValue` whose one element is a `ScalarValue` holding the string
    `i\nFAKE` (escape text);
  - `ForgedScope` is a `ScalarValue` holding the string `s\r\nFAKE-<m8>` (escape text);
  - `Letter` is a `ScalarValue` whose `Value` is a `string` (no longer a `char`) of
    exactly two characters, backslash and `n` (C# `"\\n"`). This is finding C: Serilog
    renders a `char` in single quotes and a string in double quotes, so the plan does not
    assert on rendered text.

This proves that the MEL path, scope properties included, goes through the escaper (risk
R2), and covers `char` (finding 6). **Red at commit 3:** the first assertion fails, because
`Value` holds raw control characters.

**T5 `The_framework_request_starting_event_is_escaped_too`** (fact), in both files
(finding 3).

- **Its own factory.** It builds its own factory instance, a subclass that adds
  `builder.UseSetting("Serilog:MinimumLevel:Override:Microsoft.AspNetCore.Hosting", "Information")`
  and the collecting sink. The factory is created and disposed inside the test
  (`using var factory = ...`). It is never the factory or sink that T1 to T3 use. With
  this override, T2's `query` row would fail for the reason C15 (a) gives. That is why it
  must not leak.
- **The override.** It is more specific than the shipped `Microsoft.AspNetCore: Warning`,
  so hosting's "Request starting" event is written.
- **Two probes, each with a fresh marker:**
  - T1's `decoded-path` probe, path `/api/v1/x` + CR LF + `FAKE-LINE-<p8>`;
  - T1's `method` probe, method `GET` + CR LF + `FAKE-LINE-<q8>`, path `/api/v1/x`.
- **What it checks.** For each probe it waits for the event with `SourceContext`
  `Microsoft.AspNetCore.Hosting.Diagnostics` whose `MessageTemplate.Text` starts with
  `Request starting` and whose `Path` or `Method` contains that probe's marker. It then
  asserts T1's assertions 3 and 5 for that event. Hosting logs this event before
  `CorrelationIdMiddleware` runs, so it has no correlation id, and the marker identifies it
  instead.

**Red at commit 3 (finding A).** "Request starting" carries `Request.Method` as a raw
string, so the `method` probe's event holds a raw CR LF before the fix, whatever the
framework does with `Path`. T5 is therefore red at commit 3 in every case. There is no
green-at-commit-3 contingency, and the C4 and C5 counts are fixed. The developer still
quotes the captured `Path` value at commit 3, so the record shows whether hosting's `Path`
is decoded or percent-encoded.

### 5.2 Unit tests with the fix (commit 4)

**T4**, in `api/tests/DigitalHub.PublicApi.Tests/LogValueEscaperTests.cs`. It tests the
public copy, and T-D1 holds the admin copy to the same text.

- `Escape_turns_unsafe_characters_into_visible_escapes` (theory, 14 rows). Each row has a
  printable label, the input, and the expected output.
  - **The input** is plain text, or space-separated hex code points that the test turns into
    characters with `(char)Convert.ToInt32(hex, 16)`. No raw control or bidirectional
    character is ever typed in the source.
  - **The expected output** is the literal escape text: a backslash, then `r`, `n`, `t`, or
    `u` and four upper-case hex digits. In C# it is written with doubled backslashes, for
    example `"\\u2028"`.

  The rows:
  1. `/api/v1/public/contact`: unchanged
  2. `café/ü/中/مرحبا`: unchanged
  3. `a\b` (a literal backslash): unchanged
  4. `000D 000A`: `\r\n`
  5. `0009`: `\t`
  6. `0000`: `\u0000`
  7. `001B` then `[31m`: `\u001B[31m`
  8. `007F`: `\u007F`
  9. `0085`: `\u0085`
  10. `2028 2029`: `\u2028\u2029`
  11. `202E`: `\u202E`
  12. `2066 2069`: `\u2066\u2069`
  13. `061C 200E 200F`: `\u061C\u200E\u200F`
  14. `200C 200D` (ZWNJ, ZWJ): unchanged
- `Escape_returns_the_same_string_when_nothing_changes` (fact): `ReferenceEquals` holds
  for a clean value, so normal events are not copied.
- `Enrich_escapes_strings_inside_structures_sequences_and_dictionaries` (fact). It builds a
  `LogEvent` by hand, with a `StructureValue`, a `SequenceValue` and a `DictionaryValue`
  (a key and a value with CR LF). After `Enrich`, every string is escaped, and a clean
  property is the same instance.
- `Enrich_escapes_char_and_uri_scalars` (fact). A `ScalarValue('\n')` becomes the string
  `\n`. A `ScalarValue('a')` is the same instance. A `ScalarValue(new Uri("http://x/a%0D%0Ab"))`
  renders with no unsafe character after `Enrich`, whatever `Uri.ToString()` does with the
  escapes. A clean `Uri` is the same instance.
- `Enrich_leaves_other_scalars_alone` (fact). An `int`, a `Guid`, a `DateTimeOffset` and an
  enum value are the same `ScalarValue` instances after `Enrich`.

T4 is 18 test cases. It is written with the fix, because it names the new type: a red
commit that does not compile would fail the whole suite, not the test. B-6 is met by T1, T3
and T5.

### 5.3 Before running anything (lessons from ISO-2 and ISO-3)

- **L0.** No other `testhost` or `vstest` process is running:
  `tasklist //FI "IMAGENAME eq testhost.exe"` and `tasklist //FI "IMAGENAME eq vstest.console.exe"`
  report none. No other session is on `DigitalHubContent_Test`: a read-only query of
  `sys.dm_exec_sessions` with `database_id = DB_ID('DigitalHubContent_Test') AND session_id <> @@SPID`
  returns 0 rows, as ISO-3 did (`docs/changes/ISO-3/implementation.md:38`). Print the server
  name only, never the connection string. If either count is not 0, stop and report.
  Never stop a process you did not start.
- **L1.** `npm ci` in `website/`: exit 0 (the `api` job does the same before the tests).
- **L2.** Use `dotnet --version`, which must give `10.0.401` locally (CI pins 10.0.404).
  Build and test in **Release** only.

### 5.4 Commands, by commit (cwd `api/`)

| Id | When | Command | Expect |
|---|---|---|---|
| C1 | each commit | `dotnet build DigitalHub.slnx -c Release` | exit 0, `0 Error(s)`, `13 Warning(s)`, all in `DigitalHub.ContentImport` (the base count, ISO-2 V6) |
| C2 | commit 2 | `dotnet test tests/DigitalHub.PublicApi.Tests/DigitalHub.PublicApi.Tests.csproj -c Release --no-build --filter "FullyQualifiedName~InfrastructureParityTests"` | exit 0, `Passed: 8` (7 rows and T-D2) |
| C3 | commit 2 | `git diff HEAD~1 -- api/src/*/Program.cs` | Only the two template literals become `LogFormat.*` references, in both files. Quote the diff |
| C4 | commit 3 (red) | `dotnet test tests/DigitalHub.PublicApi.Tests/DigitalHub.PublicApi.Tests.csproj -c Release --no-build --filter "FullyQualifiedName~PublicLogForgingTests"` | exit 1, `Total: 9`, `Failed: 5` (T1's 3 rows on assertion 3; T3 on `Value`; T5), `Passed: 4` (T2). Quote each failure's first assertion line. Quote the captured `Path` value of T5's `decoded-path` event (5.1, finding A) |
| C5 | commit 3 (red) | `dotnet test tests/DigitalHub.Api.Tests/DigitalHub.Api.Tests.csproj -c Release --no-build --filter "FullyQualifiedName~LogForgingTests"` | exit 1, the same split as C4 |
| C6 | commit 4 | C4's command | exit 0, `Passed: 9` |
| C7 | commit 4 | C5's command | exit 0, `Passed: 9` |
| C8 | commit 4 | `dotnet test tests/DigitalHub.PublicApi.Tests/DigitalHub.PublicApi.Tests.csproj -c Release --no-build --filter "FullyQualifiedName~LogValueEscaperTests\|FullyQualifiedName~InfrastructureParityTests"` | exit 0, `Passed: 27`: T4's 18, plus T-D1's 8 rows and T-D2 |
| C9 | commit 4 | Full public suite: `dotnet test tests/DigitalHub.PublicApi.Tests/DigitalHub.PublicApi.Tests.csproj -c Release --no-build --logger "trx;LogFileName=public-api-tests.trx"` | exit 0, `total="131"`, `failed="0"`. That is 102 base, plus 9 (`PublicLogForgingTests`), 18 (T4) and 2 parity rows |
| C10 | commit 4 | Full admin suite: `dotnet test tests/DigitalHub.Api.Tests/DigitalHub.Api.Tests.csproj -c Release --no-build --logger "trx;LogFileName=api-tests.trx"` | exit 0, `total="605"`, `failed="0"`. That is 596 base plus 9 |
| C11 | after C9, C10 | For each `.trx`: `grep -o '<UnitTestResult [^>]*testName="[^"]*"' <file> \| sed 's/.*testName="//;s/"$//' \| grep -v -e 'LogForgingTests' -e 'LogValueEscaperTests' -e 'LogFormat.cs' -e 'LogValueEscaper.cs' \| LC_ALL=C sort \| sha256sum`, and the same without the last `sha256sum`, piped to `wc -l`. Plain `sort`, never `sort -u` (2.5) | Admin: 596 lines, `6fb675a4da363d19f35ebc20ba0202dd6a348baf502ac46ed07fa73518d41858`. Public: 102 lines, `6eb8f6741f4ca12d88fbe0dbc84408b27b0d05da92357e2ccb5bb37c81738740`. These are the base run's hashes (2.5), so every existing test still runs under its old name |
| C12 | commit 4 | One-off, not committed: add one character to a comment in the public `LogValueEscaper.cs`, run C2's filter, see the `LogValueEscaper.cs` row fail and name the line, revert, `git status` clean | Proves the new row can fail (as ISO-2 3.4.2 did by hand) |
| C13 | commit 4 | `git diff --stat 266b124...HEAD` | Exactly the files of 4.1 |
| C14a | commit 4 | Manual probe of the **public API only**. Start it from the Release build, in the background, with its console sent to a scratch file: `dotnet src/DigitalHub.PublicApi/bin/Release/net10.0/DigitalHub.PublicApi.dll --urls http://127.0.0.1:4291 --environment Development "--ConnectionStrings:PublicForms=Server=localhost;Database=DigitalHubContent_Studio;Integrated Security=True;Encrypt=True;TrustServerCertificate=True"`. Then `curl --path-as-is -s -o /dev/null -w "%{http_code}\n" "http://127.0.0.1:4291/api/v1/x%0d%0aFAKE-LINE"` | `404`. The console file shows **one** line `... HTTP GET /api/v1/x\r\nFAKE-LINE responded 404 in ...`, quoted with `grep -n "FAKE-LINE"` (one match, and no line that starts with `FAKE-LINE`). See the database notes below |
| C14b | commit 4 | Stop the C14a process (it is yours), and start it again the same way with `--Serilog:MinimumLevel:Override:Microsoft.AspNetCore.Server.Kestrel=Debug` added. Then `curl -s -o /dev/null -w "%{http_code}\n" -X "$(printf 'GE\033T')" http://127.0.0.1:4291/api/v1/x` | `400`, and no request-log line for it, because Kestrel refuses a non-token method before any middleware (2.2). Quote Kestrel's "bad request" line from `Microsoft.AspNetCore.Server.Kestrel.BadRequests` (or whatever Kestrel writes instead), and show it is one line. Stop the process you started |
| C15 | commit 4 | One-off, not committed, to show T2 can fail (finding 2). **(a)** In each T2 factory, add `builder.UseSetting("Serilog:MinimumLevel:Override:Microsoft.AspNetCore.Hosting", "Information")`, and run T2 in both suites. **(b)** In the public `Program.cs` only, add `options.EnrichDiagnosticContext = (d, c) => d.Set("UserAgent", c.Request.Headers.UserAgent.ToString());` to `UseSerilogRequestLogging`, and run T2 in the public suite. **(c)** In the public `CorrelationIdMiddleware.IsAcceptable` only, return `true` for any non-empty value, and run T2 in the public suite. Revert after each, and finish with `git status` clean | (a) the `query` row fails in both suites: hosting's "Request starting" event carries `q=%0d%0aNOTLOGGED-...`. (b) the `user-agent` row fails. (c) the `correlation-id` row fails, on the marker or on the 32-hex check. Quote each failing line. (b) and (c) edit one copy only, so T-D1 also fails during (c), which is expected and reverted |

**C14 database and secrets (finding 10).** The probe never uses `DigitalHubContent_Test`,
which `AGENTS.md` keeps for integration tests. Its connection string names
`DigitalHubContent_Studio`, the manual-review database, and is given on the command line,
with Windows authentication. So no secret is read or printed: the public API has no
`UserSecretsId` (its `.csproj` comment), and in Development it loads no user-secrets. In fact
the probe makes no database connection. `PublicRouteGate` answers both probe paths with 404,
and Kestrel answers C14b with 400, before any controller or `DbContext` runs. To show that,
count the sessions on `DigitalHubContent_Studio` with L0's read-only query, before C14a and
after C14b. The count must not change. If Application Control blocks the fresh binary, write
NOT RUN with the reason; T1 `encoded-path` and the `method` row cover the escaper.

### 5.5 CI, on the pull-request head

- `api` job: "Build (Release)" (13 warnings, 0 errors). "Integration tests (Release)":
  `api-tests.trx` `total="617" failed="0"`. "Public API integration tests (Release)":
  `public-api-tests.trx` `total="148" failed="0"` (after round 4, 5.7). Both name lists, minus the new names,
  match the hashes in 2.5 (or those of the then-current base run, quoted, if the base moves).
- Security workflow: gitleaks, Semgrep `0 new`, npm and dotnet audits green. No dependency
  changes.
- `actionlint` green (no workflow changed). `website`, `website-browser` and `studio`
  green. The end-to-end suite is unchanged by this change, and CI's `studio` job is its
  evidence (the local harness fails at "Release migrations", ISO-3 plan line 267).
- After the owner's squash-merge: CI, Security and Workflow lint green on
  `rebuild/dotnet-platform`.

### 5.6 Track checklist

This is a G1-style security fix to the API, not a gate and not Wave 0, so the G1 Waves 1 to
3 items apply as follows:

| Checklist item | Here |
|---|---|
| One gate per pull request (B-8) | One fix, F4. No gate is added |
| A new gate reports for seven days, then blocks; a gate that replaces protection blocks at once | N/A: no gate. The tests block at once, as every test does |
| Every gate has a committed canary it must reject (GAP-21) | N/A for a gate. In the same spirit: T1, T3 and T5 are the committed attacks, shown red at commit 3. C12 shows the new parity row can fail, and C15 shows the T2 guard can fail |
| Actions pinned by SHA, the SQL Server image by digest, Node and .NET exactly | Unchanged. No workflow and no package changes |
| Baselines only shrink | No baseline file changes. The base test names are kept (C11) |
| S-3, B-6: red test first | Commit 3 before commit 4, with C4 and C5 quoted |
| G3-style "regression test committed and shown failing before the fix" | The same, C4 and C5 |

### 5.7 Round 4 tests (3.5): written red at commit 7, green at commit 8

The rules of 5.1 still apply:
- printable row labels;
- inputs built from code points (`(char)0x25D9` and the like) or C# escapes, never typed
  raw;
- expected escape text written with doubled backslashes;
- the test files' own `IsUnsafe` predicate;
- a wait before any absence check.

**T6, `ConsoleLogSinkTests.cs`, in each API's suite, against that API's own copy.** Each test
builds a standalone Serilog logger,
`new LoggerConfiguration().Enrich.With<LogValueEscaper>().WriteTo.Sink(ConsoleLogSink.ForConsole(stream, consoleEncoding)).CreateLogger()`.
The `stream` is a `MemoryStream`, so the assertions read **the bytes the sink writes**, the
point the tester said the 5.1 tests could not reach. No process-wide state is touched:
neither `Console.SetOut` nor `Console.OutputEncoding`. Code-page encodings come from
`CodePagesEncodingProvider.Instance.GetEncoding(cp)` without registering the provider, and
code page 65001 is `new UTF8Encoding(false)`.

1. **`Console_bytes_hold_no_control_byte_on_any_code_page`** (theory, 7 rows: code pages
   437, 720, 850, 864, 1252, 1256, 65001).
   - **The set S.** The test computes S, every BMP character, surrogates excepted, for which
     `IsUnsafe` is false but encoding it alone in that code page gives a byte from 0x00 to
     0x1F, or 0x7F.
   - **Precondition, row 437 only.** S holds U+25D9, U+266A and U+2190, so the test's
     encoder reproduces F1. If it does not (for example, if the managed encoder on CI
     lacks Windows' best-fit mappings), the developer stops and the change returns to step
     1. The test is not weakened.
   - **The event.** It logs `LogFormat.RequestTemplate` with method `GET` and path
     `/api/v1/x` + every character of S + `FORGED`. For a code page where S is empty, it uses
     the three F1 symbols instead.
   - **Assertions.** The bytes end with the encoded `Environment.NewLine`. No other byte is
     in 0x00 to 0x1F or is 0x7F. The failure message gives the code page, the size of S, and
     the first bad byte with its offset.
   - **At commit 7:** every row whose S is not empty fails. Row 437 must be one of them.
     The developer quotes the size of S for each row. Rows whose S is empty (expected to be
     1252, 1256 and 65001) pass at commit 7 as guards.
2. **`Arabic_in_the_path_is_written_as_readable_UTF8`** (fact). Console encoding 437. The
   path is `/ar/` plus U+0645 U+0631 U+062D U+0628 U+0627. It asserts that
   `new UTF8Encoding(false, true).GetString(bytes)` decodes without error and contains that
   Arabic text. **At commit 7** it fails, because code page 437 writes `?`.
3. **`Exception_text_keeps_its_line_breaks_and_escapes_other_controls`** (fact), for F2. The
   console encoding is UTF-8, so this test is about the pass, not the encoding. It throws
   and catches `new InvalidOperationException("a" + (char)0x1B + "b" + (char)0x0B + "c")`,
   so the exception has a stack trace, and logs it with `logger.Error(exception, "Failed")`.
   It asserts:
   - no byte 0x1B or 0x0B;
   - the decoded text contains `a\u001Bb\u000Bc` (escape text);
   - at least two line breaks remain, the line that ends the message and a stack-frame line
     starting `   at `.
   **At commit 7** it fails on the raw 0x1B.
4. **`Each_event_is_one_line_with_no_byte_order_mark`** (fact). Two events give exactly two
   line breaks, and the stream does not start with EF BB BF. A guard: it passes at commits 7
   and 8, which shows the refactor (commit 6) writes no preamble.
5. **`Concurrent_events_do_not_interleave`** (fact). Eight threads write 200 events each.
   The decoded text has exactly 1600 lines, and each starts with `[`. A guard on the sink's
   lock: it passes at commits 7 and 8.

T6 is 11 test cases per suite.

**T7 `A_scope_key_from_the_request_is_escaped`** (fact), in `PublicLogForgingTests.cs` and
`LogForgingTests.cs` (F3).
- **Setup.** Within
  `logger.BeginScope(new Dictionary<string, object> { ["k" + "\r\n" + "FAKE-<m8>"] = "v" })`,
  where the key is built with C# escapes, it calls
  `logger.LogWarning("Scoped {Marker}", "<m8>")`.
- **Wait and select.** It waits for that event.
- **Assertions.** No property **name** of the event holds a character for which `IsUnsafe`
  is true. A property named `k\\r\\nFAKE-<m8>` in C#, that is the escape text, holds `"v"`.
- **At commit 7** it fails, because the name holds a raw CR LF.

**T4 additions** (`LogValueEscaperTests.cs`, public suite, commit 8):
- `Escape_keeping_line_breaks_escapes_all_but_CR_and_LF` (theory, 3 rows):
  - `000D 000A`: unchanged;
  - `001B`: `\u001B`;
  - `2028`: `\u2028`.
- `Enrich_escapes_property_names` (fact): a top-level name, and a name inside a
  `StructureValue`, each holding CR LF, come out as escape text. A clean name is unchanged.

This adds 4 cases.

**Counts after commit 8.**
- Per API: T6 adds 11 and T7 adds 1.
- Public: 131 + 12 + 4 + 1 (the `ConsoleLogSink.cs` parity row) = **148**.
- Admin: 605 + 12 = **617**.
- After commit 6 only: public 132 (the parity row), admin 605.

#### 5.7.1 Round 4 commands (cwd `api/`, after L0 to L2 of 5.3)

| Id | When | Command | Expect |
|---|---|---|---|
| C16 | commit 6 | C1, then the full public and admin suites (C9 and C10 commands) | exit 0, `total="132"` and `total="605"`, `failed="0"`. The refactor changes no test outcome |
| C17 | commit 6 | `git diff HEAD~1 -- api/src/*/Program.cs` | Only the console line changes, to `.WriteTo.Sink(ConsoleLogSink.ForConsole(Console.OpenStandardOutput(), Console.OutputEncoding))`, the same in both files |
| C18 | commit 6 | C14a repeated, with the absolute `--contentRoot` the tester used (`test-report.md` section 4) | The FAKE-LINE line has the same text as in the tester's C14a. This shows the refactor writes the same line |
| C19 | commit 7 (red) | `dotnet test tests/DigitalHub.PublicApi.Tests/DigitalHub.PublicApi.Tests.csproj -c Release --no-build --filter "FullyQualifiedName~ConsoleLogSinkTests\|FullyQualifiedName~PublicLogForgingTests"` | exit 1. Failing: T6.1 for each code page with a non-empty S (437 among them), T6.2, T6.3 and T7. Passing: T6.4, T6.5, T6.1 rows with an empty S, and the 9 existing log-forging tests. Quote every failure's first assertion line, and the size of S for each code page |
| C20 | commit 7 (red) | The same for the admin suite, `--filter "FullyQualifiedName~ConsoleLogSinkTests\|FullyQualifiedName~LogForgingTests"` | exit 1, the same split as C19 |
| C21 | commit 8 | C19's and C20's commands | exit 0, `Passed: 21` each (11 T6, 10 log-forging) |
| C22 | commit 8 | C9 and C10, and C11 with `-e 'ConsoleLogSink'` added to the `grep -v` | `total="148"` and `total="617"`, `failed="0"`. The name hashes are unchanged from 2.5 (596 and 102 lines) |
| C23 | commit 8 | The tester's F1 steps, byte-level, on both APIs (public on 4291 as C14a; admin on 4292 as the tester ran it in `test-report.md` section 4: `--environment Production`, throwaway `Auth:*` values never printed, `ConnectionStrings:Content` pointed at `tcp:127.0.0.1,4299` with no listener). Each API is started from `cmd //c "chcp 437 >nul && dotnet ... > <scratch>/console.txt 2>&1"`. Send `%e2%97%99`, `%e2%99%aa%e2%97%99`, `%e2%86%90[2J%e2%86%90[H` and an Arabic path `/ar/%d9%85%d8%b1%d8%ad%d8%a8%d8%a7`, then run `cat -A`, `grep -ac '^FORGED'` and `grep -ac $'\x1b'` on the file | One line per request. `grep -ac '^FORGED'` is `0`. ESC lines `0`. The Arabic path's line holds the UTF-8 bytes `d9 85 d8 b1 ...` (`od -An -tx1`). Stop only the processes you started. NOT RUN, with the reason, if Application Control blocks the binary; T6 covers it |
| C24 | commit 8 | The tester's F2 probe: the public API restarted with `--Serilog:MinimumLevel:Override:Microsoft.AspNetCore.Server.Kestrel=Debug`, and a raw request with `Host: a` + ESC + `b...` | `400`. `grep -ac $'\x1b'` on the console file is `0`. The exception text shows `\u001B`, and stack-trace lines stay separate lines |
| C25 | commit 8 | Condition 2's raw-character check (bidi, C0/DEL, C1 classes, `test-report.md` section 3) on `git diff aca11b0...HEAD` and on each new commit | `0` for each class |

`DigitalHubContent_Studio` sessions are counted before C18 and after C24, as in C14. The count
must not change. `DigitalHubContent_Test` is used only by the `dotnet test` runs, after L0.

## 6. Security impact

- **Routes and policies:** none change. No middleware is added to the request pipeline. The
  enricher runs in the logger, not in the request path.
- **Responses:** unchanged. T1 assertion 1 compares each probe's response with a control
  request's.
- **Data and logins:** none. No database access is added. The tests use the existing
  factories on `DigitalHubContent_Test`. The manual probe (C14) names
  `DigitalHubContent_Studio` and opens no connection.
- **Logs:** this is the change. Control characters in logged values become visible
  escapes, in every sink. Nothing new is logged: no header, query string or body (T2 pins
  it), and the redaction policy is unchanged. Closes F4 (CWE-117) and also ANSI escape
  injection into a terminal reading the console (CWE-150), because ESC is escaped. Round 4:
  the console bytes are UTF-8 whatever the code page, and exception text and property names
  are escaped too (3.5), so no kept symbol becomes a control byte (test-report F1).
- **Secrets:** none read, printed or added.
- **Dependencies:** none. `Serilog.Core.ILogEventEnricher`, `Serilog.Events.*` and
  `Serilog.Formatting.Display.MessageTemplateTextFormatter` are in `Serilog` 4.3.0, which
  both API projects already have through `Serilog.AspNetCore` 10.0.0. `ReferenceGuard`
  (`api/tests/Shared/ReferenceGuard.cs`) is unaffected: no new assembly reference.

## 7. Migrations

None.

## 8. Rollback

Revert the pull request. No schema, data or configuration is involved. Log lines go back
to today's text.

## 9. Owner decisions needed

None. The owner asked for this fix in their own words (section 1), and the gate-2
definition it follows ("escape or strip control characters in logged request values") is
met by escaping, the stricter of the two. The response behaviour does not change, so no
behaviour decision under P-7 is needed. The A-13 cell in `ENGINEERING_STANDARDS.md` is a
proposal for a later change (4.4), not a decision asked for here.

Round 4: still none. The F1 remedy needs no new dependency and does not change response
behaviour. How Phase D stores and reads the operator log under IIS is a hand-off to the
Phase D deploy plan (R16), not a question for this change: the process writes safe bytes
whatever the host. The loss of colour on an interactive console (R15) is not product
behaviour. Gate 1 may still put it to the owner.

## 10. Risks

| Id | Risk | How the plan catches it |
|---|---|---|
| R1 | The fix escapes something a current test expects raw, for example a log assertion on a value with a newline | C9 and C10 run both suites in full. C11 shows every base test still runs. For a clean value, `Escape` returns the same instance (T4), so normal lines are byte-identical |
| R2 | MEL scope properties are attached after the escaper runs, so a raw scope value stays raw in a structured sink. The hosting scope's `RequestPath` is percent-encoded (2.2), so it is a later raw scope that would matter | T3 logs through `ILoggerFactory` with a forged raw scope and asserts the scope property is escaped. T5 does the same for a framework event. If either fails at commit 4, the developer stops and the change returns to step 1. The registration is not quietly changed |
| R3 | The test client does not send `%0d%0a` as a decoded CR LF, so `encoded-path` would pass before the fix | T1 assertion 4 requires the escaped `\r\n` text after the fix, which only appears if the server decoded it. The `decoded-path` row does not depend on the client. C4 and C5 must show all three T1 rows red |
| R5 | A path that contains the literal text `\r\n` looks the same in the log as an escaped CR LF | Accepted: it cannot split a line, which is the defect. Recorded as alternative (h) |
| R11 | A value of a type that Serilog keeps as an object and that renders control characters is not escaped: a future `Destructure.AsScalar<T>()` type, or another built-in scalar the plan has missed | `char` and `Uri` are handled and tested (T3, T4). The other built-in scalars cannot render a control character (3.1). No `AsScalar` is configured. `grep -rn "AsScalar\|Destructure\." api/src` finds only `.Destructure.With<SensitiveDestructuringPolicy>()` in the two `Program.cs` files (admin 36, public 25), and that policy returns `StructureValue`s, which the escaper recurses into. Recorded as a residual for any change that adds one |
| R12 | Other format characters (category Cf) outside the bidirectional list, for example U+200B (zero-width space), make two log lines look alike | Accepted. They cannot split or reorder a line. ZWJ and ZWNJ are needed in Arabic and Persian text (alternative (j)). Recorded next to R5 |
| R13 | On a JSON sink added later, the escaped text shows doubled backslashes (`\\r\\n`) | Accepted trade-off (3.1). The original bytes can be recovered by reading the escapes back |
| R4 | Attacker text in an exception splits a line through `{Exception}` | **Corrected in round 4 (test-report F2).** Exceptions are logged with their text in two places: Serilog's request logger and Kestrel's "unhandled exception" event, both at Error, when `ExceptionShieldMiddleware` rethrows (line 76). Kestrel's own `BadHttpRequestException` at Debug also carries the raw `Host` header. The sink now escapes every unsafe character in the rendered line except CR and LF (3.5.5), so ESC, VT, FF, BS, DEL, C1, separators and bidirectional characters cannot reach the console from exception text. T6.3 and C24 prove it. **Residual:** a raw CR or LF inside an exception message is kept, because the sink cannot tell it from a stack-trace line break. Kestrel refuses a raw CR or LF in a header ("Invalid request header", `test-report.md` F2), and the reasoning in round 2 still holds for messages raised after the response has started. Gate 2 lists this residual in the PR body |
| R14 | A viewer that decodes the UTF-8 log as ISO-8859-1 and acts on 8-bit C1 controls (an old terminal in 8-bit mode) could read UTF-8 continuation bytes 0x80 to 0x9F, for example 0x9B (CSI), as controls | Residual. Current terminals, editors and the Windows console decode UTF-8 or a code page in which those bytes are graphic characters. Named in the PR's Open items with R16 |
| R15 | No colour on a developer's interactive console (3.5.4) | Accepted. It is not product behaviour: redirected output (IIS, CI) never had colour, and no log text changes. Gate 1 may ask for the owner's view. The plan does not claim the owner's words |
| R16 | How Phase D stores the operator log (the ASP.NET Core Module's stdout file, or a configured file sink), and whether people read it as UTF-8 | Not a defect of this change: the process writes UTF-8 with no control byte except line breaks, whatever the host (T6, C23). A hand-off to the Phase D deploy plan, in the PR's Open items. No owner decision is needed now |
| R17 | A future non-constant template (interpolation, `string.Format`) forges a line with a raw CR or LF | Residual. The sink's pass blocks every other control (3.5.6). Enforcing CA2254 is an analyzer gate for rollout step 4b, named in the PR's Open items. All 15 log calls use constant templates today |
| R18 | The managed code-page encoder used by T6 does not reproduce Windows' mapping of U+25D9 to 0x0A, so the test cannot see F1 | T6.1's precondition on row 437 stops the developer, and the change returns to step 1, rather than passing a weak test. C23 checks the real console on Windows in any case |
| R19 | The new sink loses or reorders lines (no lock, no flush) | It writes under a lock and flushes after each event. T6.4 and T6.5 guard it, and C18 compares the line text with today's |
| R6 | Control characters in theory data reach the `.trx` test names and break the XML logger | Rows use printable labels and hex code points. C9 and C10 produce valid `.trx` files, read by `grep -o '<Counters ...'` |
| R7 | The two copies drift later | T-D1 gains the `LogFormat.cs` and `LogValueEscaper.cs` rows. C12 shows the new row can fail. The `Program.cs` line is group C, the same in both, and is checked by C13's diff and the plan reviewer |
| R8 | The request-log event lands after the response, so a test reads too early (the aborted-request and rate-limit races) | Every T1, T2, T3 and T5 assertion first waits for that request's own event, chosen by correlation id, by unique path (T2 `correlation-id`) or by marker (T3, T5). A timeout fails the test, so an absence check can never pass because the event was missing (5.1) |
| R9 | Overlap with ISO-5's files | 4.3: no shared file. If ISO-5 merges first and touches `api/`, the developer rebases and re-runs C9 to C11 |
| R10 | The cost of the enricher on every event | One scan of each string property, with no allocation for a clean value. There are a handful of properties per event. No measurement gate exists (A-13 says nothing on throughput); not measured |

## 11. Coverage table

| Item | Source | Status | Evidence |
|---|---|---|---|
| `%0d%0a` in the path gives one console line, escaped, in the public API | ISO-2 delivery-approval "F4 weighed"; test-report F4 | Planned | |
| The same in the admin API | delivery-approval V10, "F4 weighed" | Planned | |
| The red test is committed and shown failing before the fix, in each API's suite | S-3, B-6; owner's request | Planned | |
| Escaped, not dropped: the operator sees the control characters | test-report F4 "Expected"; this plan 3.1 | Planned | |
| Every attacker-controlled logged value is covered: path, method, `RateLimitLog`'s path and method, correlation id, MEL scopes, `char` and `Uri` scalars | Caller's request; this plan 2.2, 3.1 | Planned | |
| ASP.NET Core's own events (hosting "Request starting", Kestrel bad requests) are escaped when their level is turned up | Review round 1, finding 3; this plan 2.2 | Planned | |
| Bidirectional formatting characters are escaped; ZWJ and ZWNJ are kept | Review round 1, finding 7; this plan 3.1 | Planned | |
| Values that are not logged (query, headers) stay out of the log, and that guard is shown able to fail | Caller's request; A-13 "never secrets or bodies"; review round 1, finding 2 | Planned | |
| A non-token method is refused by Kestrel before the pipeline | Review round 1, finding 8; this plan 2.2 | Planned | |
| Console, test sinks and configured file or structured sinks all receive escaped values | Caller's request; this plan 2.3 | Planned | |
| No change to any response | Caller's request; P-7 | Planned | |
| The six must-not-drift files are unchanged, and both new shared files are under T-D1 | ISO-2 plan 3.4.2; caller's request | Planned | |
| The `Program.cs` change is identical in both APIs | ISO-2 group C; F-1 reason | Planned | |
| Every base test still passes under its old name (596 admin, 102 public) | Base run 45004337026 | Planned | |
| No file in ISO-5's area changes, and no `ci.yml` change | Caller's request | Planned | |
| CI on the pull-request head is green, and again on the base after the merge | `AGENTS.md`; B-3 | Planned | |
| On a code page 437 (or any OEM or ANSI) console, no request forges a line or writes a control byte: the console bytes are checked, not the rendered text | test-report F1 (Major) | Planned | |
| Arabic in a logged path is written as readable UTF-8 | Coordinator's rework request (22 November 2026); test-report F1 control run | Planned | |
| Exception text reaches the console with its stack-trace line breaks, and no other raw control | test-report F2 | Planned | |
| Attacker text used as a property name (a scope key) is escaped | test-report F3 | Planned | |
| Non-constant templates: residual R17, CA2254 handed to step 4b in the PR's Open items | test-report F3 | Planned | |

## 12. Revision log

| Round | Point | Answer |
|---|---|---|
| 1 | First version | No review yet |
| 2 | Finding 1 (Major), T1's event selection | 5.1: every request carries its own fresh, acceptable `X-Correlation-ID`, and its request-log event is chosen by `CorrelationId`. The probe's marker is `FAKE-LINE-<p8>`, and the control's is the different `CONTROL-<c8>`. Assertion 2 checks `RequestPath` **or** `RequestMethod`, so the `method` row is reachable, and it checks that neither event carries the other's marker. Commit-3 result restated: assertions 1 and 2 pass, assertion 3 fails on every row. Commit 4: all pass |
| 2 | Finding 2 (Major), T2 could pass without testing | 5.1: each T2 row has its own path `/api/v1/t2-<r8>` and (except `correlation-id`) its own correlation id. It **waits for its own request-log event**, fails on timeout, and only then asserts the marker is absent. New one-off **C15** shows T2 failing three ways: (a) hosting at `Information` for `query`, (b) `EnrichDiagnosticContext` with the user agent, (c) a permissive `IsAcceptable`. Each is reverted, ending with `git status` clean. R8 corrected |
| 2 | Finding 3, framework loggers; `RequestPath` in the scope is encoded | 2.2: new rows for hosting "Request starting" (Information; `Method`, `Host`, `Path`, `QueryString`), Kestrel `BadRequests` (Debug), `StaticFiles` (admin), and the Error-level exception events. Each names the `Microsoft.AspNetCore: Warning` override that hides it, and says it reaches the escaper through the Serilog factory. The scope row now says `PathString.ToString()` percent-encodes. T2 `query` is said to pin the override. New **T5** turns hosting up to `Information` and asserts the "Request starting" event is one line and escaped (the optional variant the reviewer suggested) |
| 2 | Finding 4, exception logging facts | 4.4 and R4 rewritten: the shield rethrows at line 76 once the response has started. Serilog's request logger and Kestrel then log the exception at Error, past the override. R4 gives the reasoning why no request value is known to reach `{Exception}` today, and records the rest as a residual |
| 2 | Finding 5, assertion 5 needed `Escape` at the red commit | 5.1: the test's own private `IsUnsafe(char)` and walker, defined in each test file. No reference to `LogValueEscaper` before commit 4 |
| 2 | Finding 6, non-string scalars; JSON double-escaping | 3.1: `char` is escaped, and `Uri` is checked through `ToString()` and replaced only when unsafe. The other built-in scalars are named as unable to render controls. The "every value" claim is narrowed, and the `AsScalar` gap is R11. T3 adds a `char`, and T4 adds `Enrich_escapes_char_and_uri_scalars` and `Enrich_leaves_other_scalars_alone`. The JSON-sink effect is stated as an accepted trade-off (3.1, alternative (i), R13) |
| 2 | Finding 7, bidirectional characters | 3.1: U+061C, U+200E, U+200F, U+202A to U+202E and U+2066 to U+2069 are escaped. ZWJ and ZWNJ are kept on purpose (alternative (j)), and other Cf characters are a residual (R12). T4 rows 11 to 14; T3 includes U+202E. The unsafe-character predicate in the tests uses the same list |
| 2 | Finding 8, the O-2 citation | 2.2 and 4.4 no longer cite O-2 for methods or log levels. The method claim rests on RFC 9110's token rule and is to be **shown** by new **C14b**: a non-token method gives 400 with no request-log line, and Kestrel's `BadRequests` line is quoted with the level at Debug. O-2 is cited only for what it covers |
| 2 | Finding 9, the exact hash command | 2.5 and C11 give the full pipeline: `grep -o ... \| sed 's/.*testName="//;s/"$//' \| grep -v -e ... \| LC_ALL=C sort \| sha256sum`, plus a `wc -l` count. I re-ran it on base run 45004337026. `LC_ALL=C sort` and plain `sort` give the same hashes (`6fb675a4…1858`, `6eb8f674…8740`). Never `sort -u`: 580 unique admin names |
| 2 | Finding 10, the manual probe's database and shell | C14a and C14b: the public API only, on port 4291. Its connection string, given on the command line, names `DigitalHubContent_Studio` with Windows authentication, so no secret is used. It opens no connection, which is shown by a session count before and after. `-o /dev/null` for Git Bash. `DigitalHubContent_Test` is not used for manual work |
| 2 | Counts after the changes | Per API, the log-forging tests are 9 (T1 3, T2 4, T3 1, T5 1). T4 is 18. Public total 131 (102 + 9 + 18 + 2), admin 605 (596 + 9). C4 to C10 and 5.5 are updated |
| 3 | Round 2 findings B (condition), A and C (folded in) | **B:** the raw U+2028, U+2029, U+202E, U+2066, U+2069, U+061C, U+200E and U+200F characters that the round 2 text carried in T3 and in T4 rows 10 to 13 are replaced by their six-character escape text. T3 and T4 now say that inputs are built from C# escapes or from hex code points (`(char)Convert.ToInt32(hex, 16)`), and that expected values are the literal escape text, written in C# with a doubled backslash. A byte-level search of `plan.md` finds none of those characters: `LC_ALL=C.UTF-8 grep -cP '[\x{061C}\x{200E}\x{200F}\x{2028}\x{2029}\x{202A}-\x{202E}\x{2066}-\x{2069}]' plan.md` printed `0`, exit 1 (no match). The same class printed `1` on a positive control that pipes a U+202E built with `printf` into it. An `od -An -tx1` scan for those characters' UTF-8 byte sequences found `0`. A search for raw C0 and C1 controls other than tab, LF and CR printed `0`, exit 1. The developer repeats the class search on `git diff 266b124...HEAD` and quotes it in `implementation.md`, as the review asks. **A:** T5 now builds and disposes its own factory, never the one T1 to T3 use. It also sends T1's `method` probe, so it is red at commit 3 whatever hosting does with `Path`. The green-at-commit-3 contingency is removed from 5.1 and C4, and the captured `Path` is still quoted. **C:** T3 asserts on the property values (`ScalarValue.Value`, and the element of the `SequenceValue`), not on rendered text. `Letter` is a two-character string, backslash and `n`. Nothing else changed |
| 4 | test-report Round 1 F1 (Major): code page 437 turns kept symbols into control bytes | New 3.5.1 to 3.5.4. I chose the developer's option B: `ConsoleLogSink` writes each line as UTF-8 bytes without a byte-order mark, through `ForConsole`, so the console's code page no longer matters and Arabic stays readable. A, C and D are rejected with reasons (3.5.3). The byte-level red test is T6 (5.7), on a `MemoryStream`, per code page. It has a precondition that the encoder reproduces F1, and Arabic, exception, preamble and concurrency cases. IIS: no owner decision is needed, because the bytes are safe whatever the host. How Phase D stores and reads the log is hand-off R16. Colour loss on interactive consoles is R15. Commits 6 to 9 come after the developer's commits, which stay (4.2) |
| 4 | test-report F2 (Minor): raw `Host` characters in `{Exception}` | In scope: the sink escapes every unsafe character in the rendered line except CR and LF (3.5.5), using `LogValueEscaper.EscapeKeepingLineBreaks`. R4 is rewritten. The residual is a raw CR or LF inside an exception message. T6.3 and C24 cover it |
| 4 | test-report F3 (Minor): constant templates; attacker text as a scope key | Names in scope: the enricher escapes property names (3.5.6, T7, T4). Template enforcement is a residual (R17), with CA2254 handed to rollout step 4b, because an analyzer gate is its own pull request (B-8). The sink's pass already blocks every non-line-break control from a non-constant template |
| 4 | Files and counts | 4.1.1 lists the round 4 files, all under `api/`. No `ci.yml`, website, Studio, package or migration change, and ISO-5's area is untouched. Totals after commit 8: public 148, admin 617. Commands C16 to C25 (5.7.1). Raw characters are written as `U+XXXX` or built with placeholders, and C25 checks the diff |

Status: Revised after test report round 1 (back to architect); ready for plan review, round 3. No owner decision is open.
