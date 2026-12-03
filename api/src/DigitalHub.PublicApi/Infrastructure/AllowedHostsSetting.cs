using System.Net;

namespace DigitalHub.PublicApi.Infrastructure;

/// <summary>
/// The exact-host rule for <c>AllowedHosts</c>, checked once at startup. ISO-5 set it
/// for the public forms API; ISO-4 moved it here unchanged so the admin API uses the
/// same rule. Each API has a copy of this file, identical but for the namespace line,
/// and InfrastructureParityTests fails if they drift.
///
/// Strict in every environment except Development and Testing, including
/// Production, Staging, a misspelling such as "Prod", and an unset environment:
/// <c>AllowedHosts</c> must be set, and every ";"-separated entry must be
/// non-blank, have no surrounding spaces, contain no "*", and not be one of the
/// framework's other any-host forms: host filtering treats "*", "[::]" and "0.0.0.0"
/// as allowing every host (HostFilteringMiddleware), so any entry that is, or
/// normalises to, an unspecified address is refused too. There is no default: the
/// value is given at deploy (docs/security-deployment.md). Messages name the key,
/// never the value.
/// </summary>
public static class AllowedHostsSetting
{
    public const string Key = "AllowedHosts";

    public static bool IsStrict(IHostEnvironment environment) =>
        !environment.IsDevelopment() && !environment.IsEnvironment("Testing");

    public static void Check(IConfiguration configuration, IHostEnvironment environment)
    {
        if (IsStrict(environment))
            Check(configuration[Key]);
    }

    public static void Check(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
            throw new InvalidOperationException(Key + " is not configured. Set the exact host this API receives behind the proxy.");

        foreach (var entry in value.Split(';'))
        {
            if (string.IsNullOrWhiteSpace(entry) || entry.Contains('*', StringComparison.Ordinal))
                throw new InvalidOperationException(Key + " must list exact hosts: no blank entry and no \"*\".");
            if (entry.Trim() != entry)
                throw new InvalidOperationException(Key + " must list exact hosts with no spaces around an entry.");
            if (IsAnyHost(entry))
                throw new InvalidOperationException(Key + " must list exact hosts: \"0.0.0.0\", \"[::]\" and other unspecified addresses allow every host.");
        }
    }

    /// <summary>
    /// Whether host filtering would read the entry as "any host". The framework
    /// normalises each entry with HostString.ToUriComponent and then treats "*",
    /// "[::]" and "0.0.0.0" as top-level wildcards. This also refuses any spelling
    /// of an unspecified address (such as "::" or "[0:0:0:0:0:0:0:0]"), and an entry
    /// it cannot normalise (fail closed).
    /// </summary>
    private static bool IsAnyHost(string entry)
    {
        string normalized;
        string host;
        try
        {
            var hostString = new HostString(entry);
            normalized = hostString.ToUriComponent();
            host = hostString.Host;
        }
        catch (Exception exception) when (exception is ArgumentException or FormatException)
        {
            return true;
        }

        if (normalized is "*" or "[::]" or "0.0.0.0")
            return true;

        foreach (var candidate in new[] { entry, normalized, host })
        {
            if (IPAddress.TryParse(candidate.Trim('[', ']'), out var address)
                && (address.Equals(IPAddress.Any) || address.Equals(IPAddress.IPv6Any)))
                return true;
        }

        return false;
    }
}
