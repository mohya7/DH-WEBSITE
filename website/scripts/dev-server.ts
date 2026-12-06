/*
 * npm run dev — the website dev preview (website-dev-hydration).
 *
 * Runs `next dev` on a private loopback port and serves the site in front of
 * it. Each page's HTML goes through src/dev/preview-html.ts, which removes
 * Next's client runtime as `npm run build` does, so nothing hydrates and the
 * ported design scripts run in place, synchronously, as in out/. Everything
 * else (design files, media, Next's 500 error page and its HMR socket) passes
 * through unchanged. Pages are still rendered on request from current source:
 * reload after an edit (there is no live reload).
 *
 * Arguments: only -p/--port <n> and -H/--hostname <h>; anything else stops it.
 * Defaults: port PORT, else 3000; host 127.0.0.1.
 *
 * Never imported by the build (test/dev-preview.test.ts, T1.7).
 */
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import http from "node:http";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { previewResponse } from "../src/dev/preview-html";

const accepted = "accepted: -p/--port, -H/--hostname";

export function parseDevArgs(argv: string[]): { port?: number; hostname?: string } {
  const result: { port?: number; hostname?: string } = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "-p" || arg === "--port") {
      const value = argv[++i];
      const port = Number(value);
      if (value === undefined || !/^\d+$/.test(value) || port < 1 || port > 65535) throw new Error(`dev-server: ${arg} needs a port number from 1 to 65535, not ${value ?? "nothing"}`);
      result.port = port;
    } else if (arg === "-H" || arg === "--hostname") {
      const value = argv[++i];
      if (value === undefined || value === "" || value.startsWith("-")) throw new Error(`dev-server: ${arg} needs a hostname, not ${value ?? "nothing"}`);
      result.hostname = value;
    } else {
      throw new Error(`dev-server: unknown argument ${arg}; ${accepted}`);
    }
  }
  return result;
}

/** The public port: -p/--port, else PORT, else 3000, as `next dev` had. A PORT that is not a port stops it. */
export function publicPort(args: { port?: number }, env: Record<string, string | undefined>): number {
  if (args.port !== undefined) return args.port;
  const value = env.PORT;
  if (value === undefined) return 3000;
  const port = Number(value);
  if (!/^\d+$/.test(value) || port < 1 || port > 65535) throw new Error(`dev-server: PORT must be a port number from 1 to 65535, not ${JSON.stringify(value)}`);
  return port;
}

/** Path and query only: the target host and port are fixed, never taken from the request. */
function targetPath(url: string | undefined): string {
  try {
    const parsed = new URL(url ?? "/", "http://preview.invalid");
    return `${parsed.pathname}${parsed.search}`;
  } catch {
    return "/";
  }
}

const withoutBody = (method: string | undefined, status: number) => method === "HEAD" || status === 204 || status === 304;

/**
 * The preview proxy, not yet listening. Forwards to 127.0.0.1:<upstreamPort>
 * only, with Host rewritten to it and accept-encoding: identity, so an HTML
 * body can be read before it is rewritten.
 */
