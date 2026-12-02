/*
 * ISO-5 S-1 to S-7: the test server's model of the generated web.config's one
 * proxy rule (tools/public-forms-proxy.mjs, used by tools/serve-built.mjs).
 *
 * It takes the one outbound target from out/web.config (plan 3.3), matches the
 * rule's pattern against the raw request path, forwards only to loopback, never
 * to itself, and survives an upstream that is not there. Servers in this file
 * listen on 127.0.0.1, ports 4291 to 4295.
 */
import http from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { renderWebConfig } from "../src/iis/web-config";
import { createPublicFormsProxy, forwardTarget, isLoopbackTarget, outboundRule } from "../tools/public-forms-proxy.mjs";

const publicFormsApi = "http://127.0.0.1:5098";
const pattern = "^api/v1/public/([a-z]+)$";

/** A minimal web.config around the given rules, for the refusals. */
function config(...rules: string[]): string {
  return `<?xml version="1.0" encoding="utf-8"?>
<configuration>
  <system.webServer>
    <rewrite>
      <rules>
${rules.join("\n")}
      </rules>
    </rewrite>
  </system.webServer>
</configuration>
`;
}

function ruleXml(name: string, type: string, url: string, match = pattern): string {
  return `        <rule name="${name}" stopProcessing="true">
          <match url="${match}" ignoreCase="false" />
          <action type="${type}" url="${url}" />
        </rule>`;
}

const cleanUrls = ruleXml("Clean URLs", "Rewrite", "{R:1}.html", "^(.+?)/?$");
const redirectRule = ruleXml("Redirect /old", "Redirect", "/new", "^old/?$");
const forms = (target: string) => ruleXml("Public forms API", "Rewrite", `${target}/api/v1/public/{R:1}`);

const notForwarded = [
  "api/v1/auth/login",
  "api/v1/settings",
  "api/v1/build/content",
  "health",
  "API/v1/public/contact",
  "api/v1/publicx",
  "api/v1/public/",
  "api/v1/public/contact/",
  "api/v1/public/..%2F..%2Fauth%2Flogin",
  "api/v1/public/../../auth/login",
  "api/v1/public/%2e%2e/x",
  "api/v1/public/contact%3Fx",
  "api/v1/public/contact%23x",
  "api/v1/public/%252e%252e",
  "api/v1/public/a%5Cb",
  "api/v1/public/a\\b",
];

const servers: http.Server[] = [];
afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => new Promise<void>((resolve) => server.close(() => resolve()))));
});

function listen(port: number, handler: http.RequestListener): Promise<http.Server> {
  return new Promise((resolve, reject) => {
    const server = http.createServer(handler);
    servers.push(server);
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => resolve(server));
  });
}

/** A test server like serve-built.mjs: the proxy first, then a stand-in for the files. */
function site(xml: string, port: number): Promise<http.Server> {
  const proxy = createPublicFormsProxy({ xml, ownPort: port });
  return listen(port, (request, response) => {
    if (proxy(request, response)) return;
    response.writeHead(200, { "Content-Type": "text/plain" }).end("static");
  });
}

interface Reply {
  status: number;
  headers: http.IncomingHttpHeaders;
  body: string;
}

/** node:http, because fetch will not send Host, Connection, TE, Upgrade or Keep-Alive. */
function send(port: number, method: string, target: string, headers: http.OutgoingHttpHeaders = {}, body = ""): Promise<Reply> {
  return new Promise((resolve, reject) => {
    const request = http.request({ host: "127.0.0.1", port, method, path: target, headers, agent: false }, (response) => {
      const chunks: Buffer[] = [];
      response.on("data", (chunk: Buffer) => chunks.push(chunk));
      response.on("end", () => resolve({ status: response.statusCode ?? 0, headers: response.headers, body: Buffer.concat(chunks).toString("utf8") }));
      response.on("error", reject);
    });
    request.on("error", reject);
    request.end(body);
  });
}

