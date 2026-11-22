using System.Text;
using Serilog.Core;
using Serilog.Events;
using Serilog.Formatting;
using Serilog.Formatting.Display;

namespace DigitalHub.PublicApi.Infrastructure;

/// <summary>
/// The operator's console log (log-forging-f4, test-report F1 and F2; A-13). Each
/// event is rendered through LogFormat.ConsoleTemplate and written to the given
/// stream as bytes, one event at a time under a lock, flushed after each event.
/// ForConsole is the one place that decides the encoding of those bytes. The
/// stream belongs to the caller: the sink never closes or disposes it, so the
/// process's stdout is never closed.
/// </summary>
public sealed class ConsoleLogSink : ILogEventSink
{
    private readonly Stream _stream;
    private readonly Encoding _encoding;
    private readonly ITextFormatter _formatter = new MessageTemplateTextFormatter(LogFormat.ConsoleTemplate);
    private readonly object _gate = new();

    private ConsoleLogSink(Stream stream, Encoding encoding)
    {
        _stream = stream;
        _encoding = encoding;
    }

    /// <summary>The sink for the process's console: the bytes are encoded as the console's own encoding.</summary>
    public static ConsoleLogSink ForConsole(Stream stream, Encoding consoleEncoding) => new(stream, consoleEncoding);

    public void Emit(LogEvent logEvent)
    {
        using var writer = new StringWriter();
        _formatter.Format(logEvent, writer);
        var bytes = _encoding.GetBytes(writer.ToString());
        lock (_gate)
        {
            _stream.Write(bytes, 0, bytes.Length);
            _stream.Flush();
        }
    }
}
