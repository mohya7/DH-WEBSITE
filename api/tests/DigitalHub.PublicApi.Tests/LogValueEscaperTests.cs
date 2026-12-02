using DigitalHub.PublicApi.Infrastructure;
using Serilog.Events;
using Serilog.Parsing;

namespace DigitalHub.PublicApi.Tests;

/// <summary>
/// log-forging-f4: unit tests of the public copy of LogValueEscaper (T4). The
/// admin copy is held to the same text by InfrastructureParityTests. Inputs are
/// built from hex code points in the test, never typed as raw characters, and
/// the expected values are the literal escape text.
/// </summary>
public sealed class LogValueEscaperTests
{
    [Theory]
    // Label, hex code points put before the text, the text, the expected output (null: unchanged).
    [InlineData("path", "", "/api/v1/public/contact", null)]
    [InlineData("letters", "", "café/ü/中/مرحبا", null)]
    [InlineData("backslash", "", "a\\b", null)]
    [InlineData("crlf", "000D 000A", "", "\\r\\n")]
    [InlineData("tab", "0009", "", "\\t")]
    [InlineData("nul", "0000", "", "\\u0000")]
    [InlineData("ansi-escape", "001B", "[31m", "\\u001B[31m")]
    [InlineData("del", "007F", "", "\\u007F")]
    [InlineData("nel", "0085", "", "\\u0085")]
    [InlineData("separators", "2028 2029", "", "\\u2028\\u2029")]
    [InlineData("right-to-left-override", "202E", "", "\\u202E")]
    [InlineData("isolates", "2066 2069", "", "\\u2066\\u2069")]
    [InlineData("marks", "061C 200E 200F", "", "\\u061C\\u200E\\u200F")]
    [InlineData("zwnj-zwj", "200C 200D", "", null)]
    public void Escape_turns_unsafe_characters_into_visible_escapes(string label, string codePoints, string text, string? expected)
    {
        var input = FromHex(codePoints) + text;

        Assert.True(string.Equals(expected ?? input, LogValueEscaper.Escape(input), StringComparison.Ordinal), label);
    }

    [Fact]
    public void Escape_returns_the_same_string_when_nothing_changes()
    {
        var clean = "/api/v1/public/contact/" + Guid.NewGuid().ToString("N");

        Assert.Same(clean, LogValueEscaper.Escape(clean));
    }

    [Fact]
    public void Enrich_escapes_strings_inside_structures_sequences_and_dictionaries()
    {
        var clean = new ScalarValue("clean");
        var logEvent = Event(
            new LogEventProperty("Structure", new StructureValue([new LogEventProperty("Inner", new ScalarValue("a" + FromHex("000D 000A") + "b"))], "Thing")),
            new LogEventProperty("Sequence", new SequenceValue([new ScalarValue("ok"), new ScalarValue("c" + FromHex("000A") + "d")])),
            new LogEventProperty("Dictionary", new DictionaryValue([
                new KeyValuePair<ScalarValue, LogEventPropertyValue>(new ScalarValue("k" + FromHex("000D 000A")), new ScalarValue("v" + FromHex("000D 000A") + "w")),
            ])),
            new LogEventProperty("Clean", clean));

        new LogValueEscaper().Enrich(logEvent, null!);

        var structure = Assert.IsType<StructureValue>(logEvent.Properties["Structure"]);
        Assert.Equal("Thing", structure.TypeTag);
        Assert.Equal("a\\r\\nb", StringOf(Assert.Single(structure.Properties).Value));
        var sequence = Assert.IsType<SequenceValue>(logEvent.Properties["Sequence"]);
        Assert.Equal(new[] { "ok", "c\\nd" }, sequence.Elements.Select(StringOf));
        var dictionary = Assert.IsType<DictionaryValue>(logEvent.Properties["Dictionary"]);
        var entry = Assert.Single(dictionary.Elements);
        Assert.Equal("k\\r\\n", StringOf(entry.Key));
        Assert.Equal("v\\r\\nw", StringOf(entry.Value));
        Assert.Same(clean, logEvent.Properties["Clean"]);
    }

