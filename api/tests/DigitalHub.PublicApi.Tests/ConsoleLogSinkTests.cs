using System.Text;
using DigitalHub.PublicApi.Infrastructure;
using Serilog;
using Xunit.Abstractions;

namespace DigitalHub.PublicApi.Tests;

/// <summary>
/// log-forging-f4, round 4 (test-report F1 and F2), T6: the bytes the console log
/// sink writes, read from a MemoryStream. F1 was a kept symbol that the console's
/// code page turns into a control byte (on code page 437, U+25D9 becomes LF), so
/// these tests check bytes, not rendered text. No process-wide state is touched:
/// not Console.SetOut and not Console.OutputEncoding. Every special character is
/// built from a code point, never typed raw.
/// </summary>
public sealed class ConsoleLogSinkTests(ITestOutputHelper output)
{
    [Theory]
    [InlineData(437)]
    [InlineData(720)]
    [InlineData(850)]
    [InlineData(864)]
    [InlineData(1252)]
    [InlineData(1256)]
    [InlineData(65001)]
    public void Console_bytes_hold_no_control_byte_on_any_code_page(int codePage)
    {
        var encoding = ConsoleEncoding(codePage);
        var symbols = KeptCharactersThatEncodeToControlBytes(encoding);
        output.WriteLine("code page " + codePage + ": S has " + symbols.Count + " characters");
        if (codePage == 437)
        {
            // Precondition: the managed encoder reproduces F1. If not, the test cannot see F1.
            Assert.True(
                symbols.Contains((char)0x25D9) && symbols.Contains((char)0x266A) && symbols.Contains((char)0x2190),
                "Precondition failed: code page 437 does not map U+25D9, U+266A and U+2190 to control bytes here, so this test cannot reproduce F1.");
        }

        var attack = symbols.Count > 0 ? new string(symbols.ToArray()) : new string([(char)0x25D9, (char)0x266A, (char)0x2190]);
        var bytes = Write(encoding, logger => logger.Information(LogFormat.RequestTemplate, "GET", "/api/v1/x" + attack + "FORGED", 404, 0.5));

        var newline = Encoding.ASCII.GetBytes(Environment.NewLine);
        Assert.True(bytes.AsSpan().EndsWith(newline), "code page " + codePage + ": the line does not end with a newline");
        var bad = FirstControlByte(bytes.AsSpan(0, bytes.Length - newline.Length));
        Assert.True(bad < 0, "code page " + codePage + ", S has " + symbols.Count + " characters: control byte 0x" + (bad < 0 ? "" : bytes[bad].ToString("X2")) + " at offset " + bad + " of " + bytes.Length);
    }

    [Fact]
    public void Arabic_in_the_path_is_written_as_readable_UTF8()
    {
        var arabic = new string([(char)0x0645, (char)0x0631, (char)0x062D, (char)0x0628, (char)0x0627]);
        var bytes = Write(ConsoleEncoding(437), logger => logger.Information(LogFormat.RequestTemplate, "GET", "/ar/" + arabic, 404, 0.5));

        var text = new UTF8Encoding(false, true).GetString(bytes);
        Assert.True(text.Contains("/ar/" + arabic, StringComparison.Ordinal), "The Arabic path is not in the UTF-8 text: " + Hex(bytes));
    }

    [Fact]
    public void Exception_text_keeps_its_line_breaks_and_escapes_other_controls()
    {
        var exception = Thrown("a" + (char)0x1B + "b" + (char)0x0B + "c");
        var bytes = Write(new UTF8Encoding(false), logger => logger.Error(exception, "Failed"));

        var escapeAt = Array.FindIndex(bytes, b => b is 0x1B or 0x0B);
        Assert.True(escapeAt < 0, "Raw control byte 0x" + (escapeAt < 0 ? "" : bytes[escapeAt].ToString("X2")) + " at offset " + escapeAt);
        var text = Encoding.UTF8.GetString(bytes);
        Assert.Contains("a\\u001Bb\\u000Bc", text, StringComparison.Ordinal);
        var lines = text.Split(Environment.NewLine);
        Assert.True(lines.Length >= 3, "Expected the message line and stack-trace lines, found " + lines.Length + " parts");
        Assert.Contains(lines, line => line.StartsWith("   at ", StringComparison.Ordinal));
    }

