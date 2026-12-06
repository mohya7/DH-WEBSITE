/*
 * website-dev-hydration: `npm run dev` serves each page without Next's client
 * runtime, as `npm run build` ships it, so nothing hydrates and the ported
 * design scripts' work stays in place. These tests cover the pure HTML step
 * (src/dev/preview-html.ts), the proxy (scripts/dev-server.ts), and the
 * boundary that keeps both out of the static build.
 */
import fs from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createPreviewServer, parseDevArgs, publicPort } from "../scripts/dev-server";
import { stripRuntime } from "../src/build/strip-runtime";
import { devRemovals, devRuntimeTraces, previewHtml, previewResponse } from "../src/dev/preview-html";

/*
 * A page as `next dev` 16.4.6 renders it: the runtime elements and design
 * scripts of the real `/` (16 /_next/ chunk scripts with hmr-client, the
 * runtime preload link, the two __next_f payload scripts, the metadata outlet,
 * the boundary-marker pair, and the `_R_` dev bootstrap), with the real
 * `/cases/national-portal` <main> for its body class. Page content between
 * them is trimmed; every tag below is copied verbatim.
 */
const devPage =
  '<!DOCTYPE html><html lang="en"><head><meta charSet="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/>' +
  '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700;800&amp;display=swap" data-precedence="design"/>' +
  '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@2.44.0/tabler-icons.min.css" data-precedence="design"/>' +
  '<link rel="stylesheet" href="/design/d1ebe4132f8cfa8e/index.inline.css" data-precedence="design"/>' +
  '<link rel="stylesheet" href="/design/d1ebe4132f8cfa8e/css/tv.css" data-precedence="design"/>' +
  '<link rel="stylesheet" href="/design/d1ebe4132f8cfa8e/css/responsive.css" data-precedence="design"/>' +
  '<link rel="preload" as="script" fetchPriority="low" href="/_next/static/chunks/%5Bturbopack%5D_browser_dev_hmr-client_hmr-client_ts_199u_f5sukiyp._.js"/>' +
  '<script src="/_next/static/chunks/00k4_next_dist_compiled_react-dom_cjs_react-dom-client_development_1y4owyart30ys.js" async=""></script>' +
  '<script src="/_next/static/chunks/00k4_next_dist_compiled_react-dom_cjs_react-dom_development_1rxc-_47rc03c.js" async=""></script>' +
  '<script src="/_next/static/chunks/00k4_next_dist_compiled_react-dom_13z1ytyd-d3a1._.js" async=""></script>' +
  '<script src="/_next/static/chunks/00k4_next_dist_compiled_react-server-dom-turbopack_0qrnb-4_xtzrc._.js" async=""></script>' +
  '<script src="/_next/static/chunks/00k4_next_dist_compiled_next-devtools_index_0e6jgx5e7j9x3.js" async=""></script>' +
  '<script src="/_next/static/chunks/00k4_next_dist_compiled_1js4mjw-e69v_._.js" async=""></script>' +
  '<script src="/_next/static/chunks/00k4_next_dist_client_14r3spcil86h1._.js" async=""></script>' +
  '<script src="/_next/static/chunks/00k4_next_dist_0t4pagl_e11vw._.js" async=""></script>' +
  '<script src="/_next/static/chunks/00k4_%40swc_helpers_cjs_1ghie641zx9v8._.js" async=""></script>' +
  '<script src="/_next/static/chunks/website_1anvha4rlo79g._.js" async=""></script>' +
  '<script src="/_next/static/chunks/turbopack-website_1gtofudn_cstr._.js" async=""></script>' +
  '<script src="/_next/static/chunks/website_1sxr1554bw_2i._.js" async=""></script>' +
  '<script src="/_next/static/chunks/00k4_next_dist_0d9752qo8oe0w._.js" async=""></script>' +
  '<script src="/_next/static/chunks/website_1a8wbbi7k-nwm._.js" async=""></script>' +
  '<link rel="modulepreload" href="/design/d1ebe4132f8cfa8e/js/hero-fluid.js"/>' +
  '<link rel="modulepreload" href="/design/d1ebe4132f8cfa8e/js/webgl-fluid-lib.js"/>' +
  "<title>Digital Hub | Digital Transformation Company in Egypt</title>" +
  '<script src="/_next/static/chunks/00k4_next_dist_build_polyfills_polyfill-nomodule.js" noModule=""></script>' +
  '</head><body><div hidden=""><!--$--><!--/$--></div>' +
  '<script src="/design/d1ebe4132f8cfa8e/index.inline-1.js"></script>' +
  '<nav class="nav" id="nav" aria-label="Primary"><a class="nav-logo" href="/">Digital Hub</a></nav>' +
  '<script src="/design/d1ebe4132f8cfa8e/index.inline-2.js"></script>' +
  '<div class="mobile-nav" id="mobileNav" aria-hidden="true"><a href="/cases">Case Studies</a></div>' +
  '<main data-page-type="case-study" data-collection="case-studies" data-slug="national-portal" data-design-set="case-study" data-body-class="page-case">' +
  '<section class="hero" id="top"><div class="hero-wires" aria-hidden="true"><canvas id="heroSandCanvas"></canvas><canvas id="heroFluidCanvas"></canvas></div>' +
  '<script src="/design/d1ebe4132f8cfa8e/js/hero-fluid.js" type="module"></script>' +
  '<div class="hero-inner"><h1 class="h1-wrap" aria-label="Your strategy is right."><span class="h1-line"><span>Your strategy is right.</span></span></h1></div></section></main>' +
  '<footer class="footer"><span>© 2026 Digital Hub S.A.E. All rights reserved.</span></footer>' +
  '<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"Organization","name":"Digital Hub"}]}</script>' +
  '<script src="/design/d1ebe4132f8cfa8e/index.inline-3.js"></script>' +
  '<script src="https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js" integrity="sha384-g4NTh/Iv5PPU4xPyhEWqPcwtNXOvdaDI8LLnyYfyNZOjKJeYQyjzQ9X5275eBjpt" crossorigin="anonymous"></script>' +
  '<script src="https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/ScrollTrigger.min.js" integrity="sha384-Z3REaz79l2IaAZqJsSABtTbhjgOUYyV3p90XNnAPCSHg3EMTz1fouunq9WZRtj3d" crossorigin="anonymous"></script>' +
  '<script src="https://cdn.jsdelivr.net/gh/studio-freight/lenis@1.0.23/bundled/lenis.min.js" integrity="sha384-GuiQQtSonx5JfFrW04viv7KCVyTAZZKHCXVtcve0DYt8fUPKLdigmPuBh9XBEUD+" crossorigin="anonymous"></script>' +
  '<script src="/design/d1ebe4132f8cfa8e/index.inline-4.js"></script>' +
  '<script src="/design/d1ebe4132f8cfa8e/index.inline-5.js"></script>' +
  '<script src="/design/d1ebe4132f8cfa8e/index.inline-6.js"></script>' +
  '<script src="/design/d1ebe4132f8cfa8e/js/nav-stay-on-page.js"></script>' +
  "<!--$--><!--/$-->" +
  '<script id="_R_">self.__next_r="e-OVOC5ESL0J5GqSZhiGD";var __nextHmrInitialVersion="0";</script>' +
  '<script src="/_next/static/chunks/%5Bturbopack%5D_browser_dev_hmr-client_hmr-client_ts_199u_f5sukiyp._.js" async=""></script>' +
  "<script>(self.__next_f=self.__next_f||[]).push([0])</script>" +
  '<script>self.__next_f.push([1,"7:\\"/_next/static/chunks/00k4_next_dist_0d9752qo8oe0w._.js\\"\\n8:I[\\"$6\\",[\\"$7\\"],\\"SegmentViewNode\\"]\\n"])</script>' +
  "</body></html>";

