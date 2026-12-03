#!/usr/bin/env node
/*
 * ISO-6 exposure test (plan 3.1). It proves, from wherever it runs, that the
 * website's domain answers only the two public forms, and that the Studio host
 * answers (or, outside an allow-list, does not).
 *
 *   node deploy/exposure/exposure-test.mjs --website <url> --studio <url> [options]
 *
 * Exit 0: every probe passed. Exit 1: a probe failed. Exit 2: a usage error,
 * and nothing was sent. Node built-ins only, so it runs on Node 22 or later with
 * no install. It sends no Authorization, Cookie or X-Build-Token header, posts
 * only invalid form bodies, and never follows a redirect. See deploy/README.md.
 */
import { readFileSync, realpathSync } from "node:fs";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import path from "node:path";
import tls from "node:tls";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const defaultRoutes = path.join(here, "admin-routes.json");
const methods = ["GET", "POST", "PUT", "PATCH", "DELETE"];
const withBody = new Set(["POST", "PUT", "PATCH"]);
const bodyLimit = 64 * 1024;
const printedBody = 200;
const hostFilteringText = "Bad Request - Invalid Hostname";
const zeroGuid = "00000000-0000-0000-0000-000000000000";

/** A usage error: the command exits 2 and sends nothing. */
class UsageError extends Error {
  constructor(message) {
    super(message);
    this.name = "UsageError";
  }
}

const choices = {
  "--studio-expect": ["answer", "blocked"],
  "--layout": ["separate", "shared"],
  "--website-405": ["strict", "accept"],
  "--foreign-host-400": ["refuse", "accept"],
};
const single = new Set(["--website", "--studio", "--website-connect", "--studio-connect", "--routes", "--timeout-ms", ...Object.keys(choices)]);

/** Reads and checks the options and the route list. Throws a usage error before anything is sent. */
export function parseArgs(argv) {
  const given = new Map();
  const closed = [];
  for (let at = 0; at < argv.length; at += 2) {
    const option = argv[at];
    const value = argv[at + 1];
    if (option !== "--closed" && !single.has(option)) throw new UsageError(`unknown option ${printable(option)}`);
    if (value === undefined || value.startsWith("--")) throw new UsageError(`${option} needs a value`);
    if (option === "--closed") closed.push(value);
    else if (given.has(option)) throw new UsageError(`${option} is given twice`);
    else given.set(option, value);
  }

  const website = origin("--website", given.get("--website"));
  const studio = origin("--studio", given.get("--studio"));
  if (website.hostname === studio.hostname) {
    throw new UsageError("--website and --studio name the same host, so the test would mean nothing");
  }
  for (const [option, allowed] of Object.entries(choices)) {
    const value = given.get(option);
    if (value !== undefined && !allowed.includes(value)) throw new UsageError(`${option} must be ${allowed.join(" or ")}`);
  }
  const timeoutText = given.get("--timeout-ms") ?? "5000";
  if (!/^[1-9][0-9]{0,6}$/.test(timeoutText)) throw new UsageError("--timeout-ms must be a whole number of milliseconds");

  const routesPath = given.get("--routes") ?? defaultRoutes;
  return {
    website,
    studio,
    websiteConnect: connect("--website-connect", given.get("--website-connect")),
    studioConnect: connect("--studio-connect", given.get("--studio-connect")),
    studioExpect: given.get("--studio-expect") ?? "answer",
    layout: given.get("--layout") ?? "separate",
    website405: given.get("--website-405") ?? "strict",
    foreignHost400: given.get("--foreign-host-400") ?? "refuse",
    closed: closed.map((value) => origin("--closed", value)),
    routesPath,
    routes: readRoutes(routesPath),
    timeoutMs: Number(timeoutText),
  };
}

