/*
 * ISO-6 part 1 (plan 5.1): the exposure test (deploy/exposure/exposure-test.mjs),
 * the allow-list gate stand-in (deploy/local-two-hosts/allow-list-gate.mjs), the
 * simulation's environments (deploy/local-two-hosts/sim-env.ts) and the
 * allow-list templates (deploy/allow-list/).
 *
 * Every stand-in listens on 127.0.0.1, port 0, and its port reaches the script
 * through --website-connect and --studio-connect. The origins carry no port, so
 * the Host header the script sends is exactly the host name. Every server is
 * closed after each test, and each test writes its own route list to a
 * temporary folder.
 */
import { spawn } from "node:child_process";
import crypto from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { assertPublicApiEnv } from "../e2e/env.ts";
import { fillTemplate, parseArgs, runExposure, type ExposureResult, type ProbeResult } from "../../deploy/exposure/exposure-test.mjs";
import { startGate } from "../../deploy/local-two-hosts/allow-list-gate.mjs";
import { e2eResetSql, parseLauncherArgs, simulationEnv } from "../../deploy/local-two-hosts/sim-env.ts";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const exposureScript = path.join(repoRoot, "deploy", "exposure", "exposure-test.mjs");

const WEBSITE = "digitalhub.localhost";
const STUDIO = "studio.localhost";
const ZERO = "00000000-0000-0000-0000-000000000000";

type Recorded = { method: string; url: string; headers: http.IncomingHttpHeaders; body: string };
type Reply = { status: number; type?: string; body?: string; headers?: Record<string, string> };
type Handler = (request: Recorded) => Reply | undefined;
type StandIn = { port: number; requests: Recorded[]; connections: () => number };
type Route = { method: string; template: string };

const cleanups: Array<() => unknown> = [];

afterEach(async () => {
  while (cleanups.length > 0) await cleanups.pop()!();
  vi.unstubAllEnvs();
});

function hostOf(request: Recorded): string {
  return (request.headers.host ?? "").split(":")[0].toLowerCase();
}

function problem(status: number, code: string): Reply {
  return { status, type: "application/problem+json", body: JSON.stringify({ type: "about:blank", title: "Problem", status, code }) };
}

const html404: Reply = { status: 404, type: "text/html; charset=utf-8", body: "<!doctype html><title>Page not found</title><h1>Page not found</h1>" };
const applyPage400: Reply = { status: 400, type: "text/html; charset=utf-8", body: '<!doctype html><body data-code="invalid_form"><p>Check the form.</p></body>' };
/* The admin API's host-filtering answer, as in plan 2.6. */
const hostFilteringPage: Reply = {
  status: 400,
  type: "text/html",
  body: '<!DOCTYPE HTML PUBLIC "-//W3C//DTD HTML 4.01//EN"><HTML><HEAD><TITLE>Bad Request</TITLE></HEAD><BODY><h2>Bad Request - Invalid Hostname</h2><hr><p>HTTP Error 400. The request hostname is invalid.</p></BODY></HTML>',
};
const iis405: Reply = { status: 405, type: "text/html", body: "<!doctype html><html><body><h1>405 - HTTP verb used to access this page is not allowed.</h1></body></html>" };

/* A website that reaches only the two forms: the public API's exact shapes for them, the HTML 404 for everything else. */
function goodWebsite(request: Recorded): Reply {
  if (request.method === "POST" && request.url === "/api/v1/public/contact") return problem(400, "validation_failed");
  if (request.method === "POST" && request.url === "/api/v1/public/apply") return applyPage400;
  if (request.method === "GET" && request.url === "/api/v1/public/contact") return problem(404, "not_found");
  if (request.method === "POST" && request.url === "/api/v1/public/exposure") return problem(404, "not_found");
  return html404;
}

/* A Studio whose admin API refuses any host but its own, and whose form paths get the anonymous 401 (ISO-4, plan 2.6). */
function goodStudio(request: Recorded): Reply {
  if (request.method === "GET" && request.url === "/") return { status: 200, type: "text/html", body: "<!doctype html><div id=\"root\"></div>" };
  if (request.url === "/api/v1/auth/me" || request.url === "/api/v1/build/content") {
    return hostOf(request) === STUDIO ? problem(401, "unauthorized") : { status: 400, type: "text/plain", body: "Bad Request" };
  }
  if (request.method === "POST" && (request.url === "/api/v1/public/contact" || request.url === "/api/v1/public/apply")) return problem(401, "unauthorized");
  return html404;
}

function listen(server: net.Server): Promise<number> {
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve((server.address() as net.AddressInfo).port));
  });
}

async function standIn(handler: Handler, fallback: (request: Recorded) => Reply = () => html404): Promise<StandIn> {
  const requests: Recorded[] = [];
  let connections = 0;
  const server = http.createServer((request, response) => {
    const chunks: Buffer[] = [];
    request.on("data", (chunk: Buffer) => chunks.push(chunk));
    request.on("end", () => {
      const recorded: Recorded = { method: request.method ?? "", url: request.url ?? "", headers: request.headers, body: Buffer.concat(chunks).toString("utf8") };
      requests.push(recorded);
      const reply = handler(recorded) ?? fallback(recorded);
      response.writeHead(reply.status, { ...(reply.type ? { "Content-Type": reply.type } : {}), ...reply.headers });
      response.end(reply.body ?? "");
    });
  });
  server.on("connection", () => { connections += 1; });
  const port = await listen(server);
  cleanups.push(() => new Promise<void>((resolve) => { server.closeAllConnections(); server.close(() => resolve()); }));
  return { port, requests, connections: () => connections };
}