/* The Next 16.4.3 build shape, copied verbatim from test/strip-runtime.test.ts (`exported1643`). */
const turbopackBootstrap =
  '<script id="_R_">(globalThis["TURBOPACK"] || (globalThis["TURBOPACK"] = [])).push({"otherChunks":["static/chunks/2rxg2vmc3djp4.js","static/chunks/3rwt2kk_qwk5n.js","static/chunks/3r-o8o3vf8kuq.js"],"runtimeModuleIds":[56944]});</script>';
const exported1643 =
  '<!DOCTYPE html><html lang="en"><head><meta charSet="utf-8"/>' +
  '<link rel="stylesheet" href="/design/h/css/tv.css" data-precedence="design"/>' +
  '<link rel="preload" as="script" fetchPriority="low" href="/_next/static/chunks/2rxg2vmc3djp4.js"/>' +
  '<script src="/_next/static/chunks/3rwt2kk_qwk5n.js" async=""></script>' +
  '<script src="/_next/static/chunks/turbopack-3-ry682tkyiqk.js" async=""></script>' +
  '<script src="/_next/static/chunks/0cz1d0mv5g_q7.js" noModule=""></script></head>' +
  '<body><div hidden=""><!--$--><!--/$--></div><script src="/design/h/index.inline-1.js"></script>' +
  '<main><h1>Title &amp; more</h1><section data-section="hero"></section></main>' +
  '<script src="/design/h/js/nav-stay-on-page.js"></script><!--$--><!--/$-->' +
  turbopackBootstrap +
  '<script src="/_next/static/chunks/2rxg2vmc3djp4.js" async=""></script>' +
  '<script>(self.__next_f=self.__next_f||[]).push([0])</script>' +
  '<script>self.__next_f.push([1,"1:\\"$Sreact.fragment\\"\\n2:\\"/_next/static/chunks/0oj_k98gemfd4.js\\"\\n"])</script></body></html>';