    [Fact]
    public void A_lone_carriage_return_in_exception_text_is_escaped()
    {
        var exception = Thrown("a" + (char)0x0D + "OVERWRITE");
        var bytes = Write(new UTF8Encoding(false), logger => logger.Error(exception, "Failed"));

        for (var index = 0; index < bytes.Length; index++)
        {
            if (bytes[index] == 0x0D)
                Assert.True(index + 1 < bytes.Length && bytes[index + 1] == 0x0A, "A CR not followed by LF at offset " + index + " of " + bytes.Length);
        }

        Assert.Contains("a\\rOVERWRITE", Encoding.UTF8.GetString(bytes), StringComparison.Ordinal);
    }

    [Fact]
    public void Each_event_is_one_line_with_no_byte_order_mark()
    {
        var bytes = Write(new UTF8Encoding(false), logger =>
        {
            logger.Information("One {Number}", 1);
            logger.Information("Two {Number}", 2);
        });

        Assert.False(bytes.Length >= 3 && bytes[0] == 0xEF && bytes[1] == 0xBB && bytes[2] == 0xBF, "The output starts with a byte-order mark");
        var text = Encoding.UTF8.GetString(bytes);
        Assert.Equal(2, text.Split(Environment.NewLine).Length - 1);
        Assert.EndsWith(Environment.NewLine, text, StringComparison.Ordinal);
    }

    [Fact]
    public void Concurrent_events_do_not_interleave()
    {
        var bytes = Write(new UTF8Encoding(false), logger =>
            Parallel.For(0, 8, new ParallelOptions { MaxDegreeOfParallelism = 8 }, thread =>
            {
                for (var index = 0; index < 200; index++)
                    logger.Information("Event {Thread} {Index} with some text to make the line longer", thread, index);
            }));

        var lines = Encoding.UTF8.GetString(bytes).Split(Environment.NewLine);
        Assert.Equal(string.Empty, lines[^1]);
        var events = lines[..^1];
        Assert.Equal(1600, events.Length);
        Assert.All(events, line => Assert.StartsWith("[", line, StringComparison.Ordinal));
    }

    /// <summary>The bytes the sink writes for what the action logs, through a logger set up as Program.cs sets it up.</summary>
    private static byte[] Write(Encoding consoleEncoding, Action<Serilog.ILogger> log)
    {
        using var stream = new MemoryStream();
        using (var logger = new LoggerConfiguration()
            .Enrich.With<LogValueEscaper>()
            .WriteTo.Sink(ConsoleLogSink.ForConsole(stream, consoleEncoding))
            .CreateLogger())
        {
            log(logger);
        }

        return stream.ToArray();
    }

    /// <summary>A code page's encoding, from the in-box provider without registering it; 65001 is UTF-8 without a BOM.</summary>
    private static Encoding ConsoleEncoding(int codePage) =>
        codePage == 65001
            ? new UTF8Encoding(false)
            : CodePagesEncodingProvider.Instance.GetEncoding(codePage) ?? throw new InvalidOperationException("No encoding for code page " + codePage);

    /// <summary>S: every BMP character (surrogates excepted) the escaper keeps but that encodes, alone, to a byte 0x00 to 0x1F or 0x7F.</summary>
    private static List<char> KeptCharactersThatEncodeToControlBytes(Encoding encoding)
    {
        var found = new List<char>();
        var one = new char[1];
        for (var code = 1; code <= 0xFFFF; code++)
        {
            var c = (char)code;
            if (char.IsSurrogate(c) || IsUnsafe(c))
                continue;
            one[0] = c;
            if (FirstControlByte(encoding.GetBytes(one)) >= 0)
                found.Add(c);
        }

        return found;
    }

    private static int FirstControlByte(ReadOnlySpan<byte> bytes)
    {
        for (var index = 0; index < bytes.Length; index++)
        {
            if (bytes[index] < 0x20 || bytes[index] == 0x7F)
                return index;
        }

        return -1;
    }

    /// <summary>The test's own rule, independent of the escaper.</summary>
    private static bool IsUnsafe(char c) =>
        char.IsControl(c)
        || (int)c is 0x2028 or 0x2029 or 0x061C or 0x200E or 0x200F
            or (>= 0x202A and <= 0x202E)
            or (>= 0x2066 and <= 0x2069);

    private static Exception Thrown(string message)
    {
        try
        {
            throw new InvalidOperationException(message);
        }
        catch (InvalidOperationException exception)
        {
            return exception;
        }
    }

    private static string Hex(byte[] bytes) => Convert.ToHexString(bytes.AsSpan(0, Math.Min(bytes.Length, 400)));
}
