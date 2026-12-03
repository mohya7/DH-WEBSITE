/*
 * ISO-6 allow-list gate stand-in. c1 stub: it binds 127.0.0.1 whatever it is
 * given, holds every connection and forwards nothing. The implementation
 * follows in c2.
 */
import net from "node:net";

export function startGate({ listenPort }) {
  const sockets = new Set();
  const server = net.createServer((socket) => {
    sockets.add(socket);
    socket.on("close", () => sockets.delete(socket));
    socket.on("error", () => {});
  });
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(listenPort, "127.0.0.1", () => {
      resolve({
        port: server.address().port,
        close: () => new Promise((done) => {
          for (const socket of sockets) socket.destroy();
          server.close(() => done());
        }),
      });
    });
  });
}