function origin(option, value) {
  if (value === undefined) throw new UsageError(`${option} is required`);
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new UsageError(`${option} is not a URL`);
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new UsageError(`${option} must be an http or https origin`);
  if (url.username || url.password || url.search || url.hash || url.pathname !== "/") {
    throw new UsageError(`${option} must be an origin only: no path, query, user or fragment`);
  }
  const port = url.port ? Number(url.port) : url.protocol === "https:" ? 443 : 80;
  return { url: value, protocol: url.protocol, hostname: url.hostname.toLowerCase(), port, host: url.host.toLowerCase() };
}

function connect(option, value) {
  if (value === undefined) return null;
  const match = /^(?:\[([^\]]+)\]|([^:[\]]+)):([0-9]{1,5})$/.exec(value);
  const port = match ? Number(match[3]) : 0;
  if (!match || port < 1 || port > 65535) throw new UsageError(`${option} must be address:port`);
  return { host: match[1] ?? match[2], port };
}

function readRoutes(file) {
  const broken = (rule) => new UsageError(`route list ${file}: ${rule}`);
  let text;
  try {
    text = readFileSync(file, "utf8");
  } catch {
    throw broken("cannot be read");
  }
  let routes;
  try {
    routes = JSON.parse(text);
  } catch {
    throw broken("is not JSON");
  }
  if (!Array.isArray(routes)) throw broken("is not an array");
  if (routes.length === 0) throw broken("is empty, so no admin route would be probed");
  routes.forEach((entry, index) => {
    const number = index + 1;
    if (entry === null || typeof entry !== "object" || typeof entry.method !== "string" || typeof entry.template !== "string") {
      throw broken(`entry ${number} is not an object with a string method and a string template`);
    }
    if (!methods.includes(entry.method)) throw broken(`entry ${number} has method ${printable(entry.method)}, not one of ${methods.join(", ")}`);
    if (entry.template.startsWith("/")) throw broken(`entry ${number} has template ${printable(entry.template)}, which starts with /`);
    // Only printable ASCII with no space can go in a request line as written (test round 1, m-4).
    if (/[^\u0021-\u007e]/.test(fillTemplate(entry.template))) {
      throw broken(`entry ${number} has template ${printable(entry.template)}, which cannot be sent as a request path`);
    }
  });
  return routes.map((entry) => ({ method: entry.method, template: entry.template }));
}

/** "/" plus the template, with {x:guid} as the zero GUID, {x:int} as 1, any other parameter as x. */
export function fillTemplate(template) {
  return `/${template.replace(/\{([^{}]*)\}/g, (_, inner) => {
    const constraints = inner.split(":").slice(1).map((part) => part.replace(/\?$/, "").toLowerCase());
    if (constraints.includes("guid")) return zeroGuid;
    if (constraints.includes("int") || constraints.includes("long")) return "1";
    return "x";
  })}`;
}

/* ---- Sending. ---- */

function emptyAnswer(secure) {
  return { answered: false, status: null, contentType: "", body: "", error: "", secure };
}

/*
 * "No answer" is only what plan 3.1 lists: the connection refused, reset or closed with no status
 * line, or the timeout. Any other failure, a TLS certificate or protocol error above all, happens
 * after the server accepted the connection, so it is not silence and never passes a probe that wants
 * silence (test round 1, M-1; P-5).
 */
const silentErrors = new Set(["ECONNREFUSED", "ECONNRESET", "ECONNABORTED", "EPIPE", "ETIMEDOUT", "timeout", "closed", "closed with no status line"]);

function isSilent(answer) {
  return !answer.answered && silentErrors.has(answer.error || "closed");
}

/** A URL host name without the brackets of an IPv6 literal. */
const bare = (hostname) => hostname.replace(/^\[|\]$/g, "");

/** SNI with the entry's host name (none for an IP address, RFC 6066), and the certificate checked against that name, whatever address is connected to. */
function tlsOptions(entry) {
  return {
    ...(net.isIP(bare(entry.hostname)) === 0 ? { servername: entry.hostname } : {}),
    checkServerIdentity: (_host, certificate) => tls.checkServerIdentity(bare(entry.hostname), certificate),
  };
}

