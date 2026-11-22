using System.Text;
using Serilog.Core;
using Serilog.Events;
using Serilog.Formatting;
using Serilog.Formatting.Display;

namespace DigitalHub.PublicApi.Infrastructure;

/// <summary>
/// The operator's console log (log-forging-f4, test-report F1 and F2; A-13). Each
/// event is rendered through LogFormat.ConsoleTemplate, passed through
/// LogValueEscaper.EscapeKeepingLineBreaks, and written to the given stream as
/// UTF-8 bytes without a byte-order mark, one event at a time under a lock,
/// flushed after each event. F1: the console's code page turned kept symbols
/// into control bytes (on code page 437, U+25D9 became LF), so the bytes are
/// UTF-8 whatever that code page is, and no non-ASCII character can become a
/// byte below 0x80. F2: the pass escapes every unsafe character left in the
/// rendered line, the exception text included, except a CR LF or LF line break.
/// The encoder writes U+FFFD for a lone surrogate rather than throwing. The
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

    /// <summary>
    /// The sink for the process's console. The console's own encoding is ignored on
    /// purpose: the bytes are always UTF-8 without a byte-order mark (F1). The
    /// parameter stays so a test can show the console's code page does not matter.
    /// </summary>
    public static ConsoleLogSink ForConsole(Stream stream, Encoding consoleEncoding) => new(stream, new UTF8Encoding(false));

    public void Emit(LogEvent logEvent)
    {
        using var writer = new StringWriter();
        _formatter.Format(logEvent, writer);
        var bytes = _encoding.GetBytes(LogValueEscaper.EscapeKeepingLineBreaks(writer.ToString()));
        lock (_gate)
        {
            _stream.Write(bytes, 0, bytes.Length);
            _stream.Flush();
        }
    }
}
