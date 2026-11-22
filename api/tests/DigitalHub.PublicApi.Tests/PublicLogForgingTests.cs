using System.Collections.Concurrent;
using System.Diagnostics;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using DigitalHub.PublicApi.Infrastructure;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Serilog.Core;
using Serilog.Events;
using Serilog.Formatting.Display;
using Xunit.Abstractions;

namespace DigitalHub.PublicApi.Tests;

/// <summary>
/// log-forging-f4 (ISO-2 test-report F4, CWE-117; A-13): a CR LF in a logged
/// request value split the console log, so a request could forge a log line.
/// Each request's own events are found by its own correlation id, and every
/// assertion waits for that event first, so no check passes for lack of one.
/// Control characters are built from C# escapes here, never typed raw, and the
/// theory rows are printable labels, so no test name carries one.
/// </summary>
[Collection("PublicFormsSql")]
public sealed partial class PublicLogForgingTests(ITestOutputHelper output)
{
    private const string LoggerCategory = "LogForgingTests";
    private const string CrLf = "\r\n";
    private static readonly TimeSpan Wait = TimeSpan.FromSeconds(5);

    [Theory]
    [InlineData("encoded-path")]
    [InlineData("decoded-path")]
    [InlineData("method")]
    public async Task A_line_break_in_the_request_line_stays_on_one_log_line(string row)
    {
        using var factory = new LoggingFactory();
        var probeMarker = "FAKE-LINE-" + Hex8();
        var controlMarker = "CONTROL-" + Hex8();
        var probeId = NewCorrelationId();
        var controlId = NewCorrelationId();

        Answer probe;
        Answer control;
        switch (row)
        {
            case "encoded-path":
                var client = factory.CreateClient();
                probe = await GetAsync(client, "/api/v1/x%0d%0a" + probeMarker, probeId);
                control = await GetAsync(client, "/api/v1/x" + controlMarker, controlId);
                break;
            case "decoded-path":
                probe = await SendAsync(factory, HttpMethods.Get, "/api/v1/x" + CrLf + probeMarker, probeId);
                control = await SendAsync(factory, HttpMethods.Get, "/api/v1/x" + controlMarker, controlId);
                break;
            case "method":
                probe = await SendAsync(factory, HttpMethods.Get + CrLf + probeMarker, "/api/v1/x", probeId);
                control = await SendAsync(factory, HttpMethods.Get + controlMarker, "/api/v1/x", controlId);
                break;
            default:
                throw new ArgumentOutOfRangeException(nameof(row), row, "Unknown row.");
        }

        var attacked = row == "method" ? "RequestMethod" : "RequestPath";
        var escaped = (row == "method" ? "GET" : "x") + "\\r\\n" + probeMarker;
        var probeEvent = await factory.Sink.SingleRequestLogAsync(probeId);
        var controlEvent = await factory.Sink.SingleRequestLogAsync(controlId);

        // 1. No change to the response: the probe is answered as the clean control is.
        Assert.Equal(StatusCodes.Status404NotFound, probe.Status);
        Assert.Equal(control, probe);

        // 2. One event for the probe, carrying its marker and not the control's, and the reverse.
        Assert.Contains(probeMarker, Text(probeEvent, attacked), StringComparison.Ordinal);
        Assert.Contains(controlMarker, Text(controlEvent, attacked), StringComparison.Ordinal);
        Assert.DoesNotContain(factory.Sink.EventsFor(probeId), e => Strings(e).Any(s => s.Text.Contains(controlMarker, StringComparison.Ordinal)));
        Assert.DoesNotContain(factory.Sink.EventsFor(controlId), e => Strings(e).Any(s => s.Text.Contains(probeMarker, StringComparison.Ordinal)));

        // 3. One line: the event through the real console template ends with its one newline.
        AssertOneConsoleLine(probeEvent);

        // 4. Escaped, not dropped: the operator still sees which characters were sent.
        var message = probeEvent.RenderMessage();
        Assert.True(message.Contains(escaped, StringComparison.Ordinal), "The message does not show the escaped text " + escaped + ": " + Visible(message));

        // 5. No raw unsafe character in any property of any event.
        AssertNoUnsafeValue(factory.Sink.All());
    }