export function createPreviewServer({ upstreamPort, log = (line: string) => console.log(line) }: { upstreamPort: number; log?: (line: string) => void }): http.Server {
  const upstreamHost = `127.0.0.1:${upstreamPort}`;
  const reported = new Set<string>();

  const server = http.createServer((req, res) => {
    const pathAndQuery = targetPath(req.url);
    const headers = { ...req.headers, host: upstreamHost, "accept-encoding": "identity" };
    const upstream = http.request({ host: "127.0.0.1", port: upstreamPort, method: req.method, path: pathAndQuery, headers }, (upstreamRes) => {
      const status = upstreamRes.statusCode ?? 502;
      const type = String(upstreamRes.headers["content-type"] ?? "");
      if (!type.startsWith("text/html") || withoutBody(req.method, status)) {
        res.writeHead(status, upstreamRes.headers);
        upstreamRes.pipe(res);
        return;
      }
      const chunks: Buffer[] = [];
      upstreamRes.on("data", (chunk: Buffer) => chunks.push(chunk));
      upstreamRes.on("error", () => res.destroy());
      upstreamRes.on("end", () => {
        const decision = previewResponse(status, Buffer.concat(chunks).toString("utf8"));
        const { "content-length": _length, etag: _etag, "transfer-encoding": _encoding, ...rest } = upstreamRes.headers;
        const out: http.OutgoingHttpHeaders = { ...rest, "content-length": Buffer.byteLength(decision.body) };
        if (decision.traces.length > 0) {
          out["content-type"] = "text/plain; charset=utf-8";
          const key = `${pathAndQuery} ${decision.traces.join(", ")}`;
          if (!reported.has(key)) {
            reported.add(key);
            log(`dev-server: refused ${pathAndQuery}: Next's runtime is still in the page (${decision.traces.join(", ")}).`);
          }
        }
        res.writeHead(decision.status, out);
        res.end(decision.body);
      });
    });
    upstream.on("error", () => {
      if (res.headersSent) return res.destroy();
      res.writeHead(502, { "content-type": "text/plain; charset=utf-8" });
      res.end(`dev-server: next dev on ${upstreamHost} did not answer. If it is still starting, reload.\n`);
    });
    req.pipe(upstream);
  });

  // Next's dev error page (status 500 or above, passed through) opens /_next/hmr; its overlay needs it.
  server.on("upgrade", (req: http.IncomingMessage, socket: net.Socket, head: Buffer) => {
    const upstream = net.connect(upstreamPort, "127.0.0.1", () => {
      const lines = [`${req.method} ${targetPath(req.url)} HTTP/${req.httpVersion}`];
      for (let i = 0; i < req.rawHeaders.length; i += 2) {
        const name = req.rawHeaders[i];
        if (name.toLowerCase() === "host" || name.toLowerCase() === "accept-encoding") continue;
        lines.push(`${name}: ${req.rawHeaders[i + 1]}`);
      }
      lines.push(`Host: ${upstreamHost}`, "Accept-Encoding: identity", "", "");
      upstream.write(lines.join("\r\n"));
      if (head.length > 0) upstream.write(head);
      upstream.pipe(socket);
      socket.pipe(upstream);
    });
    upstream.on("error", () => socket.destroy());
    socket.on("error", () => upstream.destroy());
  });

  return server;
}

function freeLoopbackPort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const { port } = probe.address() as net.AddressInfo;
      probe.close(() => resolve(port));
    });
  });
}

function accepting(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = net.connect(port, "127.0.0.1");
    socket.once("connect", () => { socket.destroy(); resolve(true); });
    socket.once("error", () => resolve(false));
  });
}

/** Stops next dev and the server it forks (the grandchild holds the port), on every platform. */
function stopTree(child: ChildProcess): void {
  if (child.pid === undefined) return;
  if (process.platform === "win32") {
    spawnSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], { stdio: "ignore", windowsHide: true });
  } else {
    try {
      process.kill(-child.pid, "SIGTERM");
    } catch {
      // The group is already gone.
    }
  }
}

async function main(): Promise<void> {
  let args: { port?: number; hostname?: string };
  let port: number;
  try {
    args = parseDevArgs(process.argv.slice(2));
    port = publicPort(args, process.env);
  } catch (error) {
    console.error((error as Error).message);
    process.exit(2);
  }
  const hostname = args.hostname ?? "127.0.0.1";
  const internal = await freeLoopbackPort();
  const server = createPreviewServer({ upstreamPort: internal });

  // Bind the public port first: if it is taken, stop before next dev starts, so nothing is left behind.
  await new Promise<void>((resolve) => {
    server.once("error", (error: NodeJS.ErrnoException) => {
      console.error(error.code === "EADDRINUSE" ? `dev-server: ${hostname}:${port} is already in use. Choose another with -p.` : `dev-server: cannot listen on ${hostname}:${port}: ${error.message}`);
      process.exit(1);
    });
    server.listen(port, hostname, () => resolve());
  });

  const nextBin = path.join(process.cwd(), "node_modules", "next", "dist", "bin", "next");
  const child = spawn(process.execPath, [nextBin, "dev", "-p", String(internal), "-H", "127.0.0.1"], {
    stdio: "inherit",
    detached: process.platform !== "win32",
    windowsHide: true,
  });
  console.log(`Website dev preview: http://${hostname}:${port} (next dev on 127.0.0.1:${internal}, client runtime removed)`);

  let stopping = false;
  const stop = async (code: number) => {
    if (stopping) return;
    stopping = true;
    server.close();
    server.closeAllConnections();
    stopTree(child);
    for (const end = Date.now() + 10_000; Date.now() < end; ) {
      if (!(await accepting(internal))) process.exit(code);
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
    if (await accepting(internal)) {
      // C-1: never exit 0 while the internal next dev port is still held.
      console.error(`dev-server: next dev is still listening on 127.0.0.1:${internal} 10 s after the stop (child PID ${child.pid}). Stop it by hand.`);
      process.exit(1);
    }
    process.exit(code);
  };
  process.on("SIGINT", () => void stop(0));
  process.on("SIGTERM", () => void stop(0));
  child.on("exit", (code) => void stop(code ?? 1));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  void main();
}
