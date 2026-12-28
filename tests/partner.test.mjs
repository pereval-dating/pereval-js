import { test } from "node:test";
import assert from "node:assert/strict";
import { Client, ApiError } from "pereval-dating";

test("encoded participants, optional scope, value semantics and stale writes", async () => {
  const calls = [];
  const c = new Client("demo", {
    transport: async (req) => {
      const url = new URL(req.url);
      calls.push([
        req.method,
        url.pathname + url.search,
        req.body ? await req.json() : null,
        req.headers.get("X-Feed-Request-Ref"),
      ]);
      if (req.method === "PUT" && url.pathname.endsWith("/audience"))
        return Response.json(
          { error: "revision_conflict", message: "stale" },
          { status: 409 },
        );
      return Response.json({
        items: [{ can_like: false, attributes: [] }],
        remaining_today: 0,
      });
    },
  });
  await c.likes.incoming("001/a", "user#1");
  await c.members.summaries({ network: false });
  await c.attributes.catalogs("partner");
  const input = {
    conditions: [
      { field: "smoking", version: 1, unknown: "exclude", equals: false },
    ],
    include_view_only: true,
  };
  const page = await c.attributes.feed(0, input, "same-page");
  assert.equal(page.items[0].can_like, false);
  const choice = {
    updated_at: "2026-12-28T00:00:00Z",
    preferred_genders: ["female", "male"],
  };
  await c.members.patch("001", choice);
  const clear = { revision: 0, confirm: true, rules: [] };
  await assert.rejects(
    c.audience.setPartner(clear),
    (e) =>
      e instanceof ApiError &&
      e.status === 409 &&
      e.code === "revision_conflict",
  );
  assert.deepEqual(calls, [
    ["GET", "/v2/members/001%2Fa/likes/user%231", null, null],
    ["GET", "/v2/members?network=false", null, null],
    [
      "GET",
      "/v2/integration/attribute-catalogs?partner_id=partner",
      null,
      null,
    ],
    ["POST", "/v2/members/0/attribute-feed", input, "same-page"],
    ["PATCH", "/v2/members/001", choice, null],
    ["PUT", "/v2/integration/audience", clear, null],
  ]);
});

test("query variants preserve cursors, flags and action references", async () => {
  const calls = [];
  const c = new Client("demo", {
    transport: async (req) => {
      const url = new URL(req.url);
      calls.push([url.pathname + url.search, req.headers.get("X-Action-Ref")]);
      return req.method === "DELETE"
        ? new Response(null, { status: 204 })
        : Response.json({ next_cursor: "next" });
    },
  });
  const result = await c.likes.page("001", {
    count_only: false,
    cursor: "a+b",
  });
  assert.equal(result.next_cursor, "next");
  await c.messages.page("m", { local_id: "001", after: 0 });
  await c.likes.withdrawWithOptions(
    "peer",
    { local_id: "001", include: "profile" },
    "action-1",
  );
  await c.likes.dislikePartial([{ from: "001", to: "peer" }]);
  assert.deepEqual(calls, [
    ["/v2/members/001/likes?count_only=false&cursor=a%2Bb", null],
    ["/v2/matches/m/messages?local_id=001&after=0", null],
    ["/v2/likes/peer?local_id=001&include=profile", "action-1"],
    ["/v2/dislikes?partial=true", null],
  ]);
});

test("guarded deletion receipts and structured errors", async () => {
  const c = new Client("demo", {
    transport: async (req) => {
      if (req.method === "PUT")
        return Response.json(
          {
            error: "member_deleted",
            deletion_id: "del",
            subject: "sender",
            field: "birth_date",
            reason: "required",
          },
          { status: 409 },
        );
      return new Response(null, {
        status: 204,
        headers: req.url.includes("network_id")
          ? { "X-Deletion-Ignored": "true" }
          : { "X-Deletion-ID": "del" },
      });
    },
  });
  assert.deepEqual(
    await c.members.removeWithOptions("001", {
      reason: "account_deleted",
      network_id: "n",
    }),
    { ignored: true },
  );
  assert.deepEqual(await c.members.remove("001", "account_deleted"), {
    deletion_id: "del",
  });
  await assert.rejects(
    c.members.upsert("001", {}),
    (e) =>
      e instanceof ApiError &&
      e.code === "member_deleted" &&
      e.deletion_id === "del" &&
      e.reason === "required" &&
      e.subject === "sender" &&
      e.field === "birth_date",
  );
});
