#!/usr/bin/env node
/*
 * ISO-6 allow-list gate (plan 3.3): a TCP pass-through on loopback that stands in
 * for the Studio server's network edge in the local two-host simulation.
 *
 *   node deploy/local-two-hosts/allow-list-gate.mjs --listen <port> --target <port> --allow off|<address,...>
 *
 * A connection from an address not on the list is destroyed before any byte is
 * read or written, so it "does not answer", like IIS denyAction="AbortRequest"
 * or a security group's drop. It listens on 127.0.0.1 and forwards to 127.0.0.1
 * only, and refuses anything else at start.
 *
 * It is a STAND-IN. It shows that the exposure test can tell "no answer" from
 * "an answer". It proves nothing about IIS ipSecurity or an AWS security group,
 * and it is not GAP-37 evidence.
 */
import { realpathSync } from "node:fs";
import net from "node:net";
import { fileURLToPath } from "node:url";

const loopback = "127.0.0.1";

function normalise(address) {
  return String(address ?? "").replace(/^::ffff:/i, "");
}

function checkPort(name, value, allowZero) {
  if (!Number.isInteger(value) || value < (allowZero ? 0 : 1) || value > 65535) throw new Error(`${name} must be a port`);
}

/** Starts the gate. Rejects before listening on a host other than 127.0.0.1. */
export async function startGate({ listenPort, targetPort, allow, listenHost = loopback, targetHost = loopback }) {
  if (listenHost !== loopback) throw new Error(`The gate listens on ${loopback} only.`);
  if (targetHost !== loopback) throw new Error(`The gate forwards to ${loopback} only.`);
  checkPort("listenPort", listenPort, true);
  checkPort("targetPort", targetPort, false);
  if (allow !== "off" && (!Array.isArray(allow) || allow.length === 0 || !allow.every((address) => net.isIP(address) !== 0))) {
    throw new Error("allow must be \"off\" or a list of IP addresses.");
  }
  const listed = allow === "off" ? null : new Set(allow.map(normalise));
  const sockets = new Set();
  const track = (socket) => {
    sockets.add(socket);
    socket.on("close", () => sockets.delete(socket));
    socket.on("error", () => socket.destroy());
  };

  const server = net.createServer({ pauseOnConnect: true }, (client) => {
    track(client);
    if (listed !== null && !listed.has(normalise(client.remoteAddress))) {
      client.destroy();
      return;
    }
    const upstream = net.connect(targetPort, loopback);
    track(upstream);
    upstream.on("connect", () => {
      client.pipe(upstream);
      upstream.pipe(client);
      client.resume();
    });
    upstream.on("close", () => client.destroy());
    client.on("close", () => upstream.destroy());
  });

  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(listenPort, loopback, () => resolve(undefined));
  });
  return {
    port: server.address().port,
    close: () => new Promise((resolve) => {
      for (const socket of sockets) socket.destroy();
      server.close(() => resolve(undefined));
    }),
  };
}

function parseGateArgs(argv) {
  const values = new Map();
  for (let at = 0; at < argv.length; at += 2) {
    const option = argv[at];
    if (!["--listen", "--target", "--allow"].includes(option) || argv[at + 1] === undefined) {
      throw new Error("usage: allow-list-gate.mjs --listen <port> --target <port> --allow off|<address,...>");
    }
    values.set(option, argv[at + 1]);
  }
  const port = (option) => {
    const text = values.get(option) ?? "";
    if (!/^[0-9]{1,5}$/.test(text)) throw new Error(`${option} must be a port`);
    return Number(text);
  };
  const allow = values.get("--allow");
  if (allow === undefined) throw new Error("--allow is required: off, or a comma-separated list of addresses");
  return { listenPort: port("--listen"), targetPort: port("--target"), allow: allow === "off" ? "off" : allow.split(",").map((address) => address.trim()) };
}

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
  try {
    const options = parseGateArgs(process.argv.slice(2));
    const gate = await startGate(options);
    process.stdout.write(`allow-list gate (stand-in): ${loopback}:${gate.port} -> ${loopback}:${options.targetPort}, allow=${options.allow === "off" ? "off" : options.allow.join(",")}\n`);
    for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => { gate.close().then(() => process.exit(0)); });
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 2;
  }
}