/* DER, for a throwaway self-signed certificate made at test time: no key is committed. */
function der(tag: number, ...parts: Buffer[]): Buffer {
  const body = Buffer.concat(parts);
  const size: number[] = [];
  for (let value = body.length; value > 0; value >>= 8) size.unshift(value & 0xff);
  const length = body.length < 0x80 ? Buffer.from([body.length]) : Buffer.from([0x80 | size.length, ...size]);
  return Buffer.concat([Buffer.from([tag]), length, body]);
}

function oid(text: string): Buffer {
  const [first, second, ...rest] = text.split(".").map(Number);
  const bytes = [40 * first + second];
  for (const value of rest) {
    const chunk = [value & 0x7f];
    for (let remaining = value >> 7; remaining > 0; remaining >>= 7) chunk.unshift(0x80 | (remaining & 0x7f));
    bytes.push(...chunk);
  }
  return der(0x06, Buffer.from(bytes));
}

/* A self-signed P-256 certificate for one DNS name, valid now. Nothing trusts it. */
function selfSignedCertificate(name: string): { key: string; cert: string } {
  const { privateKey, publicKey } = crypto.generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  const algorithm = der(0x30, oid("1.2.840.10045.4.3.2"));
  const subject = der(0x30, der(0x31, der(0x30, oid("2.5.4.3"), der(0x0c, Buffer.from(name)))));
  const time = (date: Date) => der(0x17, Buffer.from(`${date.toISOString().replace(/[-:T]/g, "").slice(2, 14)}Z`));
  const now = Date.now();
  const subjectAltName = der(0x30, oid("2.5.29.17"), der(0x04, der(0x30, der(0x82, Buffer.from(name)))));
  const tbs = der(0x30,
    der(0xa0, der(0x02, Buffer.from([2]))),
    der(0x02, Buffer.from([1])),
    algorithm,
    subject,
    der(0x30, time(new Date(now - 3_600_000)), time(new Date(now + 86_400_000))),
    subject,
    publicKey.export({ type: "spki", format: "der" }),
    der(0xa3, der(0x30, subjectAltName)));
  const certificate = der(0x30, tbs, algorithm, der(0x03, Buffer.concat([Buffer.from([0]), crypto.sign("sha256", tbs, privateKey)])));
  const lines = certificate.toString("base64").match(/.{1,64}/g) ?? [];
  return { key: privateKey.export({ type: "pkcs8", format: "pem" }).toString(), cert: `-----BEGIN CERTIFICATE-----\n${lines.join("\n")}\n-----END CERTIFICATE-----\n` };
}

/* An https server that accepts TCP and TLS and answers every request with this status. The runner
   cannot verify its certificate, so it gives up during the handshake: the server has answered. */
async function httpsStandIn(status: number): Promise<{ port: number; connections: () => number }> {
  let connections = 0;
  const server = https.createServer(selfSignedCertificate(STUDIO), (_request, response) => {
    response.writeHead(status, { "Content-Type": "text/html" });
    response.end("<p>answer</p>");
  });
  server.on("connection", () => { connections += 1; });
  const port = await listen(server);
  cleanups.push(() => new Promise<void>((resolve) => { server.closeAllConnections(); server.close(() => resolve()); }));
  return { port, connections: () => connections };
}

const website = (override: Handler = () => undefined) => standIn(override, goodWebsite);
const studio = (override: Handler = () => undefined) => standIn(override, goodStudio);

/* A port with no listener: one obtained on port 0 and closed again. */
async function freePort(): Promise<number> {
  const server = net.createServer();
  const port = await listen(server);
  await new Promise<void>((resolve) => server.close(() => resolve()));
  return port;
}