    [Theory]
    [InlineData("query")]
    [InlineData("user-agent")]
    [InlineData("referer")]
    [InlineData("correlation-id")]
    public async Task Request_values_that_are_not_logged_stay_out_of_the_log(string row)
    {
        using var factory = new LoggingFactory();
        var marker = "NOTLOGGED-" + Hex8();
        var path = "/api/v1/t2-" + Hex8();
        var id = NewCorrelationId();
        var forged = "abc" + CrLf + marker;

        LogEvent requestLog;
        switch (row)
        {
            case "query":
                await SendAsync(factory, HttpMethods.Get, path, id, request => request.QueryString = new QueryString("?q=%0d%0a" + marker));
                requestLog = await factory.Sink.SingleRequestLogAsync(id);
                break;
            case "user-agent":
                await SendAsync(factory, HttpMethods.Get, path, id, request => request.Headers.UserAgent = forged);
                requestLog = await factory.Sink.SingleRequestLogAsync(id);
                break;
            case "referer":
                await SendAsync(factory, HttpMethods.Get, path, id, request => request.Headers.Referer = forged);
                requestLog = await factory.Sink.SingleRequestLogAsync(id);
                break;
            case "correlation-id":
                await SendAsync(factory, HttpMethods.Get, path, forged);
                requestLog = await factory.Sink.SingleRequestLogForPathAsync(path);
                var correlationId = Text(requestLog, "CorrelationId");
                Assert.True(ThirtyTwoHex().IsMatch(correlationId), "The forged correlation id was used: " + Visible(correlationId));
                break;
            default:
                throw new ArgumentOutOfRangeException(nameof(row), row, "Unknown row.");
        }

        Assert.Equal(path, Text(requestLog, "RequestPath"));
        var leaks = factory.Sink.All()
            .SelectMany(e => Strings(e).Append((Path: "message", Text: e.RenderMessage())))
            .Where(s => s.Text.Contains(marker, StringComparison.Ordinal))
            .Select(s => s.Path + " = " + Visible(s.Text))
            .ToList();
        Assert.True(leaks.Count == 0, "A value that is not logged reached the log: " + string.Join("; ", leaks));
    }

    [Fact]
    public async Task Values_and_scopes_logged_through_ILogger_are_escaped()
    {
        using var factory = new LoggingFactory();
        var marker = "FAKE-" + Hex8();
        var logger = factory.Services.GetRequiredService<ILoggerFactory>().CreateLogger(LoggerCategory);

        using (logger.BeginScope(new Dictionary<string, object> { ["ForgedScope"] = "s\r\n" + marker }))
        {
            logger.LogWarning("Forged {Value} {Items} {Letter}", "v\r\nFAKE\u001b[31m\u2028\u202e", new[] { "i\nFAKE" }, '\n');
        }

        var forged = await factory.Sink.WaitForAsync(
            e => Has(e, "Value", "FAKE") && Has(e, "ForgedScope", marker),
            "no forged event for " + marker);

        AssertScalarString("v\\r\\nFAKE\\u001B[31m\\u2028\\u202E", forged.Properties["Value"], "Value");
        var items = Assert.IsType<SequenceValue>(forged.Properties["Items"]);
        AssertScalarString("i\\nFAKE", Assert.Single(items.Elements), "Items[0]");
        AssertScalarString("s\\r\\n" + marker, forged.Properties["ForgedScope"], "ForgedScope");
        var letter = Assert.IsType<ScalarValue>(forged.Properties["Letter"]);
        var letterText = Assert.IsType<string>(letter.Value);
        Assert.Equal("\\n", letterText);
    }

