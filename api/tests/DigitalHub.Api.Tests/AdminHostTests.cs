using System.Net;
using System.Net.Http.Json;
using DigitalHub.Api.Data;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.Routing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Xunit.Abstractions;

namespace DigitalHub.Api.Tests;

/// <summary>
/// ISO-4 H-1 to H-5 (ADR 0001 point 5; refinement plan, ISO-4: "A test sends every
/// admin route with the website's host and gets 400 or 404"). The admin API runs as
/// Production with AllowedHosts set to the Studio host, and drops /api/v1/public/*.
/// Host names are RFC 2606: studio.test.invalid for the Studio, digitalhub.test.invalid
/// and www.digitalhub.test.invalid for the website.
/// </summary>
[Collection("SqlServer")]
public sealed class AdminHostTests(ITestOutputHelper output)
{
    internal const string StudioHost = "studio.test.invalid";
    internal static readonly string[] WebsiteHosts = ["digitalhub.test.invalid", "www.digitalhub.test.invalid"];

    /// <summary>Paths sent on top of the route endpoints: no endpoint, static media, the root, the two form routes, an unknown route.</summary>
    private static readonly (string Method, string Path)[] AddedPaths =
    [
        ("GET", "/health"),
        ("GET", "/media/x.webp"),
        ("GET", "/"),
        ("POST", "/api/v1/public/contact"),
        ("POST", "/api/v1/public/apply"),
        ("GET", "/api/v1/no-such-route"),
    ];

    [Fact]
    public async Task Every_admin_route_with_the_website_host_gets_400()
    {
        await using var factory = new StudioHostFactory();
        using var studio = Client(factory, StudioHost);

        // Controls: the app answers on the Studio host, and the token works there.
        var admin = await AuthSession.LoginAsync(studio, ApiFactory.AdminEmail, ApiFactory.AdminPassword);
        Assert.Equal(HttpStatusCode.OK, admin.Status);
        Assert.NotEqual(HttpStatusCode.BadRequest, (await studio.GetAsync("/health")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await studio.SendAsync(admin.Authorized(HttpMethod.Get, "/api/v1/auth/me"))).StatusCode);

        var endpoints = factory.Services.GetRequiredService<EndpointDataSource>().Endpoints.OfType<RouteEndpoint>().ToList();
        var templates = endpoints.Select(endpoint => (endpoint.RoutePattern.RawText ?? "").Trim('/')).ToHashSet(StringComparer.OrdinalIgnoreCase);
        foreach (var expected in new[] { "api/v1/auth/login", "api/v1/build/content", "api/v1/settings", "health" })
            Assert.True(templates.Contains(expected), "The endpoint list does not contain " + expected);

        var requests = new List<(string Method, string Path)>();
        foreach (var endpoint in endpoints)
        {
            var path = Fill(endpoint.RoutePattern.RawText ?? "");
            foreach (var method in endpoint.Metadata.GetMetadata<HttpMethodMetadata>()?.HttpMethods ?? ["GET"])
                requests.Add((method, path));
        }

        var pairs = requests.Count;
        requests.AddRange(AddedPaths);

        var sent = 0;
        var wrong = new List<string>();
        foreach (var host in WebsiteHosts)
        {
            using var website = Client(factory, host);
            foreach (var (method, path) in requests)
            {
                using var response = await website.SendAsync(admin.Authorized(new HttpMethod(method), path));
                sent++;
                if (response.StatusCode != HttpStatusCode.BadRequest)
                    wrong.Add($"{host} {method} {path} -> {(int)response.StatusCode}");
            }
        }

        output.WriteLine($"H-1: E = {pairs} (route endpoint, method) pairs; N = 2 x (E + {AddedPaths.Length}) = {sent} requests sent with a website host.");
        Assert.Equal(WebsiteHosts.Length * (pairs + AddedPaths.Length), sent);
        Assert.True(wrong.Count == 0, "Answered other than 400 on a website host:\n" + string.Join("\n", wrong));
    }

    [Fact]
    public async Task The_admin_api_has_no_public_route()
    {
        await using var factory = new StudioHostFactory();
        var found = factory.Services.GetRequiredService<EndpointDataSource>().Endpoints.OfType<RouteEndpoint>()
            .Select(endpoint => endpoint.RoutePattern.RawText ?? "")
            .Where(template => template.Contains("api/v1/public", StringComparison.OrdinalIgnoreCase))
            .ToList();
        Assert.True(found.Count == 0, "Public routes on the admin API: " + string.Join(", ", found));
    }

