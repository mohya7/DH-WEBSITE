/*
 * ISO-5 E-1 to E-4: the website's forms against the public forms API.
 *
 * The built website (start-website.ts) serves website/out and forwards
 * /api/v1/public/<word> through the one rule in its own out/web.config to the public
 * forms API (start-public-api.ts), which runs as dh_public_forms in Production with
 * AllowedHosts and KnownProxies of 127.0.0.1. No request here is mocked. The admin
 * API is used only to set the careers mailbox and to read the inbox.
 */
import http from "node:http";
import { expect, test, type APIRequestContext } from "@playwright/test";
import { e2eAdminEmail, e2eApiOrigin, e2ePassword, e2ePublicApiPort, e2eWebsiteOrigin } from "./env";

type Settings = Record<string, unknown> & { version: number; careersEmail: string | null };

async function adminHeaders(request: APIRequestContext) {
  const login = await request.post(`${e2eApiOrigin}/api/v1/auth/login`, { data: { email: e2eAdminEmail, password: e2ePassword } });
  expect(login.ok(), "sign in for setup").toBeTruthy();
  return { Authorization: `Bearer ${(await login.json() as { accessToken: string }).accessToken}` };
}

async function readSettings(request: APIRequestContext, headers: Record<string, string>): Promise<Settings> {
  const read = await request.get(`${e2eApiOrigin}/api/v1/settings`, { headers });
  expect(read.ok(), `read the settings: ${await read.text()}`).toBeTruthy();
  return await read.json() as Settings;
}

/** A GET with an explicit Host header. node:http, because the browser's request API sets Host itself. */
function getWithHost(port: string, path: string, host: string): Promise<{ status: number; body: string }> {
  return new Promise((resolve, reject) => {
    const sent = http.request({ host: "127.0.0.1", port: Number(port), method: "GET", path, headers: { Host: host }, agent: false }, (response) => {
      const chunks: Buffer[] = [];
      response.on("data", (chunk: Buffer) => chunks.push(chunk));
      response.on("end", () => resolve({ status: response.statusCode ?? 0, body: Buffer.concat(chunks).toString("utf8") }));
      response.on("error", reject);
    });
    sent.on("error", reject);
    sent.end();
  });
}

test("ISO-5 contact: the website's contact form reaches the public API through the proxy rule", async ({ page, request }) => {
  const stamp = `iso5-contact-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const name = `E2E ${stamp}`;

  await page.goto(`${e2eWebsiteOrigin}/contact`);
  await page.locator('[name="situation"]').selectOption("dx");
  await page.locator('[name="name"]').fill(name);
  await page.locator('[name="org"]').fill("Digital Hub");
  await page.locator('[name="email"]').fill(`${stamp}@example.com`);
  await page.locator('[name="message"]').fill("Sent through the website's public forms proxy.");
  const posted = page.waitForResponse((response) => response.url() === `${e2eWebsiteOrigin}/api/v1/public/contact` && response.request().method() === "POST");
  await page.locator("#submitBtn").click();
  const response = await posted;
  expect(response.status(), "the contact POST on the website's origin").toBe(201);
  await expect(page.locator("#submitText")).toHaveAttribute("role", "status");
  await expect(page.locator("#submitText")).toHaveText(/^Thank you/);
  await expect(page.locator("#contactFormError")).toBeHidden();

  const headers = await adminHeaders(request);
  const inbox = await request.get(`${e2eApiOrigin}/api/v1/contact-requests?search=${encodeURIComponent(stamp)}`, { headers });
  expect(inbox.ok(), `read the inbox: ${await inbox.text()}`).toBeTruthy();
  const found = await inbox.json() as { total: number; items: Array<{ name: string; email: string }> };
  expect(found.total).toBe(1);
  expect(found.items.map((item) => item.name)).toEqual([name]);
});

test("ISO-5 apply: the website's apply form reaches the public API through the proxy rule", async ({ page, request }) => {
  const stamp = `iso5-apply-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const headers = await adminHeaders(request);
  const kept = await readSettings(request, headers);

  try {
    const set = await request.put(`${e2eApiOrigin}/api/v1/settings`, { headers, data: { ...kept, careersEmail: "e2e-careers@digitalhub.test" } });
    expect(set.ok(), `set the careers mailbox: ${await set.text()}`).toBeTruthy();

    await page.goto(`${e2eWebsiteOrigin}/careers/apply`);
    const form = page.locator("form.apply-form");
    await expect(form).toHaveAttribute("action", "/api/v1/public/apply");
    await form.locator('[name="name"]').fill(`E2E ${stamp}`);
    await form.locator('[name="email"]').fill(`${stamp}@example.com`);
    await form.locator('[name="cv"]').setInputFiles({ name: `${stamp}.pdf`, mimeType: "application/pdf", buffer: Buffer.from(`%PDF-1.4\n% ${stamp}\n%%EOF\n`) });
    await form.locator('[name="consent"]').check();
    const posted = page.waitForResponse((response) => response.url() === `${e2eWebsiteOrigin}/api/v1/public/apply` && response.request().method() === "POST");
    await form.getByRole("button", { name: "Send application" }).click();
    const response = await posted;
    expect(response.status(), "the apply POST on the website's origin").toBe(201);
    await expect(page.locator('body[data-code="accepted"]')).toContainText("Your application has been sent.");
    expect(new URL(page.url()).origin).toBe(e2eWebsiteOrigin);
  } finally {
    const current = await request.get(`${e2eApiOrigin}/api/v1/settings`, { headers });
    if (current.ok()) {
      const { version } = await current.json() as { version: number };
      await request.put(`${e2eApiOrigin}/api/v1/settings`, { headers, data: { ...kept, version } });
    }
  }
});