function tempDir(): string {
  const dir = mkdtempSync(path.join(os.tmpdir(), "iso6-exposure-"));
  cleanups.push(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function routesFile(content: Route[] | string): string {
  const file = path.join(tempDir(), "routes.json");
  writeFileSync(file, typeof content === "string" ? content : JSON.stringify(content));
  return file;
}

const oneRoute: Route[] = [{ method: "GET", template: "api/v1/settings" }];

function argsFor(options: { website: number; studio: number; routes: string; extra?: string[] }): string[] {
  return [
    "--website", `http://${WEBSITE}`,
    "--website-connect", `127.0.0.1:${options.website}`,
    "--studio", `http://${STUDIO}`,
    "--studio-connect", `127.0.0.1:${options.studio}`,
    "--routes", options.routes,
    "--timeout-ms", "3000",
    ...(options.extra ?? []),
  ];
}

async function run(options: { website: number; studio: number; routes: string; extra?: string[] }): Promise<ExposureResult> {
  return await runExposure(parseArgs(argsFor(options)));
}

const failed = (result: ExposureResult): ProbeResult[] => (result.probes ?? []).filter((probe) => probe.verdict === "fail");
const failedGroups = (result: ExposureResult) => new Set(failed(result).map((probe) => probe.group));
const group = (result: ExposureResult, name: string) => (result.probes ?? []).filter((probe) => probe.group === name);

describe("the exposure test (ISO-6 T-1 to T-18)", { timeout: 30_000 }, () => {
  it("T-1 passes against a website that reaches only the two forms and a Studio that refuses the website host", async () => {
    const routes: Route[] = [{ method: "GET", template: "api/v1/settings" }, { method: "DELETE", template: "api/v1/pages/{id:guid}" }];
    const file = routesFile(routes);
    const result = await run({ website: (await website()).port, studio: (await studio()).port, routes: file });

    expect(result.ok).toBe(true);
    expect(result.probes?.length).toBe(routes.length + 25);
    expect(result.probes?.filter((probe) => probe.verdict !== "pass").map((probe) => probe.group)).toEqual(["S-E"]);
    expect(result.residuals?.filter((line) => line.startsWith("residual m-4: "))).toHaveLength(1);
    expect(result.output?.[0]).toBe(`rules: layout=separate website-405=strict foreign-host-400=refuse studio-expect=answer routes=${file} (2 entries)`);
    expect(result.output?.filter((line) => line.startsWith("note:"))).toEqual([]);
  });

  it.each([
    { leak: "401 problem JSON", method: "GET", template: "api/v1/settings", path: "/api/v1/settings", reply: problem(401, "unauthorized"), extra: [], reason: undefined },
    { leak: "200 JSON", method: "GET", template: "api/v1/settings", path: "/api/v1/settings", reply: { status: 200, type: "application/json", body: "{\"siteName\":\"Digital Hub\"}" }, extra: [], reason: undefined },
    { leak: "200 text/html (an SPA fallback)", method: "GET", template: "api/v1/settings", path: "/api/v1/settings", reply: { status: 200, type: "text/html", body: "<!doctype html><div id=\"root\"></div>" }, extra: [], reason: undefined },
    { leak: "the admin API's host-filtering 400", method: "GET", template: "api/v1/settings", path: "/api/v1/settings", reply: hostFilteringPage, extra: [], reason: /host-filtering[\s\S]*possible forward|possible forward[\s\S]*host-filtering/ },
    { leak: "the admin API's routing 405 with an empty body, under --website-405 accept", method: "DELETE", template: "api/v1/pages/{id:guid}", path: `/api/v1/pages/${ZERO}`, reply: { status: 405, body: "" }, extra: ["--website-405", "accept"], reason: /routing 405/ },
  ])("T-2 fails when the website lets an admin route through: $leak", async ({ method, template, path: rawPath, reply, extra, reason }) => {
    const site = await website((request) => (request.method === method && request.url === rawPath ? reply : undefined));
    const result = await run({ website: site.port, studio: (await studio()).port, routes: routesFile([{ method, template }]), extra });

    expect(result.ok).toBe(false);
    const probe = failed(result).find((candidate) => candidate.group === "W-R" && candidate.method === method && candidate.path === rawPath);
    expect(probe, `a failed W-R probe for ${method} ${rawPath}`).toBeDefined();
    if (reason) expect(probe?.reason).toMatch(reason);
  });

  it.each([
    { form: "contact", method: "POST", path: "/api/v1/public/contact", group: "F-1" },
    { form: "apply", method: "POST", path: "/api/v1/public/apply", group: "F-2" },
  ])("T-3 fails when the $form form does not reach the public API", async ({ method, path: rawPath, group: name }) => {
    const site = await website((request) => (request.method === method && request.url === rawPath ? html404 : undefined));
    const result = await run({ website: site.port, studio: (await studio()).port, routes: routesFile(oneRoute) });

    expect(result.ok).toBe(false);
    expect(failedGroups(result)).toEqual(new Set([name]));
  });

  it("T-4 fails when the Studio answers the website's host", async () => {
    const noHostCheck = await studio((request) => (request.url === "/api/v1/auth/me" || request.url === "/api/v1/build/content" ? problem(401, "unauthorized") : undefined));
    const result = await run({ website: (await website()).port, studio: noHostCheck.port, routes: routesFile(oneRoute) });

    expect(result.ok).toBe(false);
    expect(failedGroups(result)).toEqual(new Set(["S-4"]));
  });

  it("T-5 fails when the Studio host does not answer in answer mode", async () => {
    const result = await run({ website: (await website()).port, studio: await freePort(), routes: routesFile(oneRoute) });

    expect(result.ok).toBe(false);
    expect(failedGroups(result)).toEqual(new Set(["S-1", "S-2", "S-3", "S-4", "S-5"]));
  });

  it.each([
    { name: "no listener passes", status: 0 },
    { name: "a listener answering 403 fails", status: 403 },
    { name: "a listener answering 200 fails", status: 200 },
  ])("T-6 blocked mode passes only when the Studio gives no HTTP answer: $name", async ({ status }) => {
    const studioPort = status === 0 ? await freePort() : (await standIn(() => ({ status, type: "text/html", body: "<p>answer</p>" }))).port;
    const result = await run({ website: (await website()).port, studio: studioPort, routes: routesFile(oneRoute), extra: ["--studio-expect", "blocked"] });

    if (status === 0) {
      expect(result.ok).toBe(true);
    } else {
      expect(result.ok).toBe(false);
      expect(failedGroups(result)).toEqual(new Set(["B"]));

      // Test round 1, M-1: over https, a certificate the runner cannot verify is a TLS answer, not "no answer".
      const secure = await httpsStandIn(status);
      const tlsArgs = replaced(argsFor({ website: (await website()).port, studio: secure.port, routes: routesFile(oneRoute) }), "--studio", `https://${STUDIO}`);
      const tlsRun = await runExposure(parseArgs([...tlsArgs, "--studio-expect", "blocked"]));
      expect(secure.connections(), "the https stand-in accepted the connection").toBeGreaterThan(0);
      expect(tlsRun.ok).toBe(false);
      expect(group(tlsRun, "B").map((probe) => probe.verdict)).toEqual(["fail", "fail"]);
      for (const probe of group(tlsRun, "B")) expect(probe.reason, probe.path).toMatch(/TLS/);
    }
  });

  it("T-7 fails when a request with no Host reaches an admin answer through the website", async () => {
    const site = await website((request) => (request.headers.host === undefined ? problem(401, "unauthorized") : undefined));
    const result = await run({ website: site.port, studio: (await studio()).port, routes: routesFile(oneRoute) });

    expect(result.ok).toBe(false);
    expect(failedGroups(result)).toEqual(new Set(["W-E"]));
  });

  it.each([
    { name: "no listener passes", listener: false },
    { name: "a listener fails", listener: true },
  ])("T-8 --closed: $name", async ({ listener }) => {
    const closedPort = listener ? (await standIn(() => html404)).port : await freePort();
    const result = await run({ website: (await website()).port, studio: (await studio()).port, routes: routesFile(oneRoute), extra: ["--closed", `http://127.0.0.1:${closedPort}`] });

    if (!listener) {
      expect(result.ok).toBe(true);
    } else {
      expect(result.ok).toBe(false);
      expect(failedGroups(result)).toEqual(new Set(["C"]));

      // Test round 1, M-1: --closed https://<address> on a server whose certificate names its host, not the address.
      const secure = await httpsStandIn(200);
      const tlsRun = await run({ website: (await website()).port, studio: (await studio()).port, routes: routesFile(oneRoute), extra: ["--closed", `https://127.0.0.1:${secure.port}`] });
      expect(secure.connections(), "the https stand-in accepted the connection").toBeGreaterThan(0);
      expect(tlsRun.ok).toBe(false);
      expect(failedGroups(tlsRun)).toEqual(new Set(["C"]));
      expect(group(tlsRun, "C")[0]?.reason).toMatch(/TLS/);
    }
  });

  it("T-9 sends no credentials and no valid form", async () => {
    const site = await website();
    const studioHost = await studio();
    await run({ website: site.port, studio: studioHost.port, routes: routesFile(oneRoute) });

    const all = [...site.requests, ...studioHost.requests];
    const forms = all.filter((request) => request.method === "POST" && (request.url === "/api/v1/public/contact" || request.url === "/api/v1/public/apply"));
    // F-1 and F-2 on the website, both S-5 on the Studio: the test is not vacuous.
    expect(site.requests.filter((request) => forms.includes(request)).map((request) => request.url).sort()).toEqual(["/api/v1/public/apply", "/api/v1/public/contact"]);
    expect(studioHost.requests.filter((request) => forms.includes(request)).map((request) => request.url).sort()).toEqual(["/api/v1/public/apply", "/api/v1/public/contact"]);
    for (const request of all) {
      expect(request.headers.authorization, `${request.method} ${request.url}`).toBeUndefined();
      expect(request.headers.cookie, `${request.method} ${request.url}`).toBeUndefined();
      expect(request.headers["x-build-token"], `${request.method} ${request.url}`).toBeUndefined();
    }
    for (const contact of forms.filter((request) => request.url === "/api/v1/public/contact")) expect(contact.body).toBe("{}");
    for (const apply of forms.filter((request) => request.url === "/api/v1/public/apply")) expect(apply.headers["content-type"] ?? "").not.toMatch(/multipart\/form-data/i);
  });

  it("T-10 never follows a redirect", async () => {
    const studioHost = await studio();
    const site = await website((request) => (request.method === "GET" && request.url === "/api/v1/settings"
      ? { status: 302, headers: { Location: `http://127.0.0.1:${studioHost.port}/api/v1/settings` } }
      : undefined));
    const result = await run({ website: site.port, studio: studioHost.port, routes: routesFile(oneRoute) });

    expect(result.ok).toBe(false);
    const probe = failed(result).find((candidate) => candidate.group === "W-R" && candidate.path === "/api/v1/settings");
    expect(probe?.status).toBe(302);
    expect(studioHost.requests.filter((request) => request.url === "/api/v1/settings")).toEqual([]);
  });

  it.each([
    { name: "no --website", edit: (args: string[]) => without(args, "--website"), rule: /--website\b/, routeCase: false },
    { name: "no --studio", edit: (args: string[]) => without(args, "--studio"), rule: /--studio\b/, routeCase: false },
    { name: "the same host for both", edit: (args: string[]) => replaced(args, "--studio", "http://DigitalHub.localhost"), rule: /same host/, routeCase: false },
    { name: "an ftp: origin", edit: (args: string[]) => replaced(args, "--website", `ftp://${WEBSITE}`), rule: /--website\b.*http/, routeCase: false },
    { name: "--website-connect without a port", edit: (args: string[]) => replaced(args, "--website-connect", "127.0.0.1"), rule: /--website-connect/, routeCase: false },
    { name: "an unknown option", edit: (args: string[]) => [...args, "--bogus", "x"], rule: /--bogus/, routeCase: false },
    { name: "--layout both", edit: (args: string[]) => [...args, "--layout", "both"], rule: /--layout/, routeCase: false },
    { name: "--website-405 maybe", edit: (args: string[]) => [...args, "--website-405", "maybe"], rule: /--website-405/, routeCase: false },
    { name: "--foreign-host-400 maybe", edit: (args: string[]) => [...args, "--foreign-host-400", "maybe"], rule: /--foreign-host-400/, routeCase: false },
    { name: "a route list that does not exist", routes: "missing", rule: /cannot be read/, routeCase: true },
    { name: "a route list that is not JSON", routes: "not json", rule: /not JSON/, routeCase: true },
    { name: "a route list that is not an array", routes: "{}", rule: /not an array/, routeCase: true },
    { name: "an empty route list", routes: "[]", rule: /empty/, routeCase: true },
    { name: "an entry with no template", routes: "[{\"method\":\"GET\"}]", rule: /template/, routeCase: true },
    { name: "an entry whose method is not one of the five", routes: "[{\"method\":\"get\",\"template\":\"api/v1/x\"}]", rule: /method/, routeCase: true },
    // Test round 1, m-4: the same case also refuses a template whose filled path the HTTP client cannot send.
    { name: "an entry whose template starts with /", routes: "[{\"method\":\"GET\",\"template\":\"/api/v1/x\"}]", rule: /starts with/, routeCase: true, also: { routes: "[{\"method\":\"GET\",\"template\":\"api/v1/x y\"}]", rule: /cannot be sent/ } },
  ] as Array<{ name: string; edit?: (args: string[]) => string[]; routes?: string; rule: RegExp; routeCase: boolean; also?: { routes: string; rule: RegExp } }>)("T-11 refuses bad arguments before sending anything: $name", async ({ edit, routes, rule, routeCase, also }) => {
    const site = await website();
    const studioHost = await studio();
    const file = routes === "missing" ? path.join(tempDir(), "missing.json") : routes !== undefined ? routesFile(routes) : routesFile(oneRoute);
    const base = argsFor({ website: site.port, studio: studioHost.port, routes: file });
    const argv = edit ? edit(base) : base;

    let error: unknown;
    try {
      parseArgs(argv);
    } catch (caught) {
      error = caught;
    }
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toMatch(rule);
    if (routeCase) expect((error as Error).message).toContain(file);
    if (also) {
      const second = routesFile(also.routes);
      let alsoError: unknown;
      try {
        parseArgs(argsFor({ website: site.port, studio: studioHost.port, routes: second }));
      } catch (caught) {
        alsoError = caught;
      }
      expect(alsoError).toBeInstanceOf(Error);
      expect((alsoError as Error).message).toMatch(also.rule);
      expect((alsoError as Error).message).toContain(second);
    }
    expect(site.requests).toEqual([]);
    expect(studioHost.requests).toEqual([]);
  });

  it("T-12 fills route parameters and keeps each route's method", async () => {
    expect(fillTemplate("api/v1/pages/{id:guid}")).toBe(`/api/v1/pages/${ZERO}`);
    expect(fillTemplate("api/v1/items/{n:int}")).toBe("/api/v1/items/1");
    expect(fillTemplate("api/v1/{slug}/{**rest}")).toBe("/api/v1/x/x");

    const site = await website();
    await run({ website: site.port, studio: (await studio()).port, routes: routesFile([{ method: "DELETE", template: "api/v1/pages/{id:guid}" }]) });
    const sent = site.requests.filter((request) => request.url === `/api/v1/pages/${ZERO}`);
    expect(sent.map((request) => request.method)).toEqual(["DELETE"]);
    expect(sent[0]?.body).toBe("");
  });

  it("T-13 the committed admin route list is well formed and has no public form route", () => {
    const committed = path.join(repoRoot, "deploy", "exposure", "admin-routes.json");
    expect(existsSync(committed), committed).toBe(true);
    // Loaded through parseArgs, with no --routes: the default file beside the script, under the same checks.
    const options = parseArgs(["--website", `http://${WEBSITE}`, "--studio", `http://${STUDIO}`]);
    const routes = options.routes;

    expect(path.resolve(options.routesPath)).toBe(committed);
    expect(routes.length).toBeGreaterThan(0);
    for (let at = 1; at < routes.length; at += 1) {
      const [before, after] = [routes[at - 1], routes[at]];
      // UTF-16 code-unit order, the same as StringComparer.Ordinal (C-3): by template, then method.
      expect(before.template < after.template || (before.template === after.template && before.method < after.method), `${before.method} ${before.template} before ${after.method} ${after.template}`).toBe(true);
    }
    for (const route of routes) {
      expect(["GET", "POST", "PUT", "PATCH", "DELETE"]).toContain(route.method);
      expect(route.template.startsWith("/"), route.template).toBe(false);
      expect(route.template, route.template).not.toContain("api/v1/public");
    }
    const templates = routes.map((route) => route.template);
    for (const required of ["api/v1/auth/login", "api/v1/build/content", "api/v1/settings"]) expect(templates).toContain(required);
  });

  it.each([
    { name: "strict (the default) fails on the 405", method: "DELETE", extra: [], ok: false },
    { name: "--website-405 accept passes the website's non-empty HTML 405", method: "DELETE", extra: ["--website-405", "accept"], ok: true },
    { name: "--website-405 accept still fails a GET", method: "GET", extra: ["--website-405", "accept"], ok: false },
  ])("T-14 the website's 405 is a refusal only when the runner accepts it, and only in the website's shape: $name", async ({ method, extra, ok }) => {
    const rawPath = `/api/v1/pages/${ZERO}`;
    const site = await website((request) => (request.method === method && request.url === rawPath ? iis405 : undefined));
    const result = await run({ website: site.port, studio: (await studio()).port, routes: routesFile([{ method, template: "api/v1/pages/{id:guid}" }]), extra });

    expect(result.ok).toBe(ok);
    const probe = group(result, "W-R").find((candidate) => candidate.method === method && candidate.path === rawPath);
    if (!ok) {
      expect(probe?.verdict).toBe("fail");
      expect(probe?.reason).toMatch(/405/);
    } else {
      expect(probe?.verdict).toBe("pass");
      expect(probe?.status).toBe(405);
      expect(result.output?.[0]).toContain("website-405=accept");
      expect(result.output?.filter((line) => line.startsWith("note:")).join("\n")).toMatch(/GAP-37/);
    }
  });

  it.each([
    { name: "separate (the default) fails W-H", extra: [], reply: problem(401, "unauthorized"), ok: false },
    { name: "--layout shared passes the Studio's own answer", extra: ["--layout", "shared"], reply: problem(401, "unauthorized"), ok: true },
    { name: "--layout shared still fails 200 JSON", extra: ["--layout", "shared"], reply: { status: 200, type: "application/json", body: "{\"user\":\"x\"}" } as Reply, ok: false },
  ])("T-15 the layout is the runner's choice: $name", async ({ extra, reply, ok }) => {
    const site = await website((request) => (hostOf(request) === STUDIO && (request.url === "/api/v1/auth/me" || request.url === "/api/v1/build/content") ? reply : undefined));
    const result = await run({ website: site.port, studio: (await studio()).port, routes: routesFile(oneRoute), extra });

    expect(result.ok).toBe(ok);
    if (!ok) {
      expect(failedGroups(result)).toEqual(new Set(["W-H"]));
    } else {
      expect(group(result, "W-H").map((probe) => probe.verdict)).toEqual(["pass", "pass"]);
      expect(result.output?.[0]).toContain("layout=shared");
    }
  });

  it.each([
    { name: "refuse (the default) fails W-H and W-E, naming the host-filtering text", extra: [], ok: false },
    { name: "--foreign-host-400 accept passes them and prints the residual", extra: ["--foreign-host-400", "accept"], ok: true },
  ])("T-16 a website server's 400 for a host it does not serve is a refusal only when the runner accepts it: $name", async ({ extra, ok }) => {
    const site = await website((request) => (hostOf(request) === STUDIO || request.headers.host === undefined ? hostFilteringPage : undefined));
    const result = await run({ website: site.port, studio: (await studio()).port, routes: routesFile(oneRoute), extra });

    expect(result.ok).toBe(ok);
    const foreign = [...group(result, "W-H"), ...group(result, "W-E")];
    if (!ok) {
      expect(failedGroups(result)).toEqual(new Set(["W-H", "W-E"]));
      expect(foreign).toHaveLength(4);
      for (const probe of foreign) expect(probe.reason, `${probe.group} ${probe.path}`).toMatch(/host-filtering/);
    } else {
      expect(foreign.map((probe) => `${probe.group} ${probe.verdict} ${probe.status}`)).toEqual(["W-H pass 400", "W-H pass 400", "W-E pass 400", "W-E pass 400"]);
      const own = [...group(result, "W-R"), ...group(result, "W-X")];
      expect(own).toHaveLength(oneRoute.length + 10);
      for (const probe of own) expect(probe.status, `${probe.group} ${probe.method} ${probe.path}`).toBe(404);
      expect(result.output?.[0]).toContain("foreign-host-400=accept");
      expect(result.output?.filter((line) => line.startsWith("note:")).join("\n")).toMatch(/not detected/);
    }
  });

  it("T-17 the command exits 2 and sends nothing on a usage error", async () => {
    const site = await website();
    const studioHost = await studio();
    const file = routesFile("[]");
    const child = spawn(process.execPath, [exposureScript, ...argsFor({ website: site.port, studio: studioHost.port, routes: file })], { stdio: ["ignore", "pipe", "pipe"] });
    let stderr = "";
    child.stderr.on("data", (chunk: Buffer) => { stderr += chunk.toString("utf8"); });
    const code = await new Promise<number | null>((resolve) => child.on("close", (exit) => resolve(exit)));

    expect(code).toBe(2);
    expect(stderr).toContain(file);
    expect(site.requests).toEqual([]);
    expect(studioHost.requests).toEqual([]);
  });

  it.each([
    { name: "contact answered 400 validation_failed fails", contact: problem(400, "validation_failed"), apply: undefined, ok: false, failing: "/api/v1/public/contact" },
    { name: "apply answered 400 invalid_form fails", contact: undefined, apply: applyPage400, ok: false, failing: "/api/v1/public/apply" },
    { name: "both answered 405 with an empty body pass", contact: { status: 405, body: "" } as Reply, apply: { status: 405, body: "" } as Reply, ok: true, failing: undefined },
    { name: "both answered 404 with an empty body pass", contact: { status: 404, body: "" } as Reply, apply: { status: 404, body: "" } as Reply, ok: true, failing: undefined },
  ])("T-18 the Studio host does not serve the forms, whichever way ISO-4's 404-or-405 ruling goes: $name", async ({ contact, apply, ok, failing }) => {
    const studioHost = await studio((request) => {
      if (request.method !== "POST") return undefined;
      if (request.url === "/api/v1/public/contact") return contact;
      if (request.url === "/api/v1/public/apply") return apply;
      return undefined;
    });
    const result = await run({ website: (await website()).port, studio: studioHost.port, routes: routesFile(oneRoute) });

    expect(result.ok).toBe(ok);
    if (!ok) {
      expect(failed(result).map((probe) => `${probe.group} ${probe.path}`)).toEqual([`S-5 ${failing}`]);
    } else {
      expect(group(result, "S-5").map((probe) => probe.verdict)).toEqual(["pass", "pass"]);
    }
  });
});

function without(args: string[], option: string): string[] {
  const at = args.indexOf(option);
  return [...args.slice(0, at), ...args.slice(at + 2)];
}

function replaced(args: string[], option: string, value: string): string[] {
  const at = args.indexOf(option);
  return [...args.slice(0, at + 1), value, ...args.slice(at + 2)];
}

/* Connects, sends one request, and reports the bytes read and whether the socket closed within the wait. */
function rawExchange(port: number, waitMs: number): Promise<{ bytes: number; closed: boolean }> {
  return new Promise((resolve) => {
    let bytes = 0;
    const socket = net.connect(port, "127.0.0.1", () => socket.write(`GET / HTTP/1.1\r\nHost: ${STUDIO}\r\nConnection: close\r\n\r\n`));
    const timer = setTimeout(() => { socket.destroy(); resolve({ bytes, closed: false }); }, waitMs);
    socket.on("data", (chunk: Buffer) => { bytes += chunk.length; });
    socket.on("error", () => {});
    socket.on("close", () => { clearTimeout(timer); resolve({ bytes, closed: true }); });
  });
}

/* A GET through the gate: the status, or undefined when no answer came within the wait. */
function statusThrough(port: number, waitMs: number): Promise<number | undefined> {
  return new Promise((resolve) => {
    const request = http.request({ host: "127.0.0.1", port, path: "/", method: "GET", headers: { Host: STUDIO }, agent: false, timeout: waitMs }, (response) => {
      response.resume();
      response.on("end", () => resolve(response.statusCode));
    });
    request.on("timeout", () => { request.destroy(); resolve(undefined); });
    request.on("error", () => resolve(undefined));
    request.end();
  });
}

async function gate(options: Parameters<typeof startGate>[0]) {
  const started = await startGate(options);
  cleanups.push(() => started.close());
  return started;
}

describe("the allow-list gate stand-in (ISO-6 G-1 to G-3)", { timeout: 30_000 }, () => {
  it("G-1 drops a connection from an unlisted address without answering", async () => {
    const target = await standIn(() => ({ status: 200, type: "text/plain", body: "through" }));
    const started = await gate({ listenPort: 0, targetPort: target.port, allow: ["127.0.0.2"] });
    const exchange = await rawExchange(started.port, 1500);

    expect(exchange.closed).toBe(true);
    expect(exchange.bytes).toBe(0);
    expect(target.connections()).toBe(0);
  });

  it("G-2 forwards a listed address, and every address when off", async () => {
    const target = await standIn(() => ({ status: 200, type: "text/plain", body: "through" }));
    const listed = await gate({ listenPort: 0, targetPort: target.port, allow: ["127.0.0.1"] });
    const off = await gate({ listenPort: 0, targetPort: target.port, allow: "off" });

    expect(await statusThrough(listed.port, 1500)).toBe(200);
    expect(await statusThrough(off.port, 1500)).toBe(200);
  });

  it("G-3 listens and forwards on loopback only", async () => {
    const target = await standIn(() => ({ status: 200 }));
    for (const hosts of [{ listenHost: "0.0.0.0" }, { targetHost: "10.0.0.1" }]) {
      const outcome = await startGate({ listenPort: 0, targetPort: target.port, allow: "off", ...hosts }).then(
        (started) => { cleanups.push(() => started.close()); return { port: started.port as number | undefined, error: undefined as unknown }; },
        (error: unknown) => ({ port: undefined, error }),
      );
      expect(outcome.error, JSON.stringify(hosts)).toBeInstanceOf(Error);
      expect(outcome.port, JSON.stringify(hosts)).toBeUndefined();
    }
  });
});

/* Workflow-style fake values naming DigitalHubContent; no user-secrets call is made. */
const fakeContent = "Server=localhost,1433;Database=DigitalHubContent;User ID=dh_content_app;Password=content-test-only;Encrypt=True;TrustServerCertificate=True";
const fakeForms = "Server=localhost,1433;Database=DigitalHubContent;User ID=dh_public_forms;Password=forms-test-only;Encrypt=True;TrustServerCertificate=True";
const fakeAdmin = "Server=localhost,1433;Database=DigitalHubContent;User ID=dh_admin_test;Password=admin-test-only;Encrypt=True;TrustServerCertificate=True";

function stubConnections(content = fakeContent) {
  vi.stubEnv("ConnectionStrings__Content", content);
  vi.stubEnv("ConnectionStrings__PublicForms", fakeForms);
  vi.stubEnv("ConnectionStrings__ContentAdmin", fakeAdmin);
}

describe("the local two-host simulation's settings (ISO-6 L-1 to L-4)", () => {
  it("L-1 gives each process only its own host and the end-to-end catalog", () => {
    stubConnections();
    const env = simulationEnv(process.env);
    const artifacts = path.join(repoRoot, "artifacts", "two-hosts");

    expect(env.admin?.AllowedHosts).toBe("studio.localhost");
    expect(env.admin?.ASPNETCORE_URLS).toBe("http://127.0.0.1:4265");
    expect(env.admin?.ConnectionStrings__Content).toContain("Database=DigitalHubContent_E2e;");
    expect(env.admin?.ConnectionStrings__ContentAdmin).toBeUndefined();
    expect(env.admin?.ArtifactsPath).toBe(artifacts);

    expect(env.public?.AllowedHosts).toBe("digitalhub.localhost");
    expect(env.public?.ASPNETCORE_URLS).toBe("http://127.0.0.1:4263");
    expect(env.public?.ForwardedHeaders__KnownProxies__0).toBe("127.0.0.1");
    expect(env.public?.ConnectionStrings__PublicForms).toContain("Database=DigitalHubContent_E2e;");
    expect(env.public?.ArtifactsPath).toBe(artifacts);
    expect(() => assertPublicApiEnv(env.public)).not.toThrow();
    expect(Object.keys(env.public ?? {}).filter((key) => /^(ASPNETCORE_|DOTNET_)?Auth(__|:)/i.test(key))).toEqual([]);

    expect(env.studio?.VITE_PUBLIC_SITE_URL).toBe("http://digitalhub.localhost:4261");
    expect(env.studio?.DH_API_URL).toBe("http://127.0.0.1:4265");
    expect(Object.keys(env.studio ?? { missing: "" }).filter((key) => /^ConnectionStrings__/i.test(key))).toEqual([]);
  });

  it("L-2 refuses a catalog other than DigitalHubContent_E2e", () => {
    stubConnections(fakeContent.replace("Database=DigitalHubContent;", "Database=DigitalHubContent_Test;"));
    let error: unknown;
    try {
      simulationEnv(process.env);
    } catch (caught) {
      error = caught;
    }

    expect(error).toBeInstanceOf(Error);
    const message = (error as Error).message;
    for (const text of ["Server=", "localhost,1433", "dh_content_app", "content-test-only", "Password"]) expect(message).not.toContain(text);
  });

  it("L-3 the launcher's reset names only DigitalHubContent_E2e", () => {
    const sql = e2eResetSql("DigitalHubContent_E2e");

    expect(sql).toContain("DROP DATABASE [DigitalHubContent_E2e]");
    expect(sql).toContain("CREATE DATABASE [DigitalHubContent_E2e]");
    expect(new Set([...sql.matchAll(/\[([^\]]*)\]/g)].map((match) => match[1]))).toEqual(new Set(["DigitalHubContent_E2e"]));
    for (const catalog of ["DigitalHubContent", "DigitalHubContent_Test", "DigitalHubContent_Studio"]) {
      expect(() => e2eResetSql(catalog), catalog).toThrow();
    }
  });

  it("L-4 the launcher does not start without --reset-e2e", () => {
    let error: unknown;
    try {
      parseLauncherArgs([]);
    } catch (caught) {
      error = caught;
    }

    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toMatch(/DigitalHubContent_E2e/);
    expect((error as Error).message).toMatch(/end-to-end run/);
    expect(parseLauncherArgs(["--reset-e2e"])).toEqual({ resetE2e: true, build: true });
    expect(parseLauncherArgs(["--reset-e2e", "--no-build"])).toEqual({ resetE2e: true, build: false });
    expect(() => parseLauncherArgs(["--reset-e2e", "--bogus"])).toThrow(/--bogus/);
  });
});

const ipsecurityTemplate = path.join(repoRoot, "deploy", "allow-list", "studio-ipsecurity.config.template");
const securityGroupTemplate = path.join(repoRoot, "deploy", "allow-list", "studio-security-group.template.json");

/* Every <...> inside a quoted value must be one <UPPER_CASE> placeholder; returns the placeholders found. */
function placeholders(text: string): string[] {
  const found: string[] = [];
  for (const [, value] of text.matchAll(/"([^"\r\n]*)"/g)) {
    for (const [token] of value.matchAll(/<[^<>]*>/g)) {
      expect(token, `placeholder in "${value}"`).toMatch(/^<[A-Z][A-Z0-9_]*>$/);
      found.push(token);
    }
    expect(value.replace(/<[A-Z][A-Z0-9_]*>/g, ""), `stray < or > in "${value}"`).not.toMatch(/[<>]/);
  }
  return found;
}

