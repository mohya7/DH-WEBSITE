using System.Net;
using System.Text.Json;
using DigitalHub.PublicApi.Infrastructure;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.FileProviders;
using Microsoft.Extensions.Hosting;

namespace DigitalHub.PublicApi.Tests;

/// <summary>
/// ISO-5 D-1 to D-7 (owner, 22 November 2026: "Set them in ISO-5"). Outside
/// Development and Testing the public forms API needs an exact AllowedHosts and at
/// least one valid ForwardedHeaders:KnownProxies entry, with no default and no "*".
/// The values are given at deploy; these tests use forms.test.invalid (RFC 2606)
/// and 127.0.0.1. No test here opens a database connection: D-1 to D-4 and D-6 read
/// in-memory configuration, and D-5's host never reaches a store.
/// </summary>
public sealed class DeploymentSettingsTests
{
    private const string Host = "forms.test.invalid";
    private const string AllowedHostsKey = "AllowedHosts";
    private const string KnownProxiesKey = "ForwardedHeaders:KnownProxies";

    [Fact]
    public void D1_Production_without_AllowedHosts_stops_and_names_the_key()
    {
        var error = Assert.Throws<InvalidOperationException>(() =>
            DeploymentSettings.KnownProxies(Config((KnownProxiesKey + ":0", "127.0.0.1")), Environment("Production")));
        Assert.Contains(AllowedHostsKey, error.Message, StringComparison.Ordinal);
    }