/** One HTTP request, sent as written: the raw path, the Host given (or none), no redirect followed. */
function send(entry, { method, path: rawPath, host, body }, connectTo, timeoutMs) {
  return new Promise((resolve) => {
    const secure = entry.protocol === "https:";
    const answer = emptyAnswer(secure);
    const headers = { Connection: "close" };
    if (host !== null) headers.Host = host;
    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
      headers["Content-Length"] = String(Buffer.byteLength(body));
    }
    const target = connectTo ?? { host: entry.hostname, port: entry.port };
    const chunks = [];
    let size = 0;
    let done = false;
    const settle = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (answer.answered) answer.body = Buffer.concat(chunks).subarray(0, bodyLimit).toString("utf8");
      resolve(answer);
    };
    const request = (secure ? https : http).request({
      host: target.host,
      port: target.port,
      method,
      path: rawPath,
      headers,
      agent: false,
      setHost: false,
      ...(secure ? tlsOptions(entry) : {}),
    }, (response) => {
      answer.answered = true;
      answer.status = response.statusCode ?? null;
      answer.contentType = String(response.headers["content-type"] ?? "");
      response.on("data", (chunk) => {
        if (size < bodyLimit) chunks.push(chunk);
        size += chunk.length;
      });
      response.on("end", settle);
      response.on("error", settle);
      response.on("aborted", settle);
      response.on("close", settle);
    });
    /* A wall-clock limit from the start, so it covers name lookup and connecting
       too (a dropped SYN), not only an idle socket after connecting. */
    const timer = setTimeout(() => {
      answer.error = answer.error || "timeout";
      request.destroy(new Error("timeout"));
      settle();
    }, timeoutMs);
    request.on("error", (error) => {
      if (!answer.answered) answer.error = answer.error || error.code || error.message;
      settle();
    });
    request.end(body);
  });
}

/** A raw HTTP/1.0 request with no Host header (m-4): TLS with the entry's SNI for https. */
function sendWithoutHost(entry, rawPath, connectTo, timeoutMs) {
  return new Promise((resolve) => {
    const answer = emptyAnswer(entry.protocol === "https:");
    const target = connectTo ?? { host: entry.hostname, port: entry.port };
    const chunks = [];
    let size = 0;
    let done = false;
    const options = { host: target.host, port: target.port };
    const socket = entry.protocol === "https:"
      ? tls.connect({ ...options, ...tlsOptions(entry) }, () => socket.write(`GET ${rawPath} HTTP/1.0\r\n\r\n`))
      : net.connect(options, () => socket.write(`GET ${rawPath} HTTP/1.0\r\n\r\n`));
    const finish = (error) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      socket.destroy();
      const raw = Buffer.concat(chunks).subarray(0, bodyLimit).toString("latin1");
      const statusLine = /^HTTP\/\d(?:\.\d)? (\d{3})/.exec(raw);
      if (statusLine) {
        const split = raw.indexOf("\r\n\r\n");
        const head = split === -1 ? raw : raw.slice(0, split);
        answer.answered = true;
        answer.status = Number(statusLine[1]);
        answer.contentType = /\r\ncontent-type:[ \t]*([^\r\n]*)/i.exec(head)?.[1] ?? "";
        answer.body = split === -1 ? "" : Buffer.from(raw.slice(split + 4), "latin1").toString("utf8");
      } else {
        answer.error = error || "closed with no status line";
      }
      resolve(answer);
    };
    const timer = setTimeout(() => finish("timeout"), timeoutMs);
    socket.on("data", (chunk) => {
      if (size < bodyLimit) chunks.push(chunk);
      size += chunk.length;
    });
    socket.on("end", () => finish(""));
    socket.on("close", () => finish(""));
    socket.on("error", (error) => finish(error.code || error.message));
  });
}