    [Fact]
    public async Task The_framework_request_starting_event_is_escaped_too()
    {
        // Its own host, with hosting's Information events turned on. Never the host
        // the other tests use, so the shipped Warning override still holds there.
        using var factory = new HostingLoggingFactory();
        var pathMarker = "FAKE-LINE-" + Hex8();
        var methodMarker = "FAKE-LINE-" + Hex8();

        await SendAsync(factory, HttpMethods.Get, "/api/v1/x" + CrLf + pathMarker, NewCorrelationId());
        await SendAsync(factory, HttpMethods.Get + CrLf + methodMarker, "/api/v1/x", NewCorrelationId());

        var pathEvent = await factory.Sink.WaitForAsync(e => IsRequestStarting(e) && Has(e, "Path", pathMarker), "no Request starting event for " + pathMarker);
        var methodEvent = await factory.Sink.WaitForAsync(e => IsRequestStarting(e) && Has(e, "Method", methodMarker), "no Request starting event for " + methodMarker);
        output.WriteLine("Request starting, decoded-path probe, captured Path = " + Visible(Text(pathEvent, "Path")));
        output.WriteLine("Request starting, method probe, captured Method = " + Visible(Text(methodEvent, "Method")));

        AssertOneConsoleLine(pathEvent);
        AssertOneConsoleLine(methodEvent);
        AssertNoUnsafeValue(factory.Sink.All());
    }

    [Fact]
    public async Task A_scope_key_from_the_request_is_escaped()
    {
        using var factory = new LoggingFactory();
        var marker = Hex8();
        var logger = factory.Services.GetRequiredService<ILoggerFactory>().CreateLogger(LoggerCategory);

        using (logger.BeginScope(new Dictionary<string, object> { ["k" + CrLf + "FAKE-" + marker] = "v" }))
        {
            logger.LogWarning("Scoped {Marker}", marker);
        }

        var scoped = await factory.Sink.WaitForAsync(
            e => e.MessageTemplate.Text == "Scoped {Marker}" && Text(e, "Marker") == marker,
            "no scoped event for " + marker);

        var unsafeNames = scoped.Properties.Keys.Where(name => name.Any(IsUnsafe)).Select(Visible).ToList();
        Assert.True(unsafeNames.Count == 0, "Raw unsafe characters in property names: " + string.Join("; ", unsafeNames));
        var escapedName = "k\\r\\nFAKE-" + marker;
        Assert.True(
            scoped.Properties.TryGetValue(escapedName, out var value) && value is ScalarValue { Value: "v" },
            "No property named " + escapedName + " holding \"v\"; names: " + string.Join(", ", scoped.Properties.Keys.Select(Visible)));
    }

    private static bool IsRequestStarting(LogEvent e) =>
        Text(e, "SourceContext") == "Microsoft.AspNetCore.Hosting.Diagnostics"
        && e.MessageTemplate.Text.StartsWith("Request starting", StringComparison.Ordinal);

    /// <summary>The test's own rule, independent of the escaper: a control, a line or paragraph separator, or a bidirectional formatting character.</summary>
    private static bool IsUnsafe(char c) =>
        char.IsControl(c)
        || c is '\u2028' or '\u2029' or '\u061C' or '\u200E' or '\u200F'
        || c is >= '\u202A' and <= '\u202E'
        || c is >= '\u2066' and <= '\u2069';

    /// <summary>A printable form for failure messages: each unsafe character as &lt;U+XXXX&gt;.</summary>
    private static string Visible(string text)
    {
        var builder = new StringBuilder(text.Length);
        foreach (var c in text)
        {
            if (IsUnsafe(c))
                builder.Append("<U+").Append(((int)c).ToString("X4")).Append('>');
            else
                builder.Append(c);
        }

        return builder.ToString();
    }

