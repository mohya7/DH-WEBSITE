/*
 * ISO-5 H-1 to H-3: the end-to-end harness's settings for the public forms API
 * (e2e/env.ts). The public API runs as dh_public_forms on DigitalHubContent_E2e
 * only, with an allow-listed environment that carries no Auth setting and no
 * other connection string, and on ports of its own.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { assertPublicApiEnv, publicApiProcessEnv, publicFormsConnectionString } from "../e2e/env";

const forms = "Server=localhost,1433;Database=DigitalHubContent;User ID=dh_public_forms;Password=forms-test-only;Encrypt=True;TrustServerCertificate=True";

describe("the public forms connection for the end-to-end run (H-1)", () => {
  it("is rewritten to DigitalHubContent_E2e and keeps the dh_public_forms login", () => {
    expect(publicFormsConnectionString(forms)).toBe(forms.replace("Database=DigitalHubContent;", "Database=DigitalHubContent_E2e;"));
    const uid = "Server=.;Initial Catalog=DigitalHubContent;UID=dh_public_forms;PWD=forms-test-only";
    expect(publicFormsConnectionString(uid)).toBe("Server=.;Initial Catalog=DigitalHubContent_E2e;UID=dh_public_forms;PWD=forms-test-only");
  });

  it("refuses Windows or directory sign-in, any other login, and any other database", () => {
    // The good value passes, so the refusals below are the check's, not a blanket throw.
    expect(publicFormsConnectionString(forms)).toContain("Database=DigitalHubContent_E2e;");
    const refused = [
      `${forms};Integrated Security=true`,
      `${forms};Integrated Security=SSPI`,
      `${forms};integrated  security = yes`,
      `${forms};Trusted_Connection=yes`,
      `${forms};Authentication=Active Directory Integrated`,
      "Server=localhost;Database=DigitalHubContent;Password=x",
      forms.replace("dh_public_forms", "dh_content_app"),
      forms.replace("dh_public_forms", "sa"),
      forms.replace("Database=DigitalHubContent;", "Database=DigitalHubContent_Test;"),
      "",
    ];
    for (const value of refused) {
      expect(() => publicFormsConnectionString(value), value).toThrow();
    }
    // Errors name the stage, never the value.
    try {
      publicFormsConnectionString(forms.replace("dh_public_forms", "sa"));
    } catch (error) {
      expect(String(error)).not.toContain("forms-test-only");
    }
  });
});

describe("the public API's process environment (H-2)", () => {
  const parent: NodeJS.ProcessEnv = {
    PATH: "/usr/bin",
    Auth__SigningKey: "parent-signing-key",
    AUTH__Other: "x",
    "Auth:SigningKey": "parent-signing-key",
    ASPNETCORE_Auth__SigningKey: "parent-signing-key",
    DOTNET_ConnectionStrings__ContentAdmin: "Server=.;Database=DigitalHubContent;User ID=sa;Password=x",
    ConnectionStrings__Content: "Server=.;Database=DigitalHubContent;User ID=dh_content_app;Password=x",
    ConnectionStrings__ContentAdmin: "Server=.;Database=DigitalHubContent;User ID=sa;Password=x",
    ConnectionStrings__PublicForms: forms,
    AllowedHosts: "*",
    ForwardedHeaders__KnownProxies__0: "10.0.0.1",
  };

  it("keeps only the allow-listed variables and sets the harness's own settings", () => {
    const env = publicApiProcessEnv(parent);
    expect(Object.keys(env).sort()).toEqual([
      "ASPNETCORE_ENVIRONMENT",
      "ASPNETCORE_URLS",
      "AllowedHosts",
      "ArtifactsPath",
      "ConnectionStrings__PublicForms",
      "Contact__PermitLimit",
      "Email__Host",
      "ForwardedHeaders__KnownProxies__0",
      "PATH",
      "UseArtifactsOutput",
    ].sort());
    expect(env.PATH).toBe("/usr/bin");
    expect(env.ASPNETCORE_ENVIRONMENT).toBe("Production");
    expect(env.ASPNETCORE_URLS).toBe("http://127.0.0.1:5098");
    expect(env.ConnectionStrings__PublicForms).toBe(publicFormsConnectionString(forms));
    expect(env.AllowedHosts).toBe("127.0.0.1");
    expect(env.ForwardedHeaders__KnownProxies__0).toBe("127.0.0.1");
    expect(env.Contact__PermitLimit).toBe("1000");
    expect(env.Email__Host).toBe("");
    expect(env.UseArtifactsOutput).toBe("true");
    expect(env.ArtifactsPath).toMatch(/artifacts[\\/]e2e$/);
    expect(JSON.stringify(env)).not.toMatch(/parent-signing-key|dh_content_app|User ID=sa/);
  });

  it("refuses an environment that carries an Auth setting or another connection string", () => {
    const env = publicApiProcessEnv(parent);
    expect(() => assertPublicApiEnv(env)).not.toThrow();
    for (const key of ["DOTNET_Auth__X", "Auth__SigningKey", "auth:x", "ASPNETCORE_ConnectionStrings__Content", "ConnectionStrings:ContentAdmin", "connectionstrings__content"]) {
      expect(() => assertPublicApiEnv({ ...env, [key]: "x" }), key).toThrow();
    }
  });
});

describe("the end-to-end ports (H-3)", () => {
  const names = ["DH_E2E_API_PORT", "DH_E2E_STUDIO_PORT", "DH_E2E_PUBLIC_API_PORT", "DH_E2E_WEBSITE_PORT", "DH_E2E_SITE_URL"];
  const saved = Object.fromEntries(names.map((name) => [name, process.env[name]]));

  afterEach(() => {
    for (const name of names) {
      if (saved[name] === undefined) delete process.env[name];
      else process.env[name] = saved[name];
    }
    vi.resetModules();
  });

  it("are four different ports by default", async () => {
    for (const name of names) delete process.env[name];
    vi.resetModules();
    const env = await import("../e2e/env");
    expect([env.e2eApiPort, env.e2eStudioPort, env.e2ePublicApiPort, env.e2eWebsitePort]).toEqual(["5099", "5174", "5098", "5175"]);
    expect(new Set([env.e2eApiPort, env.e2eStudioPort, env.e2ePublicApiPort, env.e2eWebsitePort]).size).toBe(4);
    expect(env.e2ePublicApiOrigin).toBe("http://127.0.0.1:5098");
    expect(env.e2eWebsiteOrigin).toBe("http://127.0.0.1:5175");
  });

  it("follow DH_E2E_PUBLIC_API_PORT and DH_E2E_WEBSITE_PORT", async () => {
    process.env.DH_E2E_PUBLIC_API_PORT = "4298";
    process.env.DH_E2E_WEBSITE_PORT = "4277";
    vi.resetModules();
    const env = await import("../e2e/env");
    expect(env.e2ePublicApiOrigin).toBe("http://127.0.0.1:4298");
    expect(env.e2eWebsiteOrigin).toBe("http://127.0.0.1:4277");
  });
});
