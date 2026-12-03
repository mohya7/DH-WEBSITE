using System.Diagnostics;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Net.Sockets;
using System.Text;
using System.Text.Json;
using DigitalHub.Api.Content;
using DigitalHub.Api.Data;
using DigitalHub.Api.Identity;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Routing;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace DigitalHub.Api.Tests;

[Collection("SqlServer")]
public sealed class CareersTests : IClassFixture<ApiFactory>
{
    private readonly ApiFactory _factory;
    private readonly HttpClient _client;

    public CareersTests(ApiFactory factory)
    {
        _factory = factory;
        _client = factory.CreateClient();
    }

    [Fact]
    public async Task Ended_vacancies_stay_in_the_build_without_an_open_apply()
    {
        var admin = await AuthSession.LoginAsync(_client, ApiFactory.AdminEmail, ApiFactory.AdminPassword);
        var suffix = Guid.NewGuid().ToString("N")[..8];
        var created = await _client.SendAsync(Json(admin, HttpMethod.Post, "/api/v1/vacancies", new { slug = "ended-" + suffix, title = "Ended " + suffix, fields = new { summary = "Open." } }));
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var createdJson = JsonDocument.Parse(await created.Content.ReadAsStringAsync()).RootElement;
        var id = createdJson.GetProperty("id").GetGuid();
        var published = await _client.SendAsync(Json(admin, HttpMethod.Post, "/api/v1/vacancies/" + id + "/publish", new { version = createdJson.GetProperty("version").GetInt32() }));
        var version = JsonDocument.Parse(await published.Content.ReadAsStringAsync()).RootElement.GetProperty("version").GetInt32();
        var ended = await _client.SendAsync(Json(admin, HttpMethod.Post, "/api/v1/vacancies/" + id + "/end", new { version }));
        Assert.Equal(HttpStatusCode.OK, ended.StatusCode);

        var build = new HttpRequestMessage(HttpMethod.Get, "/api/v1/build/content");
        build.Headers.TryAddWithoutValidation("X-Build-Token", ApiFactory.BuildTokenValue);
        var body = JsonDocument.Parse(await (await _client.SendAsync(build)).Content.ReadAsStringAsync()).RootElement;
        var item = body.GetProperty("collections").GetProperty("vacancies").EnumerateArray().Single(row => row.GetProperty("id").GetGuid() == id);
        Assert.Equal("ended", item.GetProperty("status").GetString());
        Assert.False(string.IsNullOrEmpty(item.GetProperty("path").GetString()));
    }