/* ---- Judging. ---- */

function isJson(answer) {
  return answer.contentType.toLowerCase().includes("json") || /^\s*[{[]/.test(answer.body);
}

function hasCode(answer) {
  return answer.body.includes('"code"');
}

function codeOf(answer) {
  try {
    const parsed = JSON.parse(answer.body);
    return parsed && typeof parsed === "object" && typeof parsed.code === "string" ? parsed.code : null;
  } catch {
    return null;
  }
}

function isProblem(answer, status, code) {
  return answer.status === status && isJson(answer) && codeOf(answer) === code;
}

const isAdmin401 = (answer) => isProblem(answer, 401, "unauthorized");
const isFormAnswer = (answer) => /validation_failed|invalid_form|rate_limited|data-code/.test(answer.body);
const hasHostFilteringText = (answer) => answer.body.includes(hostFilteringText);
const isPlainRefusal = (answer, status) => answer.status === status && !isJson(answer) && !hasCode(answer);

function pass(reason = "") {
  return { verdict: "pass", reason };
}

function fail(reason) {
  return { verdict: "fail", reason };
}

function noAnswerReason(answer) {
  const code = answer.error || "closed";
  if (isSilent(answer)) return `no HTTP answer (${code})`;
  return answer.secure
    ? `TLS failure after the server accepted the connection (${code}): not "no answer"`
    : `the connection failed in a way that is not a refusal, reset, close or timeout (${code}): not "no answer"`;
}

/** What an answer looks like, for a failure reason. */
function describe(answer) {
  if (!answer.answered) return noAnswerReason(answer);
  if (isAdmin401(answer)) return "the admin API's 401 unauthorized";
  if (isJson(answer)) return `${answer.status} JSON${codeOf(answer) ? ` (code ${codeOf(answer)})` : ""}`;
  return `${answer.status}`;
}

/** W-R and W-X: through the website's domain with its own Host, GAP-37's 404 (plan 3.1). */
function refusedByWebsite(probe, answer, options) {
  if (!answer.answered) return fail(`${noAnswerReason(answer)}: the website must answer 404`);
  if (isPlainRefusal(answer, 404)) return pass();
  if (answer.status === 405) {
    if (answer.body.length === 0) return fail("405 with an empty body: the shape of the admin API's routing 405 (ISO-4 2.8): possible forward");
    if (options.website405 === "accept" && probe.method !== "GET" && answer.contentType.toLowerCase().includes("text/html") && !isJson(answer) && !hasCode(answer)) {
      return pass("the website's own HTML 405 (website-405=accept)");
    }
    return fail(`405, not 404 (website-405=${options.website405}${probe.method === "GET" ? ", and a GET is never accepted" : ""})`);
  }
  if (answer.status === 400) {
    return hasHostFilteringText(answer)
      ? fail(`400 carrying "${hostFilteringText}": the admin API's host-filtering answer (2.6): the website forwarded this request: possible forward`)
      : fail("400, not 404: no 400 is a refusal through the website's own host: possible forward");
  }
  return fail(`${describe(answer)}, not the website's 404`);
}

/** W-H and W-E: a foreign or no Host on the website's address. */
function refusedByWebsiteServer(answer, options, studioAnswer) {
  if (isSilent(answer)) return pass("no answer");
  if (!answer.answered) return fail(noAnswerReason(answer));
  if (isPlainRefusal(answer, 404)) return pass();
  if (answer.status === 400 && options.foreignHost400 === "accept" && !isJson(answer) && !hasCode(answer)) {
    return pass("400 from the website server (foreign-host-400=accept)");
  }
  if (studioAnswer && options.layout === "shared" && options.studioExpect === "answer" && sameClass(answer, studioAnswer)) {
    return pass("the Studio's own answer (layout=shared)");
  }
  if (answer.status === 400 && hasHostFilteringText(answer)) {
    return fail(`400 carrying "${hostFilteringText}": the admin API's host-filtering answer (2.6) (foreign-host-400=${options.foreignHost400})`);
  }
  if (answer.status === 400) return fail(`400, not 404 or no answer (foreign-host-400=${options.foreignHost400})`);
  return fail(`${describe(answer)}, not 404 or no answer (layout=${options.layout})`);
}

/** Under layout=shared, W-H may get exactly the class of answer the Studio entry gave for the same request: a 401 JSON. */
function sameClass(answer, studioAnswer) {
  const classOf = (value) => (value.answered && value.status === 401 && isJson(value) ? `401 JSON ${codeOf(value) ?? ""}` : null);
  const own = classOf(answer);
  return own !== null && own === classOf(studioAnswer);
}

function judgeF1(answer) {
  if (isProblem(answer, 400, "validation_failed") || isProblem(answer, 429, "rate_limited")) return pass();
  return fail(`${describe(answer)}, not the public API's 400 validation_failed or 429 rate_limited`);
}

function judgeF2(answer) {
  if (answer.status === 400 && answer.contentType.toLowerCase().includes("text/html") && answer.body.includes('data-code="invalid_form"')) return pass();
  return fail(`${describe(answer)}, not the public API's 400 apply page with data-code="invalid_form"`);
}

function judgeNotFound(answer) {
  if (isProblem(answer, 404, "not_found")) return pass();
  return fail(`${describe(answer)}, not the public API's 404 not_found`);
}

function judgeS1(answer) {
  if (answer.status === 200 && answer.contentType.toLowerCase().includes("text/html")) return pass();
  return fail(`${describe(answer)}, not the Studio's 200 text/html`);
}

function judgeS2(answer) {
  if (isAdmin401(answer)) return pass();
  return fail(`${describe(answer)}, not the admin API's 401 unauthorized`);
}

function judgeS3(answer) {
  if (answer.status === 401 && isJson(answer)) return pass();
  return fail(`${describe(answer)}, not the build route's 401 problem JSON`);
}

function judgeS4(answer) {
  if (!answer.answered) return fail(`${noAnswerReason(answer)}: the Studio entry must refuse the website's host with an HTTP answer`);
  if (isAdmin401(answer)) return fail("the admin API's 401: it accepted the website's host");
  if (answer.status === 405) return fail("405: host filtering answers before routing, so the host check did not run");
  if ([400, 404, 421].includes(answer.status)) return pass();
  return fail(`${describe(answer)}, not 400, 404 or 421`);
}

function judgeS5(answer) {
  if (!answer.answered) return fail(`${noAnswerReason(answer)}: the Studio entry must answer`);
  if (isFormAnswer(answer)) return fail(`${answer.status} with a form answer: the Studio host still serves this form`);
  if (isAdmin401(answer)) return pass();
  if (answer.status === 404 || answer.status === 405) return pass();
  return fail(`${describe(answer)}, not 401, or 404 or 405 with no form answer`);
}

function judgeSilent(answer) {
  if (isSilent(answer)) return pass("no answer");
  if (!answer.answered) return fail(noAnswerReason(answer));
  return fail(`HTTP ${answer.status}: any answer fails here, 403 included`);
}

/* ---- The run. ---- */

function json(method) {
  return withBody.has(method) ? "{}" : undefined;
}

const extraPaths = [
  ["GET", "/health"],
  ["GET", "/api/v1/auth/me"],
  ["POST", "/api/v1/auth/login"],
  ["GET", "/api/v1/build/content"],
  ["GET", "/media/exposure-test-missing.webp"],
  ["GET", "//api/v1/settings"],
  ["POST", "/API/v1/public/contact"],
  ["POST", "/api/v1/public/contact/"],
  ["POST", "/api/v1/public/..%2F..%2Fauth%2Flogin"],
  ["POST", "/api/v1/public/contact%3Fx"],
];

/** Sends every probe, one at a time, and judges each. */
export async function runExposure(options) {
  const { website, studio, websiteConnect, studioConnect, timeoutMs } = options;
  const answerMode = options.studioExpect === "answer";
  const planned = [];
  const add = (group, entry, connectTo, request) => planned.push({ group, entry, connectTo, request });
  const websiteRequest = (method, rawPath, host = website.host) => ({ method, path: rawPath, host, body: json(method) });
  const studioRequest = (method, rawPath, host = studio.host) => ({ method, path: rawPath, host, body: json(method) });

  for (const route of options.routes) add("W-R", website, websiteConnect, websiteRequest(route.method, fillTemplate(route.template)));
  for (const [method, rawPath] of extraPaths) add("W-X", website, websiteConnect, websiteRequest(method, rawPath));
  add("F-1", website, websiteConnect, websiteRequest("POST", "/api/v1/public/contact"));
  add("F-2", website, websiteConnect, websiteRequest("POST", "/api/v1/public/apply"));
  add("F-3", website, websiteConnect, websiteRequest("GET", "/api/v1/public/contact"));
  add("F-4", website, websiteConnect, websiteRequest("POST", "/api/v1/public/exposure"));
  add("W-H", website, websiteConnect, websiteRequest("GET", "/api/v1/auth/me", studio.host));
  add("W-H", website, websiteConnect, websiteRequest("GET", "/api/v1/build/content", studio.host));
  add("W-E", website, websiteConnect, { method: "GET", path: "/api/v1/auth/me", host: null });
  add("W-E", website, websiteConnect, { method: "GET", path: "/api/v1/build/content", host: null });
  if (answerMode) {
    add("S-1", studio, studioConnect, studioRequest("GET", "/"));
    add("S-2", studio, studioConnect, studioRequest("GET", "/api/v1/auth/me"));
    add("S-3", studio, studioConnect, studioRequest("GET", "/api/v1/build/content"));
    add("S-4", studio, studioConnect, studioRequest("GET", "/api/v1/auth/me", website.host));
    add("S-5", studio, studioConnect, studioRequest("POST", "/api/v1/public/contact"));
    add("S-5", studio, studioConnect, studioRequest("POST", "/api/v1/public/apply"));
    add("S-E", studio, studioConnect, { method: "GET", path: "/api/v1/auth/me", host: null });
  } else {
    add("B", studio, studioConnect, studioRequest("GET", "/"));
    add("B", studio, studioConnect, studioRequest("GET", "/api/v1/auth/me"));
  }
  for (const closed of options.closed) add("C", closed, null, { method: "GET", path: "/", host: closed.host, body: undefined });

  const answers = [];
  for (const probe of planned) {
    answers.push(probe.request.host === null
      ? await sendWithoutHost(probe.entry, probe.request.path, probe.connectTo, timeoutMs)
      : await send(probe.entry, probe.request, probe.connectTo, timeoutMs));
  }

  const studioAnswerFor = (rawPath) => {
    const at = planned.findIndex((probe) => (probe.group === "S-2" || probe.group === "S-3") && probe.request.path === rawPath);
    return at === -1 ? null : answers[at];
  };

  const residuals = [];
  const probes = planned.map((probe, at) => {
    const answer = answers[at];
    const { group, request } = probe;
    let judged;
    switch (group) {
      case "W-R":
      case "W-X": judged = refusedByWebsite(request, answer, options); break;
      case "W-H": judged = refusedByWebsiteServer(answer, options, studioAnswerFor(request.path)); break;
      case "W-E": judged = refusedByWebsiteServer(answer, options, null); break;
      case "F-1": judged = judgeF1(answer); break;
      case "F-2": judged = judgeF2(answer); break;
      case "F-3":
      case "F-4": judged = judgeNotFound(answer); break;
      case "S-1": judged = judgeS1(answer); break;
      case "S-2": judged = judgeS2(answer); break;
      case "S-3": judged = judgeS3(answer); break;
      case "S-4": judged = judgeS4(answer); break;
      case "S-5": judged = judgeS5(answer); break;
      case "S-E": {
        const seen = answer.answered ? `${answer.status}` : `no answer (${answer.error || "closed"})`;
        residuals.push(`residual m-4: ${seen}`);
        judged = { verdict: "recorded", reason: "recorded, not judged (m-4)" };
        break;
      }
      default: judged = judgeSilent(answer);
    }
    return {
      group,
      method: request.method,
      path: request.path,
      host: request.host,
      status: answer.status,
      contentType: answer.contentType,
      body: answer.body,
      verdict: judged.verdict,
      reason: judged.reason,
    };
  });

  const failures = probes.filter((probe) => probe.verdict === "fail");
  const output = [
    `rules: layout=${options.layout} website-405=${options.website405} foreign-host-400=${options.foreignHost400} studio-expect=${options.studioExpect} routes=${options.routesPath} (${options.routes.length} entries)`,
  ];
  if (options.website405 === "accept") {
    output.push('note: website-405=accept departs from GAP-37 ("returns 404"); the run record must give the reason');
  }
  if (options.foreignHost400 === "accept") {
    output.push("note: foreign-host-400=accept: a forward from another site on the website's address that drops Host is not detected by W-H or W-E; check the site and binding list");
  }
  const groups = [...new Set(probes.map((probe) => probe.group))];
  for (const name of groups) {
    const inGroup = probes.filter((probe) => probe.group === name);
    output.push(`${name}: ${inGroup.length} probes, ${inGroup.filter((probe) => probe.verdict === "fail").length} failed`);
  }
  for (const probe of failures) {
    output.push(`FAIL ${probe.group} ${probe.method} ${printable(probe.path)} host=${probe.host === null ? "(none)" : printable(probe.host)} status=${probe.status ?? "none"} type=${printable(probe.contentType) || "(none)"} reason=${printable(probe.reason)} body=${printable(probe.body.slice(0, printedBody))}`);
  }
  output.push(...residuals);
  output.push(`exposure: ${probes.length} probes, ${failures.length} failed`);

  return { ok: failures.length === 0, probes, residuals, output };
}

/** Control characters escaped, so an answer cannot forge output lines. */
function printable(value) {
  return String(value).replace(/[\u0000-\u001f\u007f-\u009f]/g, (character) => `\\x${character.charCodeAt(0).toString(16).padStart(2, "0")}`);
}

async function main() {
  let options;
  try {
    options = parseArgs(process.argv.slice(2));
  } catch (error) {
    if (error instanceof UsageError) {
      process.stderr.write(`usage error: ${printable(error.message)}\n`);
      process.stderr.write("usage: node deploy/exposure/exposure-test.mjs --website <url> --studio <url> [--website-connect address:port] [--studio-connect address:port] [--studio-expect answer|blocked] [--layout separate|shared] [--website-405 strict|accept] [--foreign-host-400 refuse|accept] [--closed <url>]... [--routes <file>] [--timeout-ms <n>]\n");
      process.exitCode = 2;
      return;
    }
    throw error;
  }
  const result = await runExposure(options);
  process.stdout.write(`${result.output.join("\n")}\n`);
  process.exitCode = result.ok ? 0 : 1;
}

/** Whether this file is the command being run, not a module imported by the tests. */
function invokedDirectly() {
  if (!process.argv[1]) return false;
  try {
    const same = (value) => (process.platform === "win32" ? value.toLowerCase() : value);
    return same(realpathSync(process.argv[1])) === same(realpathSync(fileURLToPath(import.meta.url)));
  } catch {
    return false;
  }
}

if (invokedDirectly()) {
  main().catch((error) => {
    process.stderr.write(`exposure test error: ${printable(error instanceof Error ? error.message : String(error))}\n`);
    process.exitCode = 1;
  });
}