test("ISO-5 routing: only /api/v1/public/<word> leaves the website, and it reaches the public API", async ({ request }) => {
  // The public API answers 404 not_found to a GET on a form route; the admin API would answer 405.
  const getForm = await request.get(`${e2eWebsiteOrigin}/api/v1/public/contact`);
  expect(getForm.status()).toBe(404);
  expect((await getForm.json() as { code: string }).code).toBe("not_found");

  const unknown = await request.post(`${e2eWebsiteOrigin}/api/v1/public/unknown`, { data: {} });
  expect(unknown.status()).toBe(404);
  expect((await unknown.json() as { code: string }).code).toBe("not_found");

  // None of these leaves the website: each gets the website's own 404 page.
  const local: Array<["GET" | "POST", string]> = [
    ["POST", "/api/v1/auth/login"],
    ["GET", "/api/v1/settings"],
    ["GET", "/api/v1/build/content"],
    ["GET", "/health"],
    ["POST", "/API/v1/public/contact"],
    ["POST", "/api/v1/public/contact/"],
    ["POST", "/api/v1/public/..%2F..%2Fauth%2Flogin"],
    ["POST", "/api/v1/public/contact%3Fx"],
  ];
  for (const [method, path] of local) {
    const answer = method === "GET" ? await request.get(`${e2eWebsiteOrigin}${path}`) : await request.post(`${e2eWebsiteOrigin}${path}`, { data: {} });
    expect(answer.status(), `${method} ${path}`).toBe(404);
    expect(answer.headers()["content-type"], `${method} ${path}`).toMatch(/^text\/html/);
    expect(await answer.text(), `${method} ${path}`).not.toMatch(/"code"\s*:|problem\+json/);
  }

  // Control: the admin API itself is up, so the 404s above are the website's own.
  expect((await request.get(`${e2eApiOrigin}/health`)).status()).toBe(200);
});

test("ISO-5 hosts: the public API answers only its configured host", async () => {
  // R2-1: sent to 127.0.0.1 with an explicit Host, so the refusal is host filtering, not a failed connection.
  expect((await getWithHost(e2ePublicApiPort, "/x", "localhost")).status).toBe(400);
  const known = await getWithHost(e2ePublicApiPort, "/x", "127.0.0.1");
  expect(known.status).toBe(404);
  expect((JSON.parse(known.body) as { code: string }).code).toBe("not_found");
});