const isRuntimeScript = (tag: string) => /\bsrc="\/_next\//.test(tag) || /\bid="_R_"/.test(tag) || /^<script>$/i.test(tag);
// Case-insensitive, so an upper-case <SCRIPT> tag is counted too (CodeQL js/bad-tag-filter, alert 23).
const scriptTags = (html: string) => html.match(/<script\b[^>]*>/gi) ?? [];
const generic = "a Next identifier (__next, any case)";

describe("the dev preview's HTML step", () => {
  it("T1.1 removes the dev runtime from a page next dev rendered", () => {
    const { html, removed, traces } = previewHtml(devPage);
    for (const left of ["/_next/", "__next_f", "__next_r", "__nextHmr", "TURBOPACK", "static/chunks/", "hmr-client", "<!--$-->", "<!--/$-->"]) {
      expect(html, left).not.toContain(left);
    }
    expect(traces).toEqual([]);
    expect(removed).toEqual({
      "runtime script tags": 16,
      "Turbopack bootstrap script": 0,
      "runtime preload link": 1,
      "payload scripts": 2,
      "empty metadata outlet": 1,
      "empty boundary markers": 1,
      "_R_ dev bootstrap": 1,
    });
  });

  it("T1.2 keeps every design script in place, in order, and synchronous", () => {
    const before = scriptTags(devPage).filter((tag) => !isRuntimeScript(tag));
    const { html } = previewHtml(devPage);
    const after = scriptTags(html);
    expect(before.length).toBe(12);
    expect(after).toEqual(before);
    for (const tag of after) expect(tag).not.toMatch(/\b(async|defer)\b/);
    expect(html).toContain('<script src="/design/d1ebe4132f8cfa8e/js/hero-fluid.js" type="module"></script>');
    expect(html).toContain('integrity="sha384-g4NTh/Iv5PPU4xPyhEWqPcwtNXOvdaDI8LLnyYfyNZOjKJeYQyjzQ9X5275eBjpt"');
    // Neighbours: body-start first in <body>, after-nav after </nav>, the hero module inside the hero.
    expect(html).toMatch(/<body class="page-case"><script src="\/design\/d1ebe4132f8cfa8e\/index\.inline-1\.js"><\/script>/);
    expect(html).toContain('</nav><script src="/design/d1ebe4132f8cfa8e/index.inline-2.js"></script>');
    expect(html).toContain('</canvas></div><script src="/design/d1ebe4132f8cfa8e/js/hero-fluid.js" type="module"></script><div class="hero-inner">');
    expect(html).toMatch(/<script src="\/design\/d1ebe4132f8cfa8e\/js\/nav-stay-on-page\.js"><\/script><\/body><\/html>$/);
  });

  it("T1.3 applies the page's body and html classes as the build does", () => {
    const { html } = previewHtml(devPage);
    expect(html).toContain('<html lang="en" class="nav-shown subpage">');
    expect(html).toContain('<body class="page-case">');
    expect(html.match(/<html[^>]*>/)?.[0]).toBe(stripRuntime(devPage).html.match(/<html[^>]*>/)?.[0]);
    expect(html.match(/<body[^>]*>/)?.[0]).toBe(stripRuntime(devPage).html.match(/<body[^>]*>/)?.[0]);
  });

  it("T1.4 matches the build's stripping on a built page", () => {
    expect(previewHtml(exported1643).html).toBe(stripRuntime(exported1643).html);
    expect(previewHtml(exported1643).traces).toEqual([]);
    expect(previewHtml(exported1643).removed["_R_ dev bootstrap"]).toBe(0);
  });

  it("T1.5 refuses a runtime shape it does not know, rather than serving it", () => {
    const clean = previewHtml(devPage).html;
    expect(previewResponse(200, clean)).toEqual({ status: 200, body: clean, traces: [] });
    expect(previewResponse(200, devPage)).toEqual({ status: 200, body: clean, traces: [] });
    const cases: [string, string[]][] = [
      ["<script>self.__next_x=1</script>", [generic]],
      ["<script>window.__NEXT_DATA__={}</script>", ["a Next global (__NEXT_)", generic]],
      ["<script>self.__NextDevtools=1</script>", [generic]],
      ['<link rel="stylesheet" href="/_next/static/css/a.css">', ["a /_next/ URL"]],
    ];
    for (const [unknown, names] of cases) {
      const page = clean.replace("</body>", `${unknown}</body>`);
      const response = previewResponse(200, page);
      expect(response.status, unknown).toBe(500);
      expect(response.traces, unknown).toEqual(names);
      for (const name of names) expect(response.body, unknown).toContain(name);
      expect(response.body, unknown).not.toContain(unknown);
    }
  });

  it("T1.6 passes Next's dev error pages through unchanged", () => {
    const errorPage = devPage.replace("<title>", "<title>Error: scratch render error ");
    expect(previewResponse(500, errorPage)).toEqual({ status: 500, body: errorPage, traces: [] });
    expect(previewResponse(503, devPage).body).toBe(devPage);
    const notFound = previewResponse(404, devPage);
    expect(notFound).toEqual({ status: 404, body: previewHtml(devPage).html, traces: [] });
    expect(previewResponse(304, "")).toEqual({ status: 304, body: "", traces: [] });
  });

  it("names and explains each dev removal and trace", () => {
    expect(devRemovals.map((removal) => removal.name)).toEqual(["_R_ dev bootstrap"]);
    for (const removal of devRemovals) expect(removal.why.length, removal.name).toBeGreaterThan(40);
    const names = devRuntimeTraces.map((trace) => trace.name);
    expect(new Set(names).size).toBe(names.length);
    expect(names).toEqual(expect.arrayContaining(["a /_next/ URL", "the __next_f payload", "a Next global (__NEXT_)", generic]));
  });
});

