using System.Net;
using System.Text;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.TestHost;

namespace DigitalHub.Api.Tests;

/// <summary>
/// ISO-4 F-1 to F-3 (ISO-2 hand-off item 3): the admin API keeps its forwarded-headers
/// block (Program.cs), and the admin contact tests that were its only test leave with
/// the contact route. These mirror them through the sign-in limiter, which keys on the
/// client address and the email (LoginThrottle): a known proxy's X-Forwarded-For names
/// the client; any other sender's is ignored; an empty proxy list trusts no one.
/// Each test makes its own host, so the production limits apply and start empty.
/// </summary>
[Collection("SqlServer")]
public sealed class AdminForwardedHeadersTests
{
    private static readonly IPAddress Proxy = IPAddress.Parse("10.10.10.10");
    private static readonly IPAddress NotAProxy = IPAddress.Parse("203.0.113.9");

    [Fact]
    public async Task Known_proxy_limits_each_forwarded_visitor_separately()
    {
        using var factory = new ForwardedLoginFactory();
        var first = IPAddress.Parse("198.51.100.21");
        var second = IPAddress.Parse("198.51.100.22");

        for (var attempt = 0; attempt < ApiFactory.RateLimited.Limit; attempt++)
            Assert.Equal(HttpStatusCode.Unauthorized, await LoginFromAsync(factory, Proxy, first, Wrong(attempt)));

        Assert.Equal(HttpStatusCode.TooManyRequests, await LoginFromAsync(factory, Proxy, first, Wrong(99)));
        Assert.Equal(HttpStatusCode.Unauthorized, await LoginFromAsync(factory, Proxy, second, Wrong(100)));
    }

    [Fact]
    public async Task Forged_forwarded_for_from_a_non_proxy_is_ignored()
    {
        using var factory = new ForwardedLoginFactory();
        await ForgedAddressesShareOneBudgetAsync(factory);
    }

    [Fact]
    public async Task Empty_proxy_list_ignores_forwarded_for()
    {
        using var factory = new NoProxyLoginFactory();
        await ForgedAddressesShareOneBudgetAsync(factory);
    }

    /// <summary>Eight wrong passwords from one sender, each claiming another visitor, then the ninth is refused.</summary>
    private static async Task ForgedAddressesShareOneBudgetAsync(ApiFactory factory)
    {
        for (var attempt = 0; attempt < ApiFactory.RateLimited.Limit; attempt++)
        {
            var forged = IPAddress.Parse("198.51.100." + (attempt + 1));
            Assert.Equal(HttpStatusCode.Unauthorized, await LoginFromAsync(factory, NotAProxy, forged, Wrong(attempt)));
        }

        Assert.Equal(HttpStatusCode.TooManyRequests, await LoginFromAsync(factory, NotAProxy, IPAddress.Parse("198.51.100.200"), Wrong(99)));
    }

    private static string Wrong(int attempt) => LoginLimitTests.Body(ApiFactory.AdminEmail, "wrong-" + attempt);

    private static async Task<HttpStatusCode> LoginFromAsync(ApiFactory factory, IPAddress remote, IPAddress? forwardedFor, string json)
    {
        var context = await factory.Server.SendAsync(ctx =>
        {
            ctx.Connection.RemoteIpAddress = remote;
            ctx.Request.Method = HttpMethods.Post;
            ctx.Request.Path = "/api/v1/auth/login";
            ctx.Request.ContentType = "application/json";
            if (forwardedFor is not null)
                ctx.Request.Headers["X-Forwarded-For"] = forwardedFor.ToString();
            ctx.Request.Body = new MemoryStream(Encoding.UTF8.GetBytes(json));
        });
        return (HttpStatusCode)context.Response.StatusCode;
    }

    /// <summary>The production sign-in limits, with 10.10.10.10 as the one known proxy.</summary>
    private sealed class ForwardedLoginFactory : ApiFactory
    {
        protected override int LoginPermitLimit => RateLimited.Limit;

        protected override int LoginFailurePermitLimit => RateLimited.FailureLimit;

        protected override int ChangePasswordFailurePermitLimit => RateLimited.ChangePasswordLimit;

        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            base.ConfigureWebHost(builder);
            builder.UseSetting("ForwardedHeaders:KnownProxies:0", Proxy.ToString());
        }
    }

    /// <summary>The production sign-in limits and the production default: no known proxy.</summary>
    private sealed class NoProxyLoginFactory : ApiFactory
    {
        protected override int LoginPermitLimit => RateLimited.Limit;

        protected override int LoginFailurePermitLimit => RateLimited.FailureLimit;

        protected override int ChangePasswordFailurePermitLimit => RateLimited.ChangePasswordLimit;
    }
}
