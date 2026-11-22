namespace DigitalHub.PublicApi.Infrastructure;

/// <summary>
/// The two Serilog templates, in one place so the tests render a captured event
/// through the real console template rather than a copy that could drift
/// (log-forging-f4). ConsoleTemplate is the console sink's output template, and
/// RequestTemplate is the request logger's one line per request (A-13).
/// </summary>
public static class LogFormat
{
    public const string ConsoleTemplate = "[{Timestamp:O} {Level:u3}] {CorrelationId} {Message:lj}{NewLine}{Exception}";
    public const string RequestTemplate = "HTTP {RequestMethod} {RequestPath} responded {StatusCode} in {Elapsed:0.0000} ms";
}
