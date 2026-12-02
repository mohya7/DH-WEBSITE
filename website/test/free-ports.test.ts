import net from "node:net";
import { describe, expect, it } from "vitest";
import { DEFAULT_CANDIDATES, findFreePortPair } from "./free-ports";

/*
 * These tests never bind a port in 4284-4299: Vitest runs them beside
 * screenshot-parity-browser.test.ts, which uses that range. Each port here is an
 * ephemeral one from the OS (listen on port 0, 127.0.0.1), passed to the helper
 * through its candidates list.
 */
function listen(): Promise<net.Server> {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve(server));
  });
}

function portOf(server: net.Server): number {
  return (server.address() as net.AddressInfo).port;
}

function close(server: net.Server): Promise<void> {
  return new Promise((resolve) => server.close(() => resolve()));
}

/** Two ports the OS just gave out, with their listeners closed again. */
async function releasedPorts(): Promise<[number, number]> {
  const a = await listen();
  const b = await listen();
  const ports: [number, number] = [portOf(a), portOf(b)];
  await close(a);
  await close(b);
  return ports;
}

describe("findFreePortPair", () => {
  it("skips a held port", async () => {
    const held = await listen();
    try {
      const [q, r] = await releasedPorts();
      expect(await findFreePortPair({}, [portOf(held), q, r])).toEqual([q, r]);
    } finally {
      await close(held);
    }
  });

  it("uses the variables when both are set", async () => {
    await expect(
      findFreePortPair({ SCREENSHOT_TEST_PORT: "4290", SCREENSHOT_TEST_CANDIDATE_PORT: "4291" }, []),
    ).resolves.toEqual([4290, 4291]);
  });

  it("rejects equal ports or a single variable", async () => {
    await expect(
      findFreePortPair({ SCREENSHOT_TEST_PORT: "4290", SCREENSHOT_TEST_CANDIDATE_PORT: "4290" }, []),
    ).rejects.toThrow(/differ/);
    await expect(findFreePortPair({ SCREENSHOT_TEST_PORT: "4290" }, [])).rejects.toThrow(/both/);
    await expect(findFreePortPair({ SCREENSHOT_TEST_CANDIDATE_PORT: "4291" }, [])).rejects.toThrow(/both/);
  });

  it("throws when the range is full", async () => {
    const p = await listen();
    const q = await listen();
    try {
      await expect(findFreePortPair({}, [portOf(p), portOf(q)])).rejects.toThrow(/No two free ports/);
    } finally {
      await close(p);
      await close(q);
    }
  });

  it("defaults to 4284-4299", () => {
    expect(DEFAULT_CANDIDATES).toEqual(Array.from({ length: 16 }, (_, i) => 4284 + i));
  });
});