describe("the static build cannot reach the dev preview", () => {
  const website = process.cwd();
  const scripts = JSON.parse(fs.readFileSync(path.join(website, "package.json"), "utf8")).scripts as Record<string, string>;

  it("T1.7 (a) the build script does not run it", () => {
    expect(scripts.build).not.toMatch(/dev-server|src\/dev/);
    expect(scripts.build).toMatch(/next build && tsx scripts\/strip-runtime\.ts && tsx scripts\/write-seo\.ts && tsx scripts\/write-web-config\.ts && tsx scripts\/check-output\.ts$/);
  });

  it("T1.7 (b) the dev script ends with the preview server", () => {
    expect(scripts.dev).toMatch(/ && tsx scripts\/dev-server\.ts$/);
  });

  it("T1.7 (c) no build-path source imports it", () => {
    const devDir = path.join(website, "src", "dev");
    const devServer = path.join(website, "scripts", "dev-server.ts");
    const found: Record<string, string[]> = { src: [], scripts: [], blocks: [] };
    const walk = (key: string, dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          if (full !== devDir) walk(key, full);
        } else if (/\.(ts|tsx)$/.test(entry.name) && full !== devServer) found[key].push(full);
      }
    };
    walk("src", path.join(website, "src"));
    walk("scripts", path.join(website, "scripts"));
    walk("blocks", path.join(website, "..", "packages", "blocks", "src"));
    const nextConfig = path.join(website, "next.config.ts");
    expect(fs.existsSync(nextConfig)).toBe(true);
    for (const [key, files] of Object.entries(found)) expect(files.length, key).toBeGreaterThan(0);

    const problems: string[] = [];
    for (const file of [...found.src, ...found.scripts, ...found.blocks, nextConfig]) {
      const text = fs.readFileSync(file, "utf8");
      const specifiers = [...text.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)["']([^"']+)["']/g)].map((match) => match[1]);
      for (const specifier of specifiers) {
        const resolved = specifier.startsWith(".") ? path.resolve(path.dirname(file), specifier) : specifier.startsWith("@/") ? path.join(website, "src", specifier.slice(2)) : null;
        const reachesDev =
          /(^|\/)src\/dev(\/|$)|^@\/dev(\/|$)|dev-server|preview-html/.test(specifier) ||
          (resolved !== null && (resolved === devDir || resolved.startsWith(devDir + path.sep) || resolved.replace(/\.ts$/, "") === devServer.replace(/\.ts$/, "")));
        if (reachesDev) problems.push(`${path.relative(website, file)} imports ${specifier}`);
      }
    }
    expect(problems).toEqual([]);
  });
});