    /// <summary>
    /// Round 2 (plan 2.8 and 3.1): a removed form path answers exactly as a path that never
    /// had a route. Signed in, a POST there gets 404 or 405 (the path has the shape of the
    /// content route api/v1/{collection}/{id:guid}, which takes GET, PUT and DELETE), the
    /// same as the never-routed control path, with an empty body and no POST in Allow when
    /// it is 405; anonymous gets 401 or 404; nothing is stored. A live form route answers
    /// 201, 400, 429 or 503, so this fails while the routes exist.
    /// </summary>
    [Fact]
    public async Task The_form_routes_are_gone_on_the_studio_host()
    {
        await using var factory = new StudioHostFactory();
        using var studio = Client(factory, StudioHost);
        var marker = "iso4-h3-" + Guid.NewGuid().ToString("N")[..8];
        var email = marker + "@example.com";
        var results = new List<string>();
        var wrong = new List<string>();
        try
        {
            var admin = await AuthSession.LoginAsync(studio, ApiFactory.AdminEmail, ApiFactory.AdminPassword);
            if (admin.Status != HttpStatusCode.OK)
                wrong.Add("sign-in on the Studio host -> " + (int)admin.Status);

            var signedInContact = admin.Authorized(HttpMethod.Post, "/api/v1/public/contact");
            signedInContact.Content = JsonContent.Create(ContactBody(marker, email));
            var contact = await ReadAsync(await studio.SendAsync(signedInContact));

            var signedInApply = admin.Authorized(HttpMethod.Post, "/api/v1/public/apply");
            signedInApply.Content = ApplyBody(marker, email);
            var apply = await ReadAsync(await studio.SendAsync(signedInApply));

            var signedInControl = admin.Authorized(HttpMethod.Post, ControlPath);
            signedInControl.Content = JsonContent.Create(ContactBody(marker, email));
            var control = await ReadAsync(await studio.SendAsync(signedInControl));

            foreach (var (what, answer) in new[] { ("signed-in contact", contact), ("signed-in apply", apply), ("signed-in control " + ControlPath, control) })
            {
                results.Add($"{what} -> {answer.Status} (Allow: {answer.Allow ?? "no Allow header"})");
                if (answer.Status is not (404 or 405))
                    wrong.Add($"{what} -> {answer.Status}, not 404 or 405");
                if (answer.Status == 405 && answer.Body.Length > 0)
                    wrong.Add($"{what} -> 405 with a body");
                if (answer.Status == 405 && answer.Allow is not null && answer.Allow.Split(',').Any(method => method.Trim().Equals("POST", StringComparison.OrdinalIgnoreCase)))
                    wrong.Add($"{what} -> 405 whose Allow lists POST");
            }

            if (contact.Status != control.Status)
                wrong.Add($"signed-in contact -> {contact.Status}, unlike the control's {control.Status}");
            if (apply.Status != control.Status)
                wrong.Add($"signed-in apply -> {apply.Status}, unlike the control's {control.Status}");

            var anonymousContact = new HttpRequestMessage(HttpMethod.Post, "/api/v1/public/contact") { Content = JsonContent.Create(ContactBody(marker, email)) };
            Expect(results, wrong, "anonymous contact", await studio.SendAsync(anonymousContact), HttpStatusCode.Unauthorized, HttpStatusCode.NotFound);

            var anonymousApply = new HttpRequestMessage(HttpMethod.Post, "/api/v1/public/apply") { Content = ApplyBody(marker, email) };
            Expect(results, wrong, "anonymous apply", await studio.SendAsync(anonymousApply), HttpStatusCode.Unauthorized, HttpStatusCode.NotFound);

            // Nothing stored, checked before the cleanup below.
            using (var scope = factory.Services.CreateScope())
            {
                var stored = await scope.ServiceProvider.GetRequiredService<ContentDbContext>().ContactRequests.CountAsync(request => request.Email == email);
                results.Add("contact rows stored with the marker -> " + stored);
                if (stored != 0)
                    wrong.Add($"{stored} contact row(s) stored with the marker");
            }
        }
        finally
        {
            using var scope = factory.Services.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<ContentDbContext>();
            await db.ContactRequests.Where(request => request.Email == email).ExecuteDeleteAsync();
        }

        output.WriteLine("H-3: " + string.Join("; ", results));
        Assert.True(wrong.Count == 0, "The form routes are not gone like a never-routed path: " + string.Join("; ", wrong));
    }

    /// <summary>A two-segment api/v1 path that was never a route (plan 2.8).</summary>
    private const string ControlPath = "/api/v1/zz-control/x";

    private static async Task<(int Status, string Body, string? Allow)> ReadAsync(HttpResponseMessage response)
    {
        using (response)
        {
            var allow = response.Content.Headers.Allow.Count > 0
                ? string.Join(", ", response.Content.Headers.Allow)
                : response.Headers.TryGetValues("Allow", out var values) ? string.Join(", ", values) : null;
            return ((int)response.StatusCode, await response.Content.ReadAsStringAsync(), allow);
        }
    }