    [Fact]
    public void Enrich_escapes_char_and_uri_scalars()
    {
        var letter = new ScalarValue('a');
        var cleanUri = new ScalarValue(new Uri("http://x/a"));
        var logEvent = Event(
            new LogEventProperty("Newline", new ScalarValue(FromHex("000A")[0])),
            new LogEventProperty("Letter", letter),
            new LogEventProperty("Uri", new ScalarValue(new Uri("http://x/a%0D%0Ab"))),
            new LogEventProperty("CleanUri", cleanUri));

        new LogValueEscaper().Enrich(logEvent, null!);

        var newline = Assert.IsType<ScalarValue>(logEvent.Properties["Newline"]);
        Assert.Equal("\\n", Assert.IsType<string>(newline.Value));
        Assert.Same(letter, logEvent.Properties["Letter"]);
        var uri = Assert.IsType<ScalarValue>(logEvent.Properties["Uri"]);
        var rendered = uri.Value?.ToString() ?? "";
        Assert.DoesNotContain(rendered, IsUnsafe);
        Assert.Same(cleanUri, logEvent.Properties["CleanUri"]);
    }

    [Fact]
    public void Enrich_leaves_other_scalars_alone()
    {
        var number = new ScalarValue(42);
        var guid = new ScalarValue(Guid.NewGuid());
        var time = new ScalarValue(DateTimeOffset.UtcNow);
        var level = new ScalarValue(LogEventLevel.Warning);
        var logEvent = Event(
            new LogEventProperty("Number", number),
            new LogEventProperty("Guid", guid),
            new LogEventProperty("Time", time),
            new LogEventProperty("Level", level));

        new LogValueEscaper().Enrich(logEvent, null!);

        Assert.Same(number, logEvent.Properties["Number"]);
        Assert.Same(guid, logEvent.Properties["Guid"]);
        Assert.Same(time, logEvent.Properties["Time"]);
        Assert.Same(level, logEvent.Properties["Level"]);
    }

    [Theory]
    // Label, hex code points, the expected output (null: unchanged). Round 4 (test-report F2) and gate 1 R2-3.
    [InlineData("crlf", "000D 000A", null)]
    [InlineData("escape", "001B", "\\u001B")]
    [InlineData("line-separator", "2028", "\\u2028")]
    [InlineData("lone-cr", "000D", "\\r")]
    [InlineData("lone-lf", "000A", null)]
    public void Escape_keeping_line_breaks_escapes_all_but_CR_and_LF(string label, string codePoints, string? expected)
    {
        var input = FromHex(codePoints);

        Assert.True(string.Equals(expected ?? input, LogValueEscaper.EscapeKeepingLineBreaks(input), StringComparison.Ordinal), label);
    }

    [Fact]
    public void Enrich_escapes_property_names()
    {
        var forged = "k" + FromHex("000D 000A") + "FAKE";
        var clean = new LogEventProperty("Clean", new ScalarValue("c"));
        var logEvent = Event(
            new LogEventProperty(forged, new ScalarValue("v")),
            new LogEventProperty("Structure", new StructureValue([new LogEventProperty("s" + FromHex("000A") + "x", new ScalarValue("w"))])),
            clean);

        new LogValueEscaper().Enrich(logEvent, null!);

        Assert.False(logEvent.Properties.ContainsKey(forged));
        Assert.Equal("v", StringOf(logEvent.Properties["k\\r\\nFAKE"]));
        var structure = Assert.IsType<StructureValue>(logEvent.Properties["Structure"]);
        var inner = Assert.Single(structure.Properties);
        Assert.Equal("s\\nx", inner.Name);
        Assert.Equal("w", StringOf(inner.Value));
        Assert.Same(clean.Value, logEvent.Properties["Clean"]);
    }

    /// <summary>Space-separated hex code points, such as "000D 000A", as characters.</summary>
    private static string FromHex(string codePoints) =>
        string.Concat(codePoints
            .Split(' ', StringSplitOptions.RemoveEmptyEntries)
            .Select(hex => (char)Convert.ToInt32(hex, 16)));

    /// <summary>The test's own rule, independent of the escaper.</summary>
    private static bool IsUnsafe(char c) =>
        char.IsControl(c)
        || (int)c is 0x2028 or 0x2029 or 0x061C or 0x200E or 0x200F
            or (>= 0x202A and <= 0x202E)
            or (>= 0x2066 and <= 0x2069);

    private static string? StringOf(LogEventPropertyValue value) =>
        Assert.IsType<ScalarValue>(value).Value as string;

    private static LogEvent Event(params LogEventProperty[] properties) =>
        new(DateTimeOffset.UtcNow, LogEventLevel.Information, null, new MessageTemplateParser().Parse("test"), properties);
}