describe("the dev preview server", () => {
  const servers: http.Server[] = [];
  afterEach(async () => {
    await Promise.all(servers.splice(0).map((server) => new Promise<void>((resolve) => { server.closeAllConnections?.(); server.close(() => resolve()); })));
  });
  const listen = (server: http.Server) =>
    new Promise<number>((resolve) => {
      servers.push(server);
      server.listen(0, "127.0.0.1", () => resolve((server.address() as AddressInfo).port));
    });

  it("T1.8 tunnels WebSocket upgrades to the child and is not an open proxy", async () => {
    const seen: { kind: string; url: string; host: string; encoding: string }[] = [];
    const bytes = Buffer.from([0, 1, 2, 250, 251, 252, 0x3c, 0x2f]);
    const stub = http.createServer((req, res) => {
      seen.push({ kind: "http", url: req.url ?? "", host: req.headers.host ?? "", encoding: String(req.headers["accept-encoding"]) });
      if (req.url === "/bin") {
        res.writeHead(200, { "content-type": "application/octet-stream" });
        res.end(bytes);
      } else {
        res.writeHead(200, { "content-type": "text/html; charset=utf-8", etag: '"x"' });
        res.end(devPage);
      }
    });
    stub.on("upgrade", (req, socket) => {
      seen.push({ kind: "upgrade", url: req.url ?? "", host: req.headers.host ?? "", encoding: String(req.headers["accept-encoding"]) });
      socket.end("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n\r\n");
    });
    const stubPort = await listen(stub);
    const previewPort = await listen(createPreviewServer({ upstreamPort: stubPort, log: () => {} }));
    const request = (options: http.RequestOptions) =>
      new Promise<{ status: number; headers: http.IncomingHttpHeaders; body: Buffer }>((resolve, reject) => {
        const req = http.request({ host: "127.0.0.1", port: previewPort, ...options }, (res) => {
          const chunks: Buffer[] = [];
          res.on("data", (chunk: Buffer) => chunks.push(chunk));
          res.on("end", () => resolve({ status: res.statusCode ?? 0, headers: res.headers, body: Buffer.concat(chunks) }));
        });
        req.on("error", reject);
        req.end();
      });

    const upgraded = await new Promise<number>((resolve, reject) => {
      const req = http.request({ host: "127.0.0.1", port: previewPort, path: "/_next/hmr?id=x", headers: { connection: "Upgrade", upgrade: "websocket", host: "evil.example", "accept-encoding": "gzip" } });
      req.on("upgrade", (res, socket) => { socket.destroy(); resolve(res.statusCode ?? 0); });
      req.on("error", reject);
      req.end();
    });
    expect(upgraded).toBe(101);

    const page = await request({ path: "http://evil.example/x", headers: { host: "evil.example", "accept-encoding": "gzip, br" } });
    expect(page.status).toBe(200);
    expect(page.body.toString("utf8")).toBe(previewHtml(devPage).html);
    expect(page.headers.etag).toBeUndefined();
    expect(page.headers["content-length"]).toBe(String(Buffer.byteLength(previewHtml(devPage).html)));

    const binary = await request({ path: "/bin", headers: { "accept-encoding": "gzip" } });
    expect(binary.headers["content-type"]).toBe("application/octet-stream");
    expect(binary.body.equals(bytes)).toBe(true);

    const stubHost = `127.0.0.1:${stubPort}`;
    expect(seen).toEqual([
      { kind: "upgrade", url: "/_next/hmr?id=x", host: stubHost, encoding: "identity" },
      { kind: "http", url: "/x", host: stubHost, encoding: "identity" },
      { kind: "http", url: "/bin", host: stubHost, encoding: "identity" },
    ]);
  });

  it("answers a refused page with 500, as plain text naming the trace", async () => {
    const stub = http.createServer((_req, res) => {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end(devPage.replace("</body>", "<script>self.__next_x=1</script></body>"));
    });
    const stubPort = await listen(stub);
    const logged: string[] = [];
    const previewPort = await listen(createPreviewServer({ upstreamPort: stubPort, log: (line) => logged.push(line) }));
    const res = await fetch(`http://127.0.0.1:${previewPort}/about`);
    expect(res.status).toBe(500);
    expect(res.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    expect(await res.text()).toContain(generic);
    expect(logged.join("\n")).toMatch(/\/about/);
    expect(logged.join("\n")).toContain(generic);
  });
});

describe("the dev preview after an edit (revision 2, plan 2.6)", () => {
  const servers: http.Server[] = [];
  afterEach(async () => {
    await Promise.all(servers.splice(0).map((server) => new Promise<void>((resolve) => { server.closeAllConnections?.(); server.close(() => resolve()); })));
  });
  const listen = (server: http.Server) =>
    new Promise<number>((resolve) => {
      servers.push(server);
      server.listen(0, "127.0.0.1", () => resolve((server.address() as AddressInfo).port));
    });

  const notFound = '<!DOCTYPE html><html lang="en"><head><title>Not found</title></head><body><main data-body-class=""><h1>Page not found</h1></main></body></html>';
  const missingParam = '<!DOCTYPE html><html lang="en"><body><pre>Error: Page "/[[...path]]/page" is missing param</pre></body></html>';

  /*
   * A stub of next dev as plan 2.6 measured it: an unknown path answers 500 until
   * "/" has rendered, then 404; an edit re-arms it. "/broken" is a render error
   * that answers 500 every time, with a different body each time.
   */
  async function child(options: { warmUp?: "ok" | "close" | "hang" } = {}) {
    const state = { armed: true, broken: 0, requests: [] as string[] };
    const stub = http.createServer((req, res) => {
      state.requests.push(`${req.method} ${req.url}`);
      const url = req.url ?? "/";
      if (url === "/") {
        if (options.warmUp === "close") return req.socket.destroy();
        if (options.warmUp === "hang") return;
        state.armed = false;
        res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
        return res.end(devPage);
      }
      if (url === "/broken") {
        state.broken += 1;
        res.writeHead(500, { "content-type": "text/html; charset=utf-8" });
        return res.end(`${missingParam}<!-- render ${state.broken} -->`);
      }
      if (state.armed) {
        res.writeHead(500, { "content-type": "text/html; charset=utf-8" });
        return res.end(missingParam);
      }
      if (url === "/x.png") {
        res.writeHead(404, { "content-type": "application/octet-stream" });
        return res.end(Buffer.from([1, 2, 3]));
      }
      res.writeHead(404, { "content-type": "text/html; charset=utf-8" });
      res.end(notFound);
    });
    const stubPort = await listen(stub);
    const logged: string[] = [];
    const previewPort = await listen(createPreviewServer({ upstreamPort: stubPort, log: (line) => logged.push(line), retryTimeoutMs: 300 }));
    const send = async (path: string, method = "GET") => {
      const res = await fetch(`http://127.0.0.1:${previewPort}${path}`, { method });
      return { status: res.status, type: res.headers.get("content-type"), body: Buffer.from(await res.arrayBuffer()) };
    };
    return { state, logged, send, rearm: () => { state.armed = true; } };
  }

  it("T1.10 (a) answers an unknown path with next dev's own 404 after one warm-up and one retry, and logs the 500", async () => {
    const { state, logged, send } = await child();
    const res = await send("/favicon.ico");
    expect(res.status).toBe(404);
    expect(res.body.toString("utf8")).toBe(previewHtml(notFound).html);
    expect(state.requests).toEqual(["GET /favicon.ico", "GET /", "GET /favicon.ico"]);
    expect(logged).toEqual(["dev-server: next dev answered 500 for /favicon.ico; rendered / (200) and retried: 404"]);
  });

  it("T1.10 (b) retries again after the next edit: nothing is cached", async () => {
    const { state, send, rearm } = await child();
    expect((await send("/favicon.ico")).status).toBe(404);
    rearm();
    expect((await send("/nope")).status).toBe(404);
    expect(state.requests).toEqual(["GET /favicon.ico", "GET /", "GET /favicon.ico", "GET /nope", "GET /", "GET /nope"]);
  });

  it("T1.10 (c) keeps a real render error at 500, with the retry's own body, after one warm-up and one retry", async () => {
    const { state, logged, send } = await child();
    const res = await send("/broken");
    expect(res.status).toBe(500);
    expect(res.body.toString("utf8")).toBe(`${missingParam}<!-- render 2 -->`);
    expect(state.requests).toEqual(["GET /broken", "GET /", "GET /broken"]);
    expect(logged).toEqual(["dev-server: next dev answered 500 for /broken; rendered / (200) and retried: 500"]);
  });

  it("T1.10 (d) never retries a POST", async () => {
    const { state, logged, send } = await child();
    expect((await send("/favicon.ico", "POST")).status).toBe(500);
    expect(state.requests).toEqual(["POST /favicon.ico"]);
    expect(logged).toEqual([]);
  });

  it("T1.10 (e) retries a non-HTML path the same way", async () => {
    const { state, send } = await child();
    const res = await send("/x.png");
    expect(res.status).toBe(404);
    expect(res.type).toBe("application/octet-stream");
    expect(res.body.equals(Buffer.from([1, 2, 3]))).toBe(true);
    expect(state.requests).toEqual(["GET /x.png", "GET /", "GET /x.png"]);
  });

  it("T1.10 (f) answers 502 naming the warm-up when next dev drops it, and does not retry", async () => {
    const { state, logged, send } = await child({ warmUp: "close" });
    const res = await send("/favicon.ico");
    expect(res.status).toBe(502);
    expect(res.type).toBe("text/plain; charset=utf-8");
    const line = res.body.toString("utf8").trim();
    expect(line.split("\n")).toHaveLength(1);
    expect(line).toMatch(/^dev-server: warm-up GET \/ for \/favicon\.ico failed: /);
    expect(state.requests).toEqual(["GET /favicon.ico", "GET /"]);
    expect(logged).toEqual([line]);
  });

  it("T1.10 (g) answers 504 naming the warm-up when next dev does not answer in time", async () => {
    const { state, logged, send } = await child({ warmUp: "hang" });
    const res = await send("/nope");
    expect(res.status).toBe(504);
    const line = res.body.toString("utf8").trim();
    expect(line).toMatch(/^dev-server: warm-up GET \/ for \/nope failed: no answer in 300 ms/);
    expect(state.requests).toEqual(["GET /nope", "GET /"]);
    expect(logged).toEqual([line]);
  });
});

describe("the dev preview's arguments", () => {
  it("T1.9 accepts only the port and host, and refuses anything else", () => {
    expect(parseDevArgs(["-p", "4234"])).toEqual({ port: 4234 });
    expect(parseDevArgs(["--port", "4234"])).toEqual({ port: 4234 });
    expect(parseDevArgs(["-H", "127.0.0.1"])).toEqual({ hostname: "127.0.0.1" });
    expect(parseDevArgs(["--hostname", "127.0.0.1"])).toEqual({ hostname: "127.0.0.1" });
    expect(parseDevArgs(["-p", "4234", "-H", "127.0.0.1"])).toEqual({ port: 4234, hostname: "127.0.0.1" });
    expect(parseDevArgs([])).toEqual({});
    for (const unknown of ["--turbo", "--experimental-https", "foo"]) {
      expect(() => parseDevArgs([unknown]), unknown).toThrow(`dev-server: unknown argument ${unknown}; accepted: -p/--port, -H/--hostname`);
    }
    expect(() => parseDevArgs(["-p"])).toThrow(/-p/);
    expect(() => parseDevArgs(["-p", "port"])).toThrow(/port/);
  });

  it("takes the port from -p, else PORT, else 3000, and refuses a PORT that is not a port", () => {
    expect(publicPort({ port: 4234 }, { PORT: "5000" })).toBe(4234);
    expect(publicPort({}, { PORT: "4235" })).toBe(4235);
    expect(publicPort({}, {})).toBe(3000);
    for (const bad of ["abc", "0", "70000", "42x4", ""]) {
      expect(() => publicPort({}, { PORT: bad }), bad).toThrow(`dev-server: PORT must be a port number from 1 to 65535, not ${JSON.stringify(bad)}`);
    }
  });
});
