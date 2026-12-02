using System.Net;

namespace DigitalHub.PublicApi.Infrastructure;

/// <summary>ISO-5 stub. Implemented in a later commit; nothing calls it yet.</summary>
public static class DeploymentSettings
{
    public static IReadOnlyList<IPAddress> KnownProxies(IConfiguration configuration, IHostEnvironment environment) =>
        throw new NotImplementedException("not implemented (ISO-5)");
}
