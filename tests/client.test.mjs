import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHmac } from "node:crypto";
import { createRequire } from "node:module";
import { Client, ApiError, RpcError, Webhooks } from "pereval-dating";
const fixture = (name) =>
  JSON.parse(readFileSync(new URL("./" + name + ".json", import.meta.url)));
test("all routes and authentication", async () => {
  const seen = new Set();
  const c = new Client("partner", {
    commerceKey: "shop",
    mcpKey: "mcp-test",
    transport: async (r) => {
      const path = new URL(r.url).pathname;
      seen.add(r.method + " " + path);
      assert.equal(r.redirect, "manual");
      const probe = ["/healthz", "/readyz"].includes(path);
      assert.equal(
        r.headers.get("authorization"),
        probe || path === "/mcp/demo" || path.startsWith("/v2/media/video/")
          ? null
          : path === "/mcp"
            ? "Bearer mcp-test"
            : "Bearer partner",
      );
      assert.equal(
        r.headers.get("x-commerce-key"),
        [
          "/v2/commerce/orders",
          "/v2/commerce/superlikes",
          "/v2/commerce/superlikes/resolve",
        ].includes(path)
          ? "shop"
          : null,
      );
      if (path === "/v2/commerce/superlikes")
        return Response.json({ matched: false });
      if (path === "/v2/commerce/superlikes/resolve")
        return Response.json({ status: "cancelled" });
      if (probe) return new Response("ok");
      if (path.startsWith("/v2/media/video/")) {
        assert.equal(
          r.headers.get("range"),
          r.method === "HEAD" ? null : "bytes=2-5",
        );
        return new Response(r.method === "HEAD" ? null : "clip", {
          status: r.method === "HEAD" ? 200 : 206,
          headers: {
            "Content-Type": "video/mp4",
            "Content-Range": "bytes 2-5/10",
          },
        });
      }
      if (/\/messages\/id\/(photo|voice|video-note)$/.test(path)) {
        const mime = path.endsWith("/photo")
          ? "image/jpeg"
          : path.endsWith("/voice")
            ? "audio/mp4"
            : "video/mp4";
        assert.equal(new URL(r.url).searchParams.get("as"), "me");
        return new Response("media", { headers: { "Content-Type": mime } });
      }
      if (r.method === "PUT" && path.endsWith("/messages/id/like")) {
        assert.deepEqual(await r.json(), { as: "me", liked: false });
        return new Response(null, { status: 204 });
      }
      if (path.includes("/photos/"))
        return new Response("image", {
          headers: { "Content-Type": "image/jpeg" },
        });
      return Response.json(
        ["/mcp", "/mcp/demo"].includes(path)
          ? { id: 1, jsonrpc: "2.0", result: {} }
          : {},
      );
    },
  });
  for (const [g, m, args] of fixture("calls")) await c[g][m](...args);
  assert.deepEqual([...seen].sort(), fixture("routes"));
  assert.equal(
    typeof createRequire(import.meta.url)("pereval-dating").Client,
    "function",
  );
});
test("encoding, headers, body and middleware", async () => {
  const requests = [],
    logs = [];
  const c = new Client("secret", {
    middleware: [
      (next) => (r) => {
        r.headers.set("x-test", "yes");
        return next(r);
      },
    ],
    logger: (l) => logs.push(l),
    transport: async (r) => {
      requests.push(r);
      return Response.json({});
    },
  });
  await c.feed.list("a/b", { limit: 3, hidden: false, skip: null }, "feed1");
  await c.likes.withdraw("me", "peer", "action1");
  await c.messages.markRead("match", "me", "msg");
  assert.equal(
    requests[0].url,
    "https://api.pereval.dating/v2/members/a%2Fb/feed?limit=3&hidden=false",
  );
  assert.equal(requests[0].headers.get("x-feed-request-ref"), "feed1");
  assert.equal(requests[1].headers.get("x-action-ref"), "action1");
  assert.equal(requests[1].headers.get("x-test"), "yes");
  assert.equal(new URL(requests[1].url).search, "?from=me");
  assert.deepEqual(await requests[2].json(), { as: "me", up_to: "msg" });
  assert.deepEqual(Object.keys(logs[0]).sort(), [
    "durationMs",
    "level",
    "method",
    "status",
  ]);
});
test("reject invalid inputs, redirects and failed requests without retry", async () => {
  let calls = 0;
  const c = new Client("test", {
    transport: async () => {
      calls++;
      return Response.json(
        { error: "invalid", message: "detail" },
        { status: 422 },
      );
    },
  });
  await assert.rejects(c.commerce.order("q", "r"), /commerce key/);
  await assert.rejects(c.feed.list(".."), TypeError);
  await assert.rejects(
    c.likes.dislike("a", "b"),
    (e) =>
      e instanceof ApiError &&
      e.status === 422 &&
      e.code === "invalid" &&
      e.detail === "detail",
  );
  assert.equal(calls, 1);
  for (const status of [302, 503])
    await assert.rejects(
      new Client("test", {
        transport: async () => new Response("", { status }),
      }).health.live(),
      ApiError,
    );
  await assert.rejects(
    new Client("", {
      mcpKey: "mcp-test",
      transport: async () =>
        Response.json({ error: { code: -1, message: "bad" } }),
    }).mcp.call("method"),
    RpcError,
  );
  assert.throws(() => new Client("test", { origin: "http://example.org" }));
});
test("verify original webhook bytes and validate envelope", () => {
  const hooks = new Webhooks("test");
  const event = {
    type: "like",
    id: "id",
    created_at: "2026-01-01T00:00:00Z",
    data: {},
  };
  const bytes = Buffer.from(JSON.stringify(event));
  const sign = (b) =>
    "sha256=" + createHmac("sha256", "test").update(b).digest("hex");
  assert.deepEqual(hooks.parse(bytes, sign(bytes)), event);
  assert.equal(hooks.verify(bytes, sign("other")), false);
  assert.throws(() => hooks.parse("{}", sign("{}")));
});

test("no key fallback between REST and MCP", async () => {
  const transport = async () => assert.fail("unexpected request");
  const api = new Client("rest", { transport });
  const agent = new Client("", { mcpKey: "mcp", transport });
  await assert.rejects(api.mcp.call("tools/list"), /Missing MCP key/);
  await assert.rejects(agent.capabilities.get(), /Missing API key/);
});

test("MCP-only client keeps the public demo anonymous", async () => {
  const requests = [];
  const agent = new Client("", {
    mcpKey: "agent",
    transport: async (req) => {
      requests.push([
        new URL(req.url).pathname,
        req.headers.get("authorization"),
      ]);
      return Response.json({ jsonrpc: "2.0", id: 1, result: {} });
    },
  });
  await agent.mcp.call("tools/list");
  await agent.mcp.demo("tools/list");
  assert.deepEqual(requests, [
    ["/mcp", "Bearer agent"],
    ["/mcp/demo", null],
  ]);
});

test("rejected MCP call is never retried with the REST key", async () => {
  const keys = [];
  const client = new Client("rest", {
    mcpKey: "agent",
    transport: async (req) => {
      keys.push(req.headers.get("authorization"));
      return Response.json({ error: "unauthorized" }, { status: 401 });
    },
  });
  await assert.rejects(
    client.mcp.call("tools/list"),
    (e) => e instanceof ApiError && e.status === 401,
  );
  assert.deepEqual(keys, ["Bearer agent"]);
});