    [Fact]
    public void The_admin_api_does_not_reference_the_forms_library()
    {
        var references = typeof(DigitalHub.Api.Content.ContentStore).Assembly.GetReferencedAssemblies().Select(name => name.Name).ToList();
        Assert.DoesNotContain("DigitalHub.Forms", references);

        var project = File.ReadAllText(Path.Combine(AllowedHostsSettingTests.RepositoryRoot(), "api", "src", "DigitalHub.Api", "DigitalHub.Api.csproj"));
        Assert.DoesNotContain("DigitalHub.Forms", project, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task A_forwarded_host_header_does_not_change_the_host_that_is_checked()
    {
        await using var factory = new StudioHostProxyFactory();

        var forged = await HealthFromProxyAsync(factory, host: WebsiteHosts[0], forwardedHost: StudioHost);
        Assert.Equal(StatusCodes.Status400BadRequest, forged);

        var reverse = await HealthFromProxyAsync(factory, host: StudioHost, forwardedHost: WebsiteHosts[0]);
        Assert.NotEqual(StatusCodes.Status400BadRequest, reverse);
    }

    private static async Task<int> HealthFromProxyAsync(ApiFactory factory, string host, string forwardedHost)
    {
        var context = await factory.Server.SendAsync(ctx =>
        {
            ctx.Connection.RemoteIpAddress = StudioHostProxyFactory.ProxyAddress;
            ctx.Request.Method = HttpMethods.Get;
            ctx.Request.Path = "/health";
            ctx.Request.Host = new HostString(host);
            ctx.Request.Headers["X-Forwarded-Host"] = forwardedHost;
            ctx.Request.Headers["X-Forwarded-For"] = "198.51.100.40";
        });
        return context.Response.StatusCode;
    }

    private static void Expect(List<string> results, List<string> wrong, string what, HttpResponseMessage response, params HttpStatusCode[] allowed)
    {
        var line = $"{what} -> {(int)response.StatusCode}";
        results.Add(line);
        if (!allowed.Contains(response.StatusCode))
            wrong.Add(line);
        response.Dispose();
    }

    internal static HttpClient Client(ApiFactory factory, string host) =>
        factory.CreateClient(new WebApplicationFactoryClientOptions { BaseAddress = new Uri("http://" + host + "/") });

    /// <summary>Route parameters filled the way CareersTests.Authorization_matches_for_every_endpoint fills them.</summary>
    private static string Fill(string template)
    {
        var path = "/" + template.TrimStart('/');
        path = System.Text.RegularExpressions.Regex.Replace(path, "\\{[^}]*:guid\\}", "11111111-1111-4111-8111-111111111111");
        path = path.Replace("{collection}", "pages", StringComparison.Ordinal);
        path = path.Replace("{id}", "11111111-1111-4111-8111-111111111111", StringComparison.Ordinal);
        return System.Text.RegularExpressions.Regex.Replace(path, "\\{[^}]+\\}", "x");
    }

    private static object ContactBody(string name, string email) => new
    {
        situation = "gov",
        name,
        organization = "Digital Hub",
        role = "Buyer",
        email,
        message = "ISO-4 H-3: this route must not exist on the admin API.",
    };

    private static MultipartFormDataContent ApplyBody(string name, string email)
    {
        var form = new MultipartFormDataContent
        {
            { new StringContent(name), "name" },
            { new StringContent(email), "email" },
            { new StringContent("ISO-4 H-3: this route must not exist on the admin API."), "message" },
            { new StringContent("yes"), "consent" },
        };
        form.Add(new ByteArrayContent(System.Text.Encoding.ASCII.GetBytes("%PDF-1.4\n%iso4")), "cv", "cv.pdf");
        return form;
    }
}

/// <summary>The admin API as deployed: Production, answering only the Studio host.</summary>
public class StudioHostFactory : ApiFactory
{
    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        base.ConfigureWebHost(builder);
        builder.UseEnvironment("Production");
        builder.UseSetting("AllowedHosts", AdminHostTests.StudioHost);
    }
}

/// <summary>StudioHostFactory with one known proxy, so the forwarded-headers middleware is registered.</summary>
public sealed class StudioHostProxyFactory : StudioHostFactory
{
    public static readonly IPAddress ProxyAddress = IPAddress.Parse("10.10.10.10");

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        base.ConfigureWebHost(builder);
        builder.UseSetting("ForwardedHeaders:KnownProxies:0", ProxyAddress.ToString());
    }
}