    [Fact]
    public async Task Hr_sees_counts_and_can_end_a_vacancy_only()
    {
        await EnsureCareersAddressAsync();
        var admin = await AuthSession.LoginAsync(_client, ApiFactory.AdminEmail, ApiFactory.AdminPassword);
        var hrEmail = UniqueEmail("hr");
        var createdUser = await _client.SendAsync(Json(admin, HttpMethod.Post, "/api/v1/users", new { email = hrEmail, role = "hr", password = ApiFactory.AdminPassword }));
        Assert.Equal(HttpStatusCode.Created, createdUser.StatusCode);
        var rejected = await _client.SendAsync(Json(admin, HttpMethod.Post, "/api/v1/users", new { email = UniqueEmail("oldrole"), role = "marketing", password = ApiFactory.AdminPassword }));
        Assert.Equal(HttpStatusCode.BadRequest, rejected.StatusCode);

        var hr = await AuthSession.LoginAsync(_client, hrEmail, ApiFactory.AdminPassword);
        Assert.Equal(HttpStatusCode.OK, (await _client.SendAsync(hr.Authorized(HttpMethod.Get, "/api/v1/applications"))).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await _client.SendAsync(admin.Authorized(HttpMethod.Get, "/api/v1/applications"))).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await _client.SendAsync(hr.Authorized(HttpMethod.Post, "/api/v1/pages"))).StatusCode);

        var vacancy = await PublishedVacancyAsync();
        var version = await VacancyVersionAsync(admin, vacancy);
        Assert.Equal(HttpStatusCode.OK, (await _client.SendAsync(Json(hr, HttpMethod.Post, "/api/v1/vacancies/" + vacancy + "/end", new { version }))).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await _client.SendAsync(Json(hr, HttpMethod.Put, "/api/v1/vacancies/" + vacancy, new { version = version + 1, slug = "changed", title = "Changed" }))).StatusCode);
    }

    [Fact]
    public async Task Authorization_matches_for_every_endpoint()
    {
        var admin = await AuthSession.LoginAsync(_client, ApiFactory.AdminEmail, ApiFactory.AdminPassword);
        await EnsureRoleUserAsync("careers-editor@digitalhub.test", Roles.Editor);
        var editor = await AuthSession.LoginAsync(_client, "careers-editor@digitalhub.test", ApiFactory.AdminPassword);
        var hrEmail = "careers-hr@digitalhub.test";
        await EnsureRoleUserAsync(hrEmail, Roles.Hr);
        var hr = await AuthSession.LoginAsync(_client, hrEmail, ApiFactory.AdminPassword);
        await EnsureRoleUserAsync("careers-none@digitalhub.test", null);
        var none = await AuthSession.LoginAsync(_client, "careers-none@digitalhub.test", ApiFactory.AdminPassword);
        await EnsureRoleUserAsync("careers-locked@digitalhub.test", Roles.Editor);
        var locked = await AuthSession.LoginAsync(_client, "careers-locked@digitalhub.test", ApiFactory.AdminPassword);
        await LockAsync("careers-locked@digitalhub.test");
        await EnsureRoleUserAsync("careers-reset@digitalhub.test", Roles.Editor);
        var reset = await AuthSession.LoginAsync(_client, "careers-reset@digitalhub.test", ApiFactory.AdminPassword);
        await FlagPasswordChangeAsync("careers-reset@digitalhub.test");

        var mismatches = new List<string>();
        foreach (var endpoint in _factory.Services.GetRequiredService<EndpointDataSource>().Endpoints.OfType<RouteEndpoint>())
        {
            var template = endpoint.RoutePattern.RawText ?? "";
            if (!template.Contains("api/v1", StringComparison.Ordinal) || template.Contains("examples", StringComparison.Ordinal))
                continue;
            var methods = endpoint.Metadata.GetMetadata<HttpMethodMetadata>()?.HttpMethods ?? ["GET"];
            var anonymous = endpoint.Metadata.GetMetadata<Microsoft.AspNetCore.Authorization.IAllowAnonymous>() is not null;
            var passwordChangeAllowed = endpoint.Metadata.GetMetadata<DigitalHub.Api.Auth.AllowedBeforePasswordChangeAttribute>() is not null;
            var collections = template.Contains("{collection}", StringComparison.Ordinal) ? new[] { "pages", "vacancies" } : new string?[] { null };
            foreach (var collection in collections)
            {
                var path = "/" + template.TrimStart('/');
                path = System.Text.RegularExpressions.Regex.Replace(path, "\\{[^}]*:guid\\}", "11111111-1111-4111-8111-111111111111");
                path = path.Replace("{collection}", collection ?? "pages", StringComparison.Ordinal);
                path = path.Replace("{id}", "11111111-1111-4111-8111-111111111111", StringComparison.Ordinal);
                path = System.Text.RegularExpressions.Regex.Replace(path, "\\{[^}]+\\}", "x");
                foreach (var method in methods)
                {
                    await Check(admin, "admin", method, path, collection, anonymous, passwordChangeAllowed, mismatches);
                    await Check(editor, "editor", method, path, collection, anonymous, passwordChangeAllowed, mismatches);
                    await Check(hr, "hr", method, path, collection, anonymous, passwordChangeAllowed, mismatches);
                    await Check(none, "none", method, path, collection, anonymous, passwordChangeAllowed, mismatches);
                    await Check(locked, "deactivated", method, path, collection, anonymous, passwordChangeAllowed, mismatches);
                    await Check(reset, "must-change", method, path, collection, anonymous, passwordChangeAllowed, mismatches);
                }
            }
        }

        Assert.True(mismatches.Count == 0, string.Join("\n", mismatches));
    }

    private async Task Check(AuthSession session, string role, string method, string path, string? collection, bool anonymous, bool passwordChangeAllowed, List<string> mismatches)
    {
        var response = await _client.SendAsync(session.Authorized(new HttpMethod(method), path));
        var status = response.StatusCode;
        var body = await response.Content.ReadAsStringAsync();
        var expected = Expected(role, method, path, collection, anonymous, passwordChangeAllowed, status, body);
        if (!expected)
            mismatches.Add($"{role} {method} {path} -> {(int)status} {body}");
    }

    private static bool Expected(string role, string method, string path, string? collection, bool anonymous, bool passwordChangeAllowed, HttpStatusCode status, string body)
    {
        if (path.StartsWith("/api/v1/build", StringComparison.Ordinal))
            return status == HttpStatusCode.Unauthorized;
        if (anonymous)
            return status != HttpStatusCode.Forbidden;
        if (role == "deactivated")
            return status == HttpStatusCode.Unauthorized;
        if (role == "must-change")
        {
            if (passwordChangeAllowed)
                return status != HttpStatusCode.Forbidden || !body.Contains("password_change_required", StringComparison.Ordinal);
            if (EditorBlocked(method, path))
                return status == HttpStatusCode.Forbidden;
            return status == HttpStatusCode.Forbidden && body.Contains("password_change_required", StringComparison.Ordinal);
        }
        if (role == "none")
            return status == HttpStatusCode.Forbidden;
        if (role == "hr")
            return HrAllowed(method, path) ? status != HttpStatusCode.Forbidden : status == HttpStatusCode.Forbidden;
        if (role == "editor")
            return EditorBlocked(method, path) ? status == HttpStatusCode.Forbidden : status != HttpStatusCode.Forbidden;
        if (path.StartsWith("/api/v1/applications", StringComparison.Ordinal))
            return status == HttpStatusCode.Forbidden;
        return status != HttpStatusCode.Forbidden;
    }

    private static bool HrAllowed(string method, string path)
    {
        if (method == "GET" && path is "/api/v1/applications" or "/api/v1/vacancies" or "/api/v1/auth/me")
            return true;
        if (method == "POST" && path == "/api/v1/auth/change-password")
            return true;
        if (method == "GET" && VacancyItem.IsMatch(path))
            return true;
        return method == "POST" && path.EndsWith("/end", StringComparison.Ordinal) && path.StartsWith("/api/v1/vacancies/", StringComparison.Ordinal);
    }

    private static bool EditorBlocked(string method, string path) =>
        path.StartsWith("/api/v1/users", StringComparison.Ordinal)
        || path.StartsWith("/api/v1/audit", StringComparison.Ordinal)
        || path.StartsWith("/api/v1/applications", StringComparison.Ordinal)
        || (method == "PUT" && path == "/api/v1/settings")
        || (method == "DELETE" && (MediaItem.IsMatch(path) || ContentItem.IsMatch(path)));

    private static readonly System.Text.RegularExpressions.Regex VacancyItem = new("^/api/v1/vacancies/[0-9a-fA-F-]{36}$", System.Text.RegularExpressions.RegexOptions.CultureInvariant);
    private static readonly System.Text.RegularExpressions.Regex MediaItem = new("^/api/v1/media/[0-9a-fA-F-]{36}$", System.Text.RegularExpressions.RegexOptions.CultureInvariant);
    private static readonly System.Text.RegularExpressions.Regex ContentItem = new("^/api/v1/(pages|services|partners|case-studies|blog-posts|vacancies|team-members|news-items)/[0-9a-fA-F-]{36}$", System.Text.RegularExpressions.RegexOptions.CultureInvariant);

    private async Task EnsureRoleUserAsync(string email, string? role)
    {
        using var scope = _factory.Services.CreateScope();
        var users = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
        var existing = await users.FindByEmailAsync(email);
        if (existing is null)
        {
            existing = new ApplicationUser { UserName = email, Email = email, EmailConfirmed = true };
            Assert.True((await users.CreateAsync(existing, ApiFactory.AdminPassword)).Succeeded);
        }

        if (role is not null && !await users.IsInRoleAsync(existing, role))
            Assert.True((await users.AddToRoleAsync(existing, role)).Succeeded);
    }

    private async Task LockAsync(string email)
    {
        using var scope = _factory.Services.CreateScope();
        var users = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
        var user = await users.FindByEmailAsync(email);
        user!.LockoutEnabled = true;
        user.LockoutEnd = DateTimeOffset.MaxValue;
        Assert.True((await users.UpdateAsync(user)).Succeeded);
    }

    private async Task FlagPasswordChangeAsync(string email)
    {
        using var scope = _factory.Services.CreateScope();
        var users = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
        var user = await users.FindByEmailAsync(email);
        user!.MustChangePassword = true;
        Assert.True((await users.UpdateAsync(user)).Succeeded);
    }

    private async Task EnsureCareersAddressAsync() => await SetMailboxAsync("careers@digitalhub.test", null);

    private async Task SetMailboxAsync(string? careers, string? email)
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ContentDbContext>();
        var settings = await db.SiteSettings.FirstOrDefaultAsync();
        if (settings is null)
        {
            settings = new SiteSettings { Id = Guid.NewGuid() };
            db.SiteSettings.Add(settings);
        }

        settings.CareersEmail = careers;
        if (email is not null)
            settings.Email = email;
        await db.SaveChangesAsync();
    }

    private async Task<Guid> PublishedVacancyAsync()
    {
        var admin = await AuthSession.LoginAsync(_client, ApiFactory.AdminEmail, ApiFactory.AdminPassword);
        var suffix = Guid.NewGuid().ToString("N")[..8];
        var created = await _client.SendAsync(Json(admin, HttpMethod.Post, "/api/v1/vacancies", new { slug = "apply-" + suffix, title = "Apply " + suffix, fields = new { summary = "A role." } }));
        var createdBody = await created.Content.ReadAsStringAsync();
        Assert.True(created.StatusCode == HttpStatusCode.Created, createdBody);
        var json = JsonDocument.Parse(createdBody).RootElement;
        var id = json.GetProperty("id").GetGuid();
        var published = await _client.SendAsync(Json(admin, HttpMethod.Post, "/api/v1/vacancies/" + id + "/publish", new { version = json.GetProperty("version").GetInt32() }));
        Assert.Equal(HttpStatusCode.OK, published.StatusCode);
        return id;
    }

    private async Task<int> VacancyVersionAsync(AuthSession session, Guid id)
    {
        var response = await _client.SendAsync(session.Authorized(HttpMethod.Get, "/api/v1/vacancies/" + id));
        return JsonDocument.Parse(await response.Content.ReadAsStringAsync()).RootElement.GetProperty("version").GetInt32();
    }

    private static HttpRequestMessage Json(AuthSession session, HttpMethod method, string url, object body)
    {
        var request = session.Authorized(method, url);
        request.Content = JsonContent.Create(body);
        return request;
    }

    private static string UniqueEmail(string label) => label + "-" + Guid.NewGuid().ToString("N")[..8] + "@digitalhub.test";
}

public sealed class ApplyDedupeTests
{
    [Fact]
    public void Old_entries_and_the_overflow_are_dropped()
    {
        var clock = new FakeClock();
        var dedupe = new ApplyDedupe(clock);
        dedupe.Remember("old");
        clock.Advance(ApplyDedupe.Window);
        Assert.False(dedupe.RecentlySeen("old"));
        Assert.Equal(0, dedupe.Count);

        for (var index = 0; index < ApplyDedupe.MaxEntries + 25; index++)
        {
            clock.Advance(TimeSpan.FromTicks(1));
            dedupe.Remember("key-" + index);
        }

        Assert.Equal(ApplyDedupe.MaxEntries, dedupe.Count);
        Assert.False(dedupe.RecentlySeen("key-0"));
        Assert.True(dedupe.RecentlySeen("key-" + (ApplyDedupe.MaxEntries + 24)));
    }
}