describe("the public forms proxy in the test server", () => {
  it("S-1 takes the rule from the generated web.config: W-1's pattern and target", () => {
    const rule = outboundRule(renderWebConfig([], { publicFormsApi }));
    expect(rule).toEqual({
      name: "Public forms API",
      pattern,
      ignoreCase: false,
      target: "http://127.0.0.1:5098/api/v1/public/{R:1}",
    });
  });

  it("S-2 refuses a config with no outbound target, with two, with a //host or {HTTP_HOST} target, or with type=\"Proxy\"", () => {
    const good = forms("http://127.0.0.1:5098");
    expect(outboundRule(config(good, redirectRule, cleanUrls)).name).toBe("Public forms API");
    expect(() => outboundRule(config(redirectRule, cleanUrls))).toThrow(/no outbound target/);
    expect(() => outboundRule(config(good, forms("http://127.0.0.1:5097"), cleanUrls))).toThrow(/2 outbound targets/);
    expect(() => outboundRule(config(good, ruleXml("Redirect /x", "Redirect", "//evil.example/x", "^x$"), cleanUrls))).toThrow(/2 outbound targets/);
    expect(() => outboundRule(config(ruleXml("Public forms API", "Rewrite", "//evil.example/api/v1/public/{R:1}"), cleanUrls))).toThrow(/not an absolute http\(s\) URL/);
    expect(() => outboundRule(config(ruleXml("Public forms API", "Rewrite", "{HTTP_HOST}/api/v1/public/{R:1}"), cleanUrls))).toThrow(/not an absolute http\(s\) URL/);
    expect(() => outboundRule(config(ruleXml("Public forms API", "Rewrite", "http://{HTTP_HOST}/api/v1/public/{R:1}"), cleanUrls))).toThrow(/not an absolute http\(s\) URL/);
    expect(() => outboundRule(config(ruleXml("Away", "Redirect", "https://evil.example/x", "^x$"), cleanUrls))).toThrow(/not in a type="Rewrite" rule/);
    expect(() => outboundRule(config(good, ruleXml("Farm", "Proxy", "/x", "^x$"), cleanUrls))).toThrow(/type="Proxy"/);
  });

  it("S-3 forwards the raw path and query when the rule matches, and nothing else", () => {
    const rule = outboundRule(renderWebConfig([], { publicFormsApi }));
    expect(forwardTarget(rule, "/api/v1/public/contact?x=1")).toBe("http://127.0.0.1:5098/api/v1/public/contact?x=1");
    expect(forwardTarget(rule, "/api/v1/public/apply")).toBe("http://127.0.0.1:5098/api/v1/public/apply");
    for (const raw of notForwarded) expect(forwardTarget(rule, `/${raw}`), raw).toBeNull();
  });

  it("S-4 forwards to loopback only", async () => {
    expect(isLoopbackTarget("https://forms.test.invalid/api/v1/public/{R:1}")).toBe(false);
    expect(isLoopbackTarget("http://10.0.0.5:5098/api/v1/public/{R:1}")).toBe(false);
    expect(isLoopbackTarget("http://127.0.0.1:5098/api/v1/public/{R:1}")).toBe(true);
    expect(isLoopbackTarget("http://[::1]:5098/api/v1/public/{R:1}")).toBe(true);
    expect(isLoopbackTarget("http://localhost:5098/api/v1/public/{R:1}")).toBe(true);

    await site(renderWebConfig([], { publicFormsApi: "https://forms.test.invalid" }), 4291);
    const refused = await send(4291, "POST", "/api/v1/public/contact", { "Content-Type": "application/json" }, "{}");
    expect(refused.status).toBe(502);
    expect(refused.body).toBe("public forms API unavailable");
  });

  it("S-5 answers 502 text/plain when nothing listens on the target, and keeps serving", async () => {
    await site(renderWebConfig([], { publicFormsApi: "http://127.0.0.1:4292" }), 4291);
    const failed = await send(4291, "POST", "/api/v1/public/contact", { "Content-Type": "application/json" }, "{}");
    expect(failed.status).toBe(502);
    expect(failed.headers["content-type"]).toMatch(/^text\/plain/);
    expect(failed.body).toBe("public forms API unavailable");
    const page = await send(4291, "GET", "/");
    expect(page.status).toBe(200);
    expect(page.body).toBe("static");
  });

  it("S-6 refuses at startup a target that is the server itself", () => {
    for (const target of ["http://127.0.0.1:4293", "http://localhost:4293", "http://[::1]:4293"]) {
      expect(() => createPublicFormsProxy({ xml: renderWebConfig([], { publicFormsApi: target }), ownPort: 4293 }), target).toThrow(/itself/);
    }
    expect(() => createPublicFormsProxy({ xml: renderWebConfig([], { publicFormsApi: "http://127.0.0.1:4294" }), ownPort: 4293 })).not.toThrow();
  });

  it("S-7 keeps Host, appends X-Forwarded-For, drops hop-by-hop headers both ways, and streams the body and status", async () => {
    let seen: { url: string; headers: http.IncomingHttpHeaders; body: string } | null = null;
    const upstream = await listen(4294, (request, response) => {
      const chunks: Buffer[] = [];
      request.on("data", (chunk: Buffer) => chunks.push(chunk));
      request.on("end", () => {
        seen = { url: request.url ?? "", headers: request.headers, body: Buffer.concat(chunks).toString("utf8") };
        response.writeHead(201, {
          "Content-Type": "application/json",
          "X-Kept": "yes",
          "X-Hop": "dropped",
          Connection: "X-Hop",
          "Keep-Alive": "timeout=99",
          "Proxy-Authenticate": "Basic realm=x",
        });
        response.end('{"ok":true}');
      });
    });
    expect((upstream.address() as AddressInfo).port).toBe(4294);
    await site(renderWebConfig([], { publicFormsApi: "http://127.0.0.1:4294" }), 4295);

    const reply = await send(
      4295,
      "POST",
      "/api/v1/public/contact?x=1",
      {
        Host: "website.test.invalid",
        "Content-Type": "application/json",
        "X-Forwarded-For": "203.0.113.7",
        Connection: "keep-alive, X-Custom-Hop",
        "X-Custom-Hop": "dropped",
        "Keep-Alive": "timeout=7",
        TE: "trailers",
        Trailer: "X-Checksum",
        Upgrade: "h2c",
        "Proxy-Authorization": "Basic dXNlcjpwYXNz",
        "X-Kept": "yes",
      },
      '{"name":"proxy"}',
    );

    expect(reply.status).toBe(201);
    expect(reply.body).toBe('{"ok":true}');
    expect(reply.headers["x-kept"]).toBe("yes");
    expect(reply.headers["x-hop"]).toBeUndefined();
    expect(reply.headers["proxy-authenticate"]).toBeUndefined();
    expect(reply.headers["keep-alive"]).not.toBe("timeout=99");

    expect(seen).not.toBeNull();
    const upstreamSaw = seen as unknown as { url: string; headers: http.IncomingHttpHeaders; body: string };
    expect(upstreamSaw.url).toBe("/api/v1/public/contact?x=1");
    expect(upstreamSaw.body).toBe('{"name":"proxy"}');
    expect(upstreamSaw.headers.host).toBe("website.test.invalid");
    expect(upstreamSaw.headers["x-forwarded-for"]).toBe("203.0.113.7, 127.0.0.1");
    expect(upstreamSaw.headers["x-kept"]).toBe("yes");
    for (const name of ["x-custom-hop", "keep-alive", "te", "trailer", "upgrade", "proxy-authorization"]) {
      expect(upstreamSaw.headers[name], name).toBeUndefined();
    }
    // The proxy's own connection to the API may say keep-alive or close; never the client's list.
    expect([undefined, "keep-alive", "close"]).toContain(upstreamSaw.headers.connection);
  });
});
