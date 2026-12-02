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
/// non-blank and contain no "*".</item>
/// <item><c>ForwardedHeaders:KnownProxies</c> needs at least one entry, and every
/// entry must be an IP address.</item>
/// </list>
/// There is no default for either: the values are given at deploy
/// (docs/security-deployment.md). In Development and Testing the behaviour is the
/// one from before ISO-5: no host check here, and an entry that is not an address is
/// skipped. Messages name the key, never the value.
/// </summary>
public static class DeploymentSettings
{
    public const string AllowedHostsKey = "AllowedHosts";
    public const string KnownProxiesKey = "ForwardedHeaders:KnownProxies";

    public static IReadOnlyList<IPAddress> KnownProxies(IConfiguration configuration, IHostEnvironment environment)
    {
        var strict = !environment.IsDevelopment() && !environment.IsEnvironment("Testing");
        if (strict)
            CheckAllowedHosts(configuration[AllowedHostsKey]);

        var proxies = new List<IPAddress>();
        foreach (var entry in configuration.GetSection(KnownProxiesKey).GetChildren())
        {
            var parsed = IPAddress.TryParse(entry.Value, out var address);
            if (strict && !(parsed && IsPlainAddress(entry.Value)))
                throw new InvalidOperationException(KnownProxiesKey + " has an entry that is not an IP address. List the address the proxy connects from.");
            if (parsed)
                proxies.Add(address!);
        }

        if (strict && proxies.Count == 0)
            throw new InvalidOperationException(KnownProxiesKey + " is not configured. List the address the proxy connects from (ForwardedHeaders__KnownProxies__0).");

        return proxies;
    }

    private static void CheckAllowedHosts(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
            throw new InvalidOperationException(AllowedHostsKey + " is not configured. Set the exact host this API receives behind the proxy.");

        foreach (var entry in value.Split(';'))
        {
            if (string.IsNullOrWhiteSpace(entry) || entry.Contains('*', StringComparison.Ordinal))
                throw new InvalidOperationException(AllowedHostsKey + " must list exact hosts: no blank entry and no \"*\".");
        }
    }

    /// <summary>
    /// Strict mode only. IPAddress.TryParse also accepts a bare number such as "10";
    /// an entry must be written as a dotted or colon address, with no range and no
    /// surrounding spaces.
    /// </summary>
    private static bool IsPlainAddress(string? value) =>
        value is not null && value.Trim() == value && (value.Contains('.', StringComparison.Ordinal) || value.Contains(':', StringComparison.Ordinal)) && !value.Contains('/', StringComparison.Ordinal);
}