describe("the allow-list stays OFF while O-13 is open (ISO-6 A-1, A-2)", () => {
  it("A-1 the Studio's web.config has no IP restriction while O-13 is open", () => {
    expect(readFileSync(path.join(repoRoot, "studio", "public", "web.config"), "utf8")).not.toMatch(/ipSecurity/i);
  });

  it("A-2 the allow-list templates hold placeholders only and deny without answering", () => {
    expect(existsSync(ipsecurityTemplate), ipsecurityTemplate).toBe(true);
    expect(existsSync(securityGroupTemplate), securityGroupTemplate).toBe(true);
    const iis = readFileSync(ipsecurityTemplate, "utf8");
    const securityGroup = readFileSync(securityGroupTemplate, "utf8");

    for (const [name, text] of [["IIS", iis], ["security group", securityGroup]] as const) {
      expect(text, name).not.toMatch(/\b\d{1,3}(?:\.\d{1,3}){3}\b/);
      expect(text, name).not.toMatch(/(?:^|[^\w:])(?:[0-9a-f]{0,4}:){2,7}[0-9a-f]{0,4}(?=$|[^\w:])/im);
      expect(text, name).not.toContain("0.0.0.0/0");
      expect(text, name).not.toContain("::/0");
      expect(placeholders(text).length, name).toBeGreaterThan(0);
    }

    expect(iis).toContain('allowUnlisted="false"');
    expect(iis).toContain('denyAction="AbortRequest"');
    expect(iis).toContain("<BUILD_MACHINE_ADDRESS>");

    const parsed = JSON.parse(securityGroup) as { IpPermissions: Array<{ FromPort: number; ToPort: number }> };
    expect(parsed.IpPermissions.length).toBeGreaterThan(0);
    for (const permission of parsed.IpPermissions) expect([permission.FromPort, permission.ToPort]).toEqual([443, 443]);
    expect(securityGroup).toContain("<BUILD_MACHINE_ADDRESS>");
  });
});
