const http = require("http");

const PORT = 4001;
const clients = new Set();

const server = http.createServer((req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "*");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }

  // SSE stream for cross-port real-time event broadcasting
  if (req.url === "/events" && req.method === "GET") {
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      "Connection": "keep-alive",
    });
    res.write("retry: 1500\n\n");
    clients.add(res);

    req.on("close", () => {
      clients.delete(res);
    });
    return;
  }

  // Publishing events from any app (Customer 8081, Kitchen 8082, Rider 8083, Admin 8084)
  if (req.url === "/publish" && req.method === "POST") {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
    });
    req.on("end", () => {
      if (body) {
        for (const client of clients) {
          try {
            client.write(`data: ${body}\n\n`);
          } catch (e) {
            clients.delete(client);
          }
        }
      }
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: true, subscribers: clients.size }));
    });
    return;
  }

  // Health check
  if (req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ status: "healthy", subscribers: clients.size }));
    return;
  }

  res.writeHead(404);
  res.end();
});

server.listen(PORT, () => {
  console.log(`[GoServe Relay] Realtime multi-app event bus running at http://localhost:${PORT}`);
  console.log(`[GoServe Relay] Bridging Customer (8081) <-> Kitchen (8082) <-> Rider (8083) <-> Admin-Ops (8084)`);
});
