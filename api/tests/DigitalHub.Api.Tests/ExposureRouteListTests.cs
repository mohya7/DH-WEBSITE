using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.DependencyInjection;

namespace DigitalHub.Api.Tests;

/// <summary>
/// ISO-6 X-1 (plan 3.2): deploy/exposure/admin-routes.json, the exposure test's list of
/// every admin route, equals the admin API's endpoints. It is a regression test for the
/// script's input, not the GAP-23 route gate: it checks no policy, host or guard. A
/// change that adds, removes or re-templates an admin route regenerates the file from
/// this test's failure message, in the same pull request (gate 1, TL-2).
/// </summary>
[Collection("SqlServer")]
public sealed class ExposureRouteListTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private static readonly string RelativePath = Path.Combine("deploy", "exposure", "admin-routes.json");

    [Fact]
    public void The_exposure_route_list_is_every_admin_endpoint()
    {
        var expected = factory.Services.GetRequiredService<EndpointDataSource>().Endpoints
            .OfType<RouteEndpoint>()
            .SelectMany(endpoint =>
            {
                // As ISO-4's H-1 renders them: /health becomes health.
                var template = (endpoint.RoutePattern.RawText ?? "").Trim('/');
                var methods = endpoint.Metadata.GetMetadata<HttpMethodMetadata>()?.HttpMethods ?? ["GET"];
                return methods.Select(method => new RouteEntry(method, template));
            })
            .Distinct()
            .OrderBy(entry => entry.Template, StringComparer.Ordinal)
            .ThenBy(entry => entry.Method, StringComparer.Ordinal)
            .ToList();

        Assert.NotEmpty(expected);
        Assert.Contains(new RouteEntry("POST", "api/v1/auth/login"), expected);

        var file = Path.Combine(AllowedHostsSettingTests.RepositoryRoot(), RelativePath);
        var committed = File.Exists(file) ? Read(file) : null;

        Assert.True(
            committed is not null && committed.SequenceEqual(expected),
            (committed is null ? $"{RelativePath} does not exist." : $"{RelativePath} differs from the admin API's endpoints.")
            + " Write this text to it:\n" + FileText(expected));
    }

    private static List<RouteEntry> Read(string file)
    {
        using var document = JsonDocument.Parse(File.ReadAllText(file));
        return document.RootElement.EnumerateArray()
            .Select(entry => new RouteEntry(entry.GetProperty("method").GetString() ?? "", entry.GetProperty("template").GetString() ?? ""))
            .ToList();
    }

    /// <summary>The file's text: one entry per line, sorted ordinally by template, then method.</summary>
    internal static string FileText(IReadOnlyList<RouteEntry> entries)
    {
        var text = new StringBuilder("[\n");
        for (var index = 0; index < entries.Count; index++)
        {
            text.Append("  { \"method\": ").Append(JsonSerializer.Serialize(entries[index].Method))
                .Append(", \"template\": ").Append(JsonSerializer.Serialize(entries[index].Template)).Append(" }")
                .Append(index < entries.Count - 1 ? ",\n" : "\n");
        }

        return text.Append("]\n").ToString();
    }

    internal sealed record RouteEntry(string Method, string Template);
}
