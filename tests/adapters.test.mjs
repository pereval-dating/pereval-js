import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { Writable } from "node:stream";
import axios from "axios";
import { Agent } from "undici";
import pino from "pino";
import winston from "winston";
import {
  Client,
  axiosTransport,
  undiciTransport,
  pinoLogger,
  winstonLogger,
  ApiError,
} from "pereval-dating";
test("real Axios and Undici clients preserve bytes, status, cancellation and redirects", async (t) => {
  const server = createServer(async (req, res) => {
    if (req.url === "/redirect") {
      res.writeHead(302, { Location: "/other" });
      res.end();
      return;
    }
    if (req.url === "/empty") {
      res.writeHead(204);
      res.end();
      return;
    }
    const data = [];
    for await (const chunk of req) data.push(chunk);
    res.writeHead(422, { "content-type": "application/octet-stream" });
    res.end(Buffer.concat(data));
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const agent = new Agent();
  t.after(async () => {
    await agent.close();
    server.closeAllConnections();
    server.close();
  });
  const origin = "http://127.0.0.1:" + server.address().port;
  const ax = axios.create({ proxy: false });
  let calls = 0;
  ax.interceptors.request.use((config) => {
    calls++;
    return config;
  });
  for (const send of [axiosTransport(ax), undiciTransport(agent)]) {
    const res = await send(
      new Request(origin, { method: "POST", body: "Привет" }),
    );
    assert.equal(res.status, 422);
    assert.equal(await res.text(), "Привет");
    const redirect = await send(new Request(origin + "/redirect"));
    assert.equal(redirect.status, 302);
    await redirect.text();
    assert.equal((await send(new Request(origin + "/empty"))).status, 204);
    await assert.rejects(
      send(new Request(origin, { signal: AbortSignal.abort() })),
    );
  }
  assert.ok(calls >= 3);
});
test("structured log adapters and composed middleware", async () => {
  const output = [];
  const sink = new Writable({
    write(chunk, enc, cb) {
      output.push(JSON.parse(chunk.toString()));
      cb();
    },
  });
  const w = winston.createLogger({
    transports: [new winston.transports.Stream({ stream: sink })],
  });
  const p = pino({}, sink);
  for (const logger of [pinoLogger(p), winstonLogger(w)]) {
    for (const status of [200, 422, 503]) {
      const trace = [];
      const layer = (n) => (next) => async (r) => {
        trace.push(n);
        const res = await next(r);
        trace.push(-n);
        return res;
      };
      const client = new Client("hidden", {
        logger,
        middleware: [layer(1), layer(2)],
        transport: async () => Response.json({}, { status }),
      });
      if (status === 200) await client.feed.list("private-id");
      else await assert.rejects(client.feed.list("private-id"), ApiError);
      assert.deepEqual(trace, [1, 2, -2, -1]);
    }
  }
  await new Promise((r) => setImmediate(r));
  assert.deepEqual(
    output.map((x) => x.level),
    [30, 40, 50, "info", "warn", "error"],
  );
  assert.doesNotMatch(JSON.stringify(output), /hidden|private-id/);
  w.close();
});
test("a rejected logger cannot replace a transport error", async () => {
  const error = new Error("transport");
  const client = new Client("test", {
    logger: async () => {
      throw new Error("logger");
    },
    transport: async () => {
      throw error;
    },
  });
  await assert.rejects(client.capabilities.get(), (e) => e === error);
});
