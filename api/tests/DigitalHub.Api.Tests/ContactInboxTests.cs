using System.Net;
using System.Text.Json;
using DigitalHub.Api.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace DigitalHub.Api.Tests;

/// <summary>
/// ISO-4 C-1 and C-2: the Studio's contact inbox. These were in the admin
/// PublicContactTests, seeded through the admin contact route, which ISO-4 removes.
/// The rows are now inserted through ContentDbContext, as the public forms API stores
/// them, and removed afterwards.
/// </summary>
[Collection("SqlServer")]
public sealed class ContactInboxTests : IClassFixture<ApiFactory>
{
    private const string Script = "<script>alert(1)</script> Please call about a programme.";

    private readonly ApiFactory _factory;
    private readonly HttpClient _client;

    public ContactInboxTests(ApiFactory factory)
    {
        _factory = factory;
        _client = factory.CreateClient();
    }

    [Fact]
    public async Task New_count_returns_only_new_enquiries_for_studio()
    {
        var admin = await AuthSession.LoginAsync(_client, ApiFactory.AdminEmail, ApiFactory.AdminPassword);
        Assert.Equal(HttpStatusCode.OK, admin.Status);
        var before = await NewCountAsync(admin);

        var id = await InsertAsync("count-" + Guid.NewGuid().ToString("N")[..8], "We would like to talk about a digital transformation programme.");
        try
        {
            Assert.Equal(before + 1, await NewCountAsync(admin));
        }
        finally
        {
            await RemoveAsync(id);
        }
    }

    [Fact]
    public async Task A_script_in_a_contact_message_is_returned_unchanged_to_the_studio()
    {
        var marker = "xss-" + Guid.NewGuid().ToString("N")[..8];
        var id = await InsertAsync(marker, Script);
        try
        {
            var admin = await AuthSession.LoginAsync(_client, ApiFactory.AdminEmail, ApiFactory.AdminPassword);
            Assert.Equal(HttpStatusCode.OK, admin.Status);

            var list = await _client.SendAsync(admin.Authorized(HttpMethod.Get, "/api/v1/contact-requests?search=" + marker));
            Assert.Equal(HttpStatusCode.OK, list.StatusCode);
            var item = Assert.Single(JsonDocument.Parse(await list.Content.ReadAsStringAsync()).RootElement.GetProperty("items").EnumerateArray());
            Assert.Equal(id, item.GetProperty("id").GetGuid());

            var detail = await _client.SendAsync(admin.Authorized(HttpMethod.Get, "/api/v1/contact-requests/" + id));
            Assert.Equal(HttpStatusCode.OK, detail.StatusCode);
            var body = JsonDocument.Parse(await detail.Content.ReadAsStringAsync()).RootElement;
            Assert.Equal(Script, body.GetProperty("message").GetString());
        }
        finally
        {
            await RemoveAsync(id);
        }
    }

    private async Task<int> NewCountAsync(AuthSession admin)
    {
        var response = await _client.SendAsync(admin.Authorized(HttpMethod.Get, "/api/v1/contact-requests/new-count"));
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return JsonDocument.Parse(await response.Content.ReadAsStringAsync()).RootElement.GetProperty("count").GetInt32();
    }

    private async Task<Guid> InsertAsync(string marker, string message)
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ContentDbContext>();
        var request = new ContactRequest
        {
            Id = Guid.NewGuid(),
            Name = marker,
            Organization = "Digital Hub",
            Role = "Buyer",
            Email = marker + "@example.com",
            Situation = "gov",
            Message = message,
            Status = "new",
            CreatedAt = DateTime.UtcNow,
        };
        db.ContactRequests.Add(request);
        await db.SaveChangesAsync();
        return request.Id;
    }

    private async Task RemoveAsync(Guid id)
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ContentDbContext>();
        await db.ContactRequests.Where(request => request.Id == id).ExecuteDeleteAsync();
    }
}
