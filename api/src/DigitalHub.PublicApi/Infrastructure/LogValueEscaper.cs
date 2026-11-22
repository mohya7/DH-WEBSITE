using System.Globalization;
using System.Text;
using Serilog.Core;
using Serilog.Events;

namespace DigitalHub.PublicApi.Infrastructure;

/// <summary>
/// log-forging-f4 (ISO-2 finding F4, CWE-117; A-13, one log line per request):
/// a CR LF sent as %0d%0a in the path is decoded by Kestrel, and the console
/// template writes strings literally, so a request could forge a log line. This
/// enricher runs before every sink and turns each unsafe character in every
/// string, char and Uri property value into a visible escape: CR, LF and tab
/// as backslash r, n and t; every other control character (C0, DEL, C1), the
/// line and paragraph separators U+2028 and U+2029, and the bidirectional
/// formatting characters (U+061C, U+200E, U+200F, U+202A to U+202E, U+2066 to
/// U+2069) as backslash u and four upper-case hex digits. It escapes rather
/// than strips, so the operator still sees what was sent. Every other
/// character is kept, ZWJ and ZWNJ included. It recurses into structures,
/// sequences and dictionaries (keys too), and escapes property names as well
/// (test-report F3, a scope key taken from the request). A value with nothing
/// to escape is kept as the same instance, so normal events are not changed.
/// EscapeKeepingLineBreaks is the console sink's pass over a whole rendered
/// line (test-report F2).
/// </summary>
public sealed class LogValueEscaper : ILogEventEnricher
{
    public void Enrich(LogEvent logEvent, ILogEventPropertyFactory propertyFactory)
    {
        List<(string Name, LogEventProperty Property)>? changed = null;
        foreach (var property in logEvent.Properties)
        {
            var name = Escape(property.Key);
            var escaped = EscapeValue(property.Value);
            if (!ReferenceEquals(name, property.Key) || !ReferenceEquals(escaped, property.Value))
                (changed ??= []).Add((property.Key, new LogEventProperty(name, escaped)));
        }

        if (changed is null)
            return;
        foreach (var (name, property) in changed)
        {
            if (!string.Equals(name, property.Name, StringComparison.Ordinal))
                logEvent.RemovePropertyIfPresent(name);
            logEvent.AddOrUpdateProperty(property);
        }
    }

    /// <summary>The value with each unsafe character escaped; the same instance when there is none.</summary>
    public static string Escape(string value) => Escape(value, keepLineBreaks: false);

    /// <summary>
    /// The same, but a CR LF pair and a lone LF are kept as they are, so a rendered
    /// line keeps its own line ends and an exception's stack-trace lines. A CR that
    /// no LF follows is escaped, so it cannot return the cursor and overwrite a line.
    /// </summary>
    public static string EscapeKeepingLineBreaks(string value) => Escape(value, keepLineBreaks: true);

    private static string Escape(string value, bool keepLineBreaks)
    {
        var first = -1;
        for (var index = 0; index < value.Length; index++)
        {
            if (MustEscape(value, index, keepLineBreaks))
            {
                first = index;
                break;
            }
        }

        if (first < 0)
            return value;

        var builder = new StringBuilder(value.Length + 16);
        builder.Append(value, 0, first);
        for (var index = first; index < value.Length; index++)
        {
            var character = value[index];
            if (!MustEscape(value, index, keepLineBreaks))
            {
                builder.Append(character);
                continue;
            }

            switch (character)
            {
                case '\r':
                    builder.Append("\\r");
                    break;
                case '\n':
                    builder.Append("\\n");
                    break;
                case '\t':
                    builder.Append("\\t");
                    break;
                default:
                    builder.Append("\\u").Append(((int)character).ToString("X4", CultureInfo.InvariantCulture));
                    break;
            }
        }

        return builder.ToString();
    }

    private static bool MustEscape(string value, int index, bool keepLineBreaks)
    {
        var character = value[index];
        if (!IsUnsafe(character))
            return false;
        if (!keepLineBreaks)
            return true;
        if (character == '\n')
            return false;
        return !(character == '\r' && index + 1 < value.Length && value[index + 1] == '\n');
    }

    private static bool IsUnsafe(char character) =>
        char.IsControl(character)
        || (int)character is 0x2028 or 0x2029 or 0x061C or 0x200E or 0x200F
            or (>= 0x202A and <= 0x202E)
            or (>= 0x2066 and <= 0x2069);

    private static LogEventPropertyValue EscapeValue(LogEventPropertyValue value) => value switch
    {
        ScalarValue scalar => EscapeScalar(scalar),
        SequenceValue sequence => EscapeSequence(sequence),
        StructureValue structure => EscapeStructure(structure),
        DictionaryValue dictionary => EscapeDictionary(dictionary),
        _ => value,
    };

    private static ScalarValue EscapeScalar(ScalarValue scalar)
    {
        switch (scalar.Value)
        {
            case string text:
            {
                var escaped = Escape(text);
                return ReferenceEquals(escaped, text) ? scalar : new ScalarValue(escaped);
            }
            case char character:
                return IsUnsafe(character) ? new ScalarValue(Escape(character.ToString())) : scalar;
            case Uri uri:
            {
                // Checked as sinks render it; replaced by the escaped text only when unsafe.
                var rendered = uri.ToString();
                var escaped = Escape(rendered);
                return ReferenceEquals(escaped, rendered) ? scalar : new ScalarValue(escaped);
            }
            default:
                return scalar;
        }
    }

    private static LogEventPropertyValue EscapeSequence(SequenceValue sequence)
    {
        List<LogEventPropertyValue>? elements = null;
        for (var index = 0; index < sequence.Elements.Count; index++)
        {
            var element = sequence.Elements[index];
            var escaped = EscapeValue(element);
            if (elements is null && !ReferenceEquals(escaped, element))
                elements = [.. sequence.Elements.Take(index)];
            elements?.Add(escaped);
        }

        return elements is null ? sequence : new SequenceValue(elements);
    }

    private static LogEventPropertyValue EscapeStructure(StructureValue structure)
    {
        List<LogEventProperty>? properties = null;
        for (var index = 0; index < structure.Properties.Count; index++)
        {
            var property = structure.Properties[index];
            var name = Escape(property.Name);
            var escaped = EscapeValue(property.Value);
            var same = ReferenceEquals(name, property.Name) && ReferenceEquals(escaped, property.Value);
            if (properties is null && !same)
                properties = [.. structure.Properties.Take(index)];
            properties?.Add(same ? property : new LogEventProperty(name, escaped));
        }

        return properties is null ? structure : new StructureValue(properties, structure.TypeTag);
    }

    private static LogEventPropertyValue EscapeDictionary(DictionaryValue dictionary)
    {
        var changed = false;
        var elements = new List<KeyValuePair<ScalarValue, LogEventPropertyValue>>(dictionary.Elements.Count);
        foreach (var element in dictionary.Elements)
        {
            var key = EscapeScalar(element.Key);
            var value = EscapeValue(element.Value);
            changed |= !ReferenceEquals(key, element.Key) || !ReferenceEquals(value, element.Value);
            elements.Add(new KeyValuePair<ScalarValue, LogEventPropertyValue>(key, value));
        }

        return changed ? new DictionaryValue(elements) : dictionary;
    }
}
