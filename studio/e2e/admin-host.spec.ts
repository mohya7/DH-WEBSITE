/*
 * ISO-4 E-1 (ADR 0001 point 5): the e2e admin API answers only its configured host,
 * 127.0.0.1 (env.ts apiEnv AllowedHosts), and no longer serves /api/v1/public/*.
 *
 * A removed form path answers as a path that never had a route (plan round 2, 2.8):
 * signed in, a POST gets 404 or 405, the same as the control path, with an empty body
 * and no POST in Allow when it is 405. A form route that still existed would answer the
 * body {} with 400 validation_failed, so the check is not vacuous, and it stores nothing.
 */
import http from "node:http";
import { expect, test, type APIResponse } from "@playwright/test";
import { e2eAdminEmail, e2eApiOrigin, e2eApiPort, e2ePassword } from "./env";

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

async function expectLikeAnUnknownPath(what: string, response: APIResponse) {
  const status = response.status();
  const allow = response.headers()["allow"];
  expect([404, 405], `${what}: 404 or 405`).toContain(status);
  if (status === 405) {
    expect(await response.text(), `${what}: a 405 has an empty body`).toBe("");
    if (allow !== undefined) {
      expect(allow.split(",").map((method) => method.trim().toUpperCase()), `${what}: Allow does not list POST`).not.toContain("POST");
    }
  }
}

test("ISO-4 admin host", async ({ request }) => {
  expect((await request.get(`${e2eApiOrigin}/health`)).status(), "GET /health on 127.0.0.1").toBe(200);
  for (const host of ["localhost", "digitalhub.test.invalid"]) {
    expect((await getWithHost(e2eApiPort, "/health", host)).status, `GET /health with Host: ${host}`).toBe(400);
  }

  const login = await request.post(`${e2eApiOrigin}/api/v1/auth/login`, { data: { email: e2eAdminEmail, password: e2ePassword } });
  expect(login.ok(), "sign in as the e2e admin").toBeTruthy();
  const headers = { Authorization: `Bearer ${(await login.json() as { accessToken: string }).accessToken}` };

  const form = await request.post(`${e2eApiOrigin}/api/v1/public/contact`, { headers, data: {} });
  const control = await request.post(`${e2eApiOrigin}/api/v1/zz-control/x`, { headers, data: {} });
  console.log(`ISO-4 E-1: signed-in POST /api/v1/public/contact -> ${form.status()} (allow: ${form.headers()["allow"] ?? "none"}); control POST /api/v1/zz-control/x -> ${control.status()} (allow: ${control.headers()["allow"] ?? "none"})`);

  await expectLikeAnUnknownPath("POST /api/v1/public/contact", form);
  await expectLikeAnUnknownPath("POST /api/v1/zz-control/x", control);
  expect(form.status(), "the form path answers as the never-routed control path").toBe(control.status());
});