    private static void AssertOneConsoleLine(LogEvent logEvent)
    {
        using var writer = new StringWriter();
        new MessageTemplateTextFormatter(LogFormat.ConsoleTemplate).Format(logEvent, writer);
        var line = writer.ToString();
        Assert.True(line.EndsWith(Environment.NewLine, StringComparison.Ordinal), "The console line does not end with a newline: " + Visible(line));
        var body = line[..^Environment.NewLine.Length];
        Assert.True(!body.Any(IsUnsafe), "The console line is split or reordered: " + Visible(line));
    }

    private static void AssertNoUnsafeValue(IEnumerable<LogEvent> events)
    {
        var found = events
            .SelectMany(e => Strings(e).Select(s => (Template: e.MessageTemplate.Text, s.Path, s.Text)))
            .Where(item => item.Text.Any(IsUnsafe))
            .Select(item => item.Path + " in \"" + item.Template + "\" = " + Visible(item.Text))
            .ToList();
        Assert.True(found.Count == 0, "Raw unsafe characters in logged values: " + string.Join("; ", found));
    }

    private static void AssertScalarString(string expected, LogEventPropertyValue value, string name)
    {
        var scalar = Assert.IsType<ScalarValue>(value);
        var text = scalar.Value as string;
        Assert.True(string.Equals(expected, text, StringComparison.Ordinal), name + " is " + Visible(scalar.Value?.ToString() ?? "(null)") + " (" + (scalar.Value?.GetType().Name ?? "null") + "), expected " + expected);
    }

    /// <summary>Every string an event's properties hold, with its path: strings, chars and Uris, inside structures, sequences and dictionaries (keys too).</summary>
    private static IEnumerable<(string Path, string Text)> Strings(LogEvent logEvent) =>
        logEvent.Properties.SelectMany(property => Strings(property.Value, property.Key));

    private static IEnumerable<(string Path, string Text)> Strings(LogEventPropertyValue value, string path)
    {
        switch (value)
        {
            case ScalarValue { Value: string text }:
                yield return (path, text);
                break;
            case ScalarValue { Value: char letter }:
                yield return (path, letter.ToString());
                break;
            case ScalarValue { Value: Uri uri }:
                yield return (path, uri.ToString());
                break;
            case SequenceValue sequence:
                for (var index = 0; index < sequence.Elements.Count; index++)
                {
                    foreach (var item in Strings(sequence.Elements[index], path + "[" + index + "]"))
                        yield return item;
                }

                break;
            case StructureValue structure:
                foreach (var property in structure.Properties)
                {
                    foreach (var item in Strings(property.Value, path + "." + property.Name))
                        yield return item;
                }

                break;
            case DictionaryValue dictionary:
                foreach (var entry in dictionary.Elements)
                {
                    foreach (var item in Strings(entry.Key, path + "{key}"))
                        yield return item;
                    foreach (var item in Strings(entry.Value, path + "{value}"))
                        yield return item;
                }

                break;
        }
    }

    private static string Text(LogEvent logEvent, string property) =>
        logEvent.Properties.TryGetValue(property, out var value) && value is ScalarValue scalar
            ? scalar.Value?.ToString() ?? ""
            : "";

    private static bool Has(LogEvent logEvent, string property, string part) =>
        Text(logEvent, property).Contains(part, StringComparison.Ordinal);

    private static string Hex8() => Guid.NewGuid().ToString("N")[..8];

    private static string NewCorrelationId() => Guid.NewGuid().ToString("N");

    private static async Task<Answer> GetAsync(HttpClient client, string path, string correlationId)
    {
        using var request = new HttpRequestMessage(HttpMethod.Get, path);
        request.Headers.Add(CorrelationIdMiddleware.HeaderName, correlationId);
        using var response = await client.SendAsync(request);
        var body = await response.Content.ReadAsStringAsync();
        return new Answer((int)response.StatusCode, response.Content.Headers.ContentType?.ToString(), ProblemCode(body));
    }

