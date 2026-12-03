namespace DigitalHub.Api.Infrastructure;

/// <summary>
/// ISO-4 c1 stub (plan 5.0, approval C-4): the shape of the shared AllowedHosts
/// check, so the red tests compile and fail on their own assertions. IsStrict is
/// real; the two Check methods do not check yet. The next commit moves the public
/// API's check here unchanged.
/// </summary>
public static class AllowedHostsSetting
{
    public const string Key = "AllowedHosts";

    public static bool IsStrict(IHostEnvironment environment) =>
        !environment.IsDevelopment() && !environment.IsEnvironment("Testing");

    public static void Check(IConfiguration configuration, IHostEnvironment environment)
    {
    }

    public static void Check(string? value)
    {
    }
}
