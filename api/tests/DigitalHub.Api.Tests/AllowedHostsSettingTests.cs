using System.Text.Json;
using DigitalHub.Api.Infrastructure;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.FileProviders;
using Microsoft.Extensions.Hosting;

namespace DigitalHub.Api.Tests;

/// <summary>
/// ISO-4 S-1 to S-6 (ADR 0001 point 5; refinement plan, ISO-4). Outside Development
/// and Testing the admin API needs an exact AllowedHosts, with no default and no "*":
/// the rule ISO-5 set for the public forms API, through the same shared check. The
/// value is the Studio host, given at deploy; these tests use studio.test.invalid
/// (RFC 2606). S-1 to S-4 and S-6 read in-memory configuration or the committed
/// settings files; S-5's host stops before it opens a database connection.
/// </summary>
[Collection("SqlServer")]
public sealed class AllowedHostsSettingTests
{
    private const string Key = "AllowedHosts";
    private const string Host = "studio.test.invalid";

    [Fact]
    public void Production_without_AllowedHosts_stops_and_names_the_key()
    {
        var error = Assert.Throws<InvalidOperationException>(() => AllowedHostsSetting.Check(Config(), Environment("Production")));
        Assert.Contains(Key, error.Message, StringComparison.Ordinal);
    }

    [Theory]
    [InlineData("*")]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("studio.test.invalid;*")]
    [InlineData("*.test.invalid")]
    [InlineData("studio.test.invalid;;")]
    [InlineData("0.0.0.0")]
    [InlineData("[::]")]
    [InlineData("studio.test.invalid;[::]")]
    [InlineData("studio.test.invalid;0.0.0.0")]
    [InlineData("::")]
    [InlineData("[0:0:0:0:0:0:0:0]")]
    [InlineData(" studio.test.invalid")]
    [InlineData("studio.test.invalid ")]
    [InlineData("studio.test.invalid; other.test.invalid")]
    public void Production_refuses_a_wildcard_or_blank_entry(string hosts)
    {
        var error = Assert.Throws<InvalidOperationException>(() => AllowedHostsSetting.Check(Config((Key, hosts)), Environment("Production")));
        Assert.Contains(Key, error.Message, StringComparison.Ordinal);
        Assert.DoesNotContain("test.invalid", error.Message, StringComparison.Ordinal);
    }

    [Theory]
    // Strict: no value stops the start, whatever the environment is called.
    [InlineData("Staging", null, true)]
    [InlineData("Prod", null, true)]
    [InlineData("Production", null, true)]
    [InlineData("", null, true)]
    // Development and Testing keep the framework's behaviour, "*" included.
    [InlineData("Development", null, false)]
    [InlineData("Development", "*", false)]
    [InlineData("Testing", null, false)]
    [InlineData("Testing", "*", false)]
    // Exact hosts are accepted where the check is strict.
    [InlineData("Production", "studio.test.invalid", false)]
    [InlineData("Production", "studio.test.invalid;admin.test.invalid", false)]
    public void Strict_outside_Development_and_Testing(string environment, string? hosts, bool refused)
    {
        var config = hosts is null ? Config() : Config((Key, hosts));
        if (refused)
        {
            var error = Assert.Throws<InvalidOperationException>(() => AllowedHostsSetting.Check(config, Environment(environment)));
            Assert.Contains(Key, error.Message, StringComparison.Ordinal);
        }
        else
        {
            AllowedHostsSetting.Check(config, Environment(environment));
        }
    }

    [Fact]
    public void AllowedHosts_is_set_only_for_Development()
    {
        var project = Path.Combine(RepositoryRoot(), "api", "src", "DigitalHub.Api");

        using var settings = JsonDocument.Parse(File.ReadAllText(Path.Combine(project, "appsettings.json")));
        Assert.DoesNotContain(Names(settings), name => string.Equals(name, Key, StringComparison.OrdinalIgnoreCase));

        var development = Path.Combine(project, "appsettings.Development.json");
        Assert.True(File.Exists(development), "appsettings.Development.json is missing");
        using var developmentSettings = JsonDocument.Parse(File.ReadAllText(development));
        var only = Assert.Single(developmentSettings.RootElement.EnumerateObject());
        Assert.Equal(Key, only.Name);
        Assert.Equal("*", only.Value.GetString());
    }

    [Fact]
    public void The_admin_api_refuses_to_start_in_Production_without_AllowedHosts()
    {
        using var factory = new NoAllowedHostsFactory();
        var error = Assert.ThrowsAny<Exception>(() => factory.CreateClient());
        Assert.Contains(Key, Messages(error), StringComparison.Ordinal);
    }

    [Fact]
    public void The_admin_settings_hold_no_form_sections()
    {
        var path = Path.Combine(RepositoryRoot(), "api", "src", "DigitalHub.Api", "appsettings.json");
        using var settings = JsonDocument.Parse(File.ReadAllText(path));
        var names = Names(settings);
        foreach (var section in new[] { "Contact", "Apply", "Email" })
            Assert.DoesNotContain(names, name => string.Equals(name, section, StringComparison.OrdinalIgnoreCase));
    }

    /// <summary>
    /// The admin API in Production with every Auth setting and no AllowedHosts. It does
    /// not derive from ApiFactory, which sets AllowedHosts for the test hosts. The
    /// connection string names a catalog that is never opened, on an unreachable server.
    /// </summary>
    private sealed class NoAllowedHostsFactory : WebApplicationFactory<Program>
    {
        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            builder.UseEnvironment("Production");
            builder.UseSetting("ConnectionStrings:Content", "Server=127.0.0.1,1;Database=ISO4_NeverOpened;Connect Timeout=1;Encrypt=True;TrustServerCertificate=True");
            builder.UseSetting("Auth:SigningKey", ApiFactory.SigningKey);
            builder.UseSetting("Auth:Issuer", "digitalhub");
            builder.UseSetting("Auth:Audience", "digitalhub-api");
            builder.UseSetting("Auth:InitialAdminEmail", ApiFactory.AdminEmail);
            builder.UseSetting("Auth:InitialAdminPassword", ApiFactory.AdminPassword);
        }
    }

    private static List<string> Names(JsonDocument settings) =>
        settings.RootElement.EnumerateObject().Select(property => property.Name).ToList();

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

    internal static string RepositoryRoot()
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
        public string ApplicationName { get; set; } = "DigitalHub.Api";
        public string ContentRootPath { get; set; } = AppContext.BaseDirectory;
        public IFileProvider ContentRootFileProvider { get; set; } = new NullFileProvider();
    }
}