    [Theory]
    [InlineData("*")]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("forms.test.invalid;*")]
    [InlineData("*.test.invalid")]
    [InlineData("forms.test.invalid;;")]
    // Round 1, F-1: the framework's other top-level wildcards (HostFilteringMiddleware:
    // "*", "[::]" and "0.0.0.0" each allow any host), and other unspecified addresses.
    [InlineData("0.0.0.0")]
    [InlineData("[::]")]
    [InlineData("forms.test.invalid;[::]")]
    [InlineData("forms.test.invalid;0.0.0.0")]
    [InlineData("::")]
    [InlineData("[0:0:0:0:0:0:0:0]")]
    // Round 1, F-3: an entry with surrounding spaces would match no Host at all.
    [InlineData(" forms.test.invalid")]
    [InlineData("forms.test.invalid ")]
    [InlineData("forms.test.invalid; other.test.invalid")]
    public void D2_Production_refuses_a_wildcard_or_blank_AllowedHosts_entry(string hosts)
    {
        var error = Assert.Throws<InvalidOperationException>(() =>
            DeploymentSettings.KnownProxies(Config((AllowedHostsKey, hosts), (KnownProxiesKey + ":0", "127.0.0.1")), Environment("Production")));
        Assert.Contains(AllowedHostsKey, error.Message, StringComparison.Ordinal);
        Assert.DoesNotContain("test.invalid", error.Message, StringComparison.Ordinal);
    }

    [Fact]
    public void D3_Production_without_KnownProxies_stops_and_names_the_key()
    {
        var missing = Assert.Throws<InvalidOperationException>(() =>
            DeploymentSettings.KnownProxies(Config((AllowedHostsKey, Host)), Environment("Production")));
        Assert.Contains(KnownProxiesKey, missing.Message, StringComparison.Ordinal);

        var empty = Assert.Throws<InvalidOperationException>(() =>
            DeploymentSettings.KnownProxies(Config((AllowedHostsKey, Host), (KnownProxiesKey, "")), Environment("Production")));
        Assert.Contains(KnownProxiesKey, empty.Message, StringComparison.Ordinal);
    }

    [Theory]
    [InlineData("not-an-ip")]
    [InlineData("")]
    [InlineData("127.0.0.1/8")]
    // Round 1, F-2: shorthand, hexadecimal and zero-padded IPv4 (.NET reads 010.0.0.1 as
    // 8.0.0.1), and IPv6 not in canonical form. The entry must equal the parsed address.
    [InlineData("127.1")]
    [InlineData("0x7f.0.0.1")]
    [InlineData("010.0.0.1")]
    [InlineData("10")]
    [InlineData("0:0:0:0:0:0:0:1")]
    [InlineData("::FFFF:127.0.0.1")]
    public void D4_Production_refuses_a_KnownProxies_entry_that_is_not_an_IP_address(string entry)
    {
        var error = Assert.Throws<InvalidOperationException>(() =>
            DeploymentSettings.KnownProxies(
                Config((AllowedHostsKey, Host), (KnownProxiesKey + ":0", "127.0.0.1"), (KnownProxiesKey + ":1", entry)),
                Environment("Production")));
        Assert.Contains(KnownProxiesKey, error.Message, StringComparison.Ordinal);
        if (entry.Length > 0)
            Assert.DoesNotContain(entry, error.Message, StringComparison.Ordinal);
    }

    [Theory]
    [InlineData("127.0.0.1")]
    [InlineData("10.0.0.5")]
    [InlineData("::1")]
    [InlineData("2001:db8::1")]
    public void D4_Production_accepts_a_canonical_address(string entry)
    {
        var proxies = DeploymentSettings.KnownProxies(Config((AllowedHostsKey, Host), (KnownProxiesKey + ":0", entry)), Environment("Production"));
        Assert.Equal(new[] { IPAddress.Parse(entry) }, proxies);
    }

    [Fact]
    public async Task D5_Production_starts_with_both_settings_and_answers_only_its_host()
    {
        await using var factory = ProductionFactory(Host);
        using var client = factory.CreateClient(new WebApplicationFactoryClientOptions { BaseAddress = new Uri("http://" + Host + "/") });

        var known = await client.GetAsync("/x");
        Assert.Equal(HttpStatusCode.NotFound, known.StatusCode);
        Assert.Equal("not_found", JsonDocument.Parse(await known.Content.ReadAsStringAsync()).RootElement.GetProperty("code").GetString());

        using var other = new HttpRequestMessage(HttpMethod.Get, "/x");
        other.Headers.Host = "other.test.invalid";
        Assert.Equal(HttpStatusCode.BadRequest, (await client.SendAsync(other)).StatusCode);
    }

    [Theory]
    [InlineData("*")]
    [InlineData("0.0.0.0")]
    [InlineData("[::]")]
    [InlineData("forms.test.invalid;[::]")]
    public async Task D5_Production_does_not_start_with_a_wildcard_AllowedHosts(string allowedHosts)
    {
        await using var factory = ProductionFactory(allowedHosts);
        var error = Assert.ThrowsAny<Exception>(() => factory.CreateClient());
        Assert.Contains(AllowedHostsKey, Messages(error), StringComparison.Ordinal);
    }

    [Theory]
    [InlineData("Staging")]
    [InlineData("Prod")]
    [InlineData("")]
    public void D6_every_environment_but_Development_and_Testing_is_strict(string environment)
    {
        Assert.Throws<InvalidOperationException>(() => DeploymentSettings.KnownProxies(Config(), Environment(environment)));
        Assert.Throws<InvalidOperationException>(() =>
            DeploymentSettings.KnownProxies(Config((AllowedHostsKey, "*"), (KnownProxiesKey + ":0", "127.0.0.1")), Environment(environment)));

        var proxies = DeploymentSettings.KnownProxies(Config((AllowedHostsKey, Host), (KnownProxiesKey + ":0", "127.0.0.1")), Environment(environment));
        Assert.Equal(new[] { IPAddress.Loopback }, proxies);
    }

    [Theory]
    [InlineData("Development")]
    [InlineData("Testing")]
    public void D6_Development_and_Testing_behave_as_before(string environment)
    {
        // No setting at all: no proxy is trusted, and nothing stops.
        Assert.Empty(DeploymentSettings.KnownProxies(Config(), Environment(environment)));

        // AllowedHosts is the framework's; a wildcard is accepted here.
        Assert.Empty(DeploymentSettings.KnownProxies(Config((AllowedHostsKey, "*")), Environment(environment)));

        // An entry that is not an address is skipped, as before ISO-5.
        var proxies = DeploymentSettings.KnownProxies(
            Config((KnownProxiesKey + ":0", "not-an-ip"), (KnownProxiesKey + ":1", "10.10.10.10")),
            Environment(environment));
        Assert.Equal(new[] { IPAddress.Parse("10.10.10.10") }, proxies);
    }

    [Fact]
    public void D7_the_committed_settings_hold_no_host_or_proxy_default()
    {
        var project = Path.Combine(RepositoryRoot(), "api", "src", "DigitalHub.PublicApi");

        using var settings = JsonDocument.Parse(File.ReadAllText(Path.Combine(project, "appsettings.json")));
        var names = settings.RootElement.EnumerateObject().Select(property => property.Name).ToList();
        Assert.DoesNotContain(names, name => string.Equals(name, AllowedHostsKey, StringComparison.OrdinalIgnoreCase));
        Assert.DoesNotContain(names, name => string.Equals(name, "ForwardedHeaders", StringComparison.OrdinalIgnoreCase));

        var development = Path.Combine(project, "appsettings.Development.json");
        Assert.True(File.Exists(development), "appsettings.Development.json is missing");
        using var developmentSettings = JsonDocument.Parse(File.ReadAllText(development));
        var only = Assert.Single(developmentSettings.RootElement.EnumerateObject());
        Assert.Equal(AllowedHostsKey, only.Name);
        Assert.Equal("*", only.Value.GetString());
    }

    /// <summary>
    /// The public API in Production with the given AllowedHosts and one known proxy.
    /// The connection string is a placeholder: no request in these tests reaches a
    /// store, so no connection is ever opened.
    /// </summary>
    private static WebApplicationFactory<Program> ProductionFactory(string allowedHosts) =>
        new WebApplicationFactory<Program>().WithWebHostBuilder(builder =>
        {
            builder.UseEnvironment("Production");
            builder.UseSetting("ConnectionStrings:PublicForms", "Server=127.0.0.1;Database=ISO5_NeverOpened;User ID=dh_public_forms");
            builder.UseSetting(AllowedHostsKey, allowedHosts);
            builder.UseSetting(KnownProxiesKey + ":0", "127.0.0.1");
        });

    private static IConfiguration Config(params (string Key, string? Value)[] values) =>
        new ConfigurationBuilder()
            .AddInMemoryCollection(values.Select(value => new KeyValuePair<string, string?>(value.Key, value.Value)))
            .Build();

    private static IHostEnvironment Environment(string name) => new TestEnvironment { EnvironmentName = name };

    private static string Messages(Exception error)
    {
        var messages = new List<string>();
        for (Exception? current = error; current is not null; current = current.InnerException)
            messages.Add(current.Message);
        return string.Join(" | ", messages);
    }

    private static string RepositoryRoot()
    {
        for (var directory = new DirectoryInfo(AppContext.BaseDirectory); directory is not null; directory = directory.Parent)
        {
            if (File.Exists(Path.Combine(directory.FullName, "api", "DigitalHub.slnx")))
                return directory.FullName;
        }

        throw new InvalidOperationException("The repository root (the folder holding api/DigitalHub.slnx) was not found.");
    }

    private sealed class TestEnvironment : IHostEnvironment
    {
        public string EnvironmentName { get; set; } = "";
        public string ApplicationName { get; set; } = "DigitalHub.PublicApi";
        public string ContentRootPath { get; set; } = AppContext.BaseDirectory;
        public IFileProvider ContentRootFileProvider { get; set; } = new NullFileProvider();
    }
}