    private static async Task<Answer> SendAsync(LoggingFactory factory, string method, string path, string correlationId, Action<HttpRequest>? configure = null)
    {
        var context = await factory.Server.SendAsync(ctx =>
        {
            ctx.Request.Method = method;
            ctx.Request.Path = path;
            ctx.Request.Headers[CorrelationIdMiddleware.HeaderName] = correlationId;
            configure?.Invoke(ctx.Request);
        });
        var body = await new StreamReader(context.Response.Body).ReadToEndAsync();
        return new Answer(context.Response.StatusCode, context.Response.ContentType, ProblemCode(body));
    }

    private static string? ProblemCode(string body)
    {
        if (string.IsNullOrEmpty(body))
            return null;
        try
        {
            using var document = JsonDocument.Parse(body);
            return document.RootElement.ValueKind == JsonValueKind.Object && document.RootElement.TryGetProperty("code", out var code)
                ? code.ToString()
                : "(no code)";
        }
        catch (JsonException)
        {
            return "(not json)";
        }
    }

    [GeneratedRegex("^[0-9a-f]{32}$")]
    private static partial Regex ThirtyTwoHex();

    private sealed record Answer(int Status, string? ContentType, string? Code);

    private class LoggingFactory : PublicApiFactory
    {
        public CollectingSink Sink { get; } = new();

        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            base.ConfigureWebHost(builder);
            builder.ConfigureTestServices(services => services.AddSingleton<ILogEventSink>(Sink));
        }
    }

    /// <summary>Hosting's own events at Information, so "Request starting" is written.</summary>
    private sealed class HostingLoggingFactory : LoggingFactory
    {
        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            base.ConfigureWebHost(builder);
            builder.UseSetting("Serilog:MinimumLevel:Override:Microsoft.AspNetCore.Hosting", "Information");
        }
    }

    /// <summary>Keeps the LogEvent objects themselves, so the tests read property values and render them through the real template.</summary>
    private sealed class CollectingSink : ILogEventSink
    {
        private readonly ConcurrentQueue<LogEvent> _events = new();

        public void Emit(LogEvent logEvent) => _events.Enqueue(logEvent);

        public List<LogEvent> All() => _events.ToList();

        public List<LogEvent> EventsFor(string correlationId) =>
            _events.Where(e => Text(e, "CorrelationId") == correlationId).ToList();

        /// <summary>Waits for the request's own request-log event, then requires exactly one.</summary>
        public async Task<LogEvent> SingleRequestLogAsync(string correlationId)
        {
            await WaitForAsync(e => IsRequestLog(e) && Text(e, "CorrelationId") == correlationId, "no request-log event for " + correlationId);
            var events = _events.Where(e => IsRequestLog(e) && Text(e, "CorrelationId") == correlationId).ToList();
            Assert.True(events.Count == 1, "Expected one request-log event for " + correlationId + ", found " + events.Count);
            return events[0];
        }

        /// <summary>The same, chosen by the request's own unique path.</summary>
        public async Task<LogEvent> SingleRequestLogForPathAsync(string path)
        {
            await WaitForAsync(e => IsRequestLog(e) && Text(e, "RequestPath") == path, "no request-log event for " + path);
            var events = _events.Where(e => IsRequestLog(e) && Text(e, "RequestPath") == path).ToList();
            Assert.True(events.Count == 1, "Expected one request-log event for " + path + ", found " + events.Count);
            return events[0];
        }

        /// <summary>Waits up to 5 s for a matching event; fails, never passes, when none comes.</summary>
        public async Task<LogEvent> WaitForAsync(Func<LogEvent, bool> match, string missing)
        {
            var clock = Stopwatch.StartNew();
            while (clock.Elapsed < Wait)
            {
                var found = _events.FirstOrDefault(match);
                if (found is not null)
                    return found;
                await Task.Delay(TimeSpan.FromMilliseconds(10));
            }

            var last = _events.FirstOrDefault(match);
            Assert.True(last is not null, missing);
            return last!;
        }

        private static bool IsRequestLog(LogEvent e) =>
            string.Equals(e.MessageTemplate.Text, LogFormat.RequestTemplate, StringComparison.Ordinal);
    }
}
