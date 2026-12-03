using System.Net;

namespace DigitalHub.PublicApi.Infrastructure;

/// <summary>
/// ISO-5 (owner, 22 November 2026: "Set them in ISO-5"): the public forms API's host
/// and proxy settings, checked once at startup. The single call,
/// <see cref="KnownProxies"/>, checks both <c>AllowedHosts</c> and
/// <c>ForwardedHeaders:KnownProxies</c>, and returns the proxies to trust.
///
/// Strict in every environment except Development and Testing, including
/// Production, Staging, a misspelling such as "Prod", and an unset environment:
/// <list type="bullet">
/// <item><c>AllowedHosts</c> must be set, and every ";"-separated entry must be
/// non-blank, have no surrounding spaces, contain no "*", and not be one of the
/// framework's other any-host forms: host filtering treats "*", "[::]" and "0.0.0.0"
/// as allowing every host (HostFilteringMiddleware), so any entry that is, or
/// normalises to, an unspecified address is refused too.</item>
/// <item><c>ForwardedHeaders:KnownProxies</c> needs at least one entry, and every
/// entry must be an IP address written in its canonical form: the parsed address,
/// printed again, must equal the entry.</item>
/// </list>
/// There is no default for either: the values are given at deploy
/// (docs/security-deployment.md). In Development and Testing the behaviour is the
/// one from before ISO-5: no host check here, and an entry that is not an address is
/// skipped. Messages name the key, never the value. The AllowedHosts rule itself
/// is in <see cref="AllowedHostsSetting"/>, shared with the admin API (ISO-4).
/// </summary>
public static class DeploymentSettings
{
    public const string AllowedHostsKey = "AllowedHosts";
    public const string KnownProxiesKey = "ForwardedHeaders:KnownProxies";

    public static IReadOnlyList<IPAddress> KnownProxies(IConfiguration configuration, IHostEnvironment environment)
    {
        var strict = AllowedHostsSetting.IsStrict(environment);
        if (strict)
            AllowedHostsSetting.Check(configuration[AllowedHostsKey]);

        var proxies = new List<IPAddress>();
        foreach (var entry in configuration.GetSection(KnownProxiesKey).GetChildren())
        {
            var parsed = IPAddress.TryParse(entry.Value, out var address);
            if (strict && !(parsed && IsCanonical(address!, entry.Value)))
                throw new InvalidOperationException(KnownProxiesKey + " has an entry that is not an IP address. List the address the proxy connects from.");
            if (parsed)
                proxies.Add(address!);
        }

        if (strict && proxies.Count == 0)
            throw new InvalidOperationException(KnownProxiesKey + " is not configured. List the address the proxy connects from (ForwardedHeaders__KnownProxies__0).");

        return proxies;
    }

    /// <summary>
    /// Strict mode only. IPAddress.TryParse also accepts "10", "127.1", "0x7f.0.0.1"
    /// and "010.0.0.1" (read as 8.0.0.1), which may trust another address than the one
    /// written. The entry must be the address's canonical form: dotted-quad IPv4, or
    /// IPv6 as .NET prints it (lower case, compressed). That also refuses a range and
    /// surrounding spaces.
    /// </summary>
    private static bool IsCanonical(IPAddress address, string? value) =>
        value is not null && string.Equals(address.ToString(), value, StringComparison.Ordinal);
}
