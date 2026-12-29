import { test } from "node:test";
import assert from "node:assert/strict";
import { Client, ApiError } from "pereval-dating";

const id = "a94699f7-d3fb-420c-924a-cda0529a3052";
const like = {
  local_id: "a",
  network_id: id,
  super: true,
  message: "hello",
  require_message_visibility: "after_match",
};
const actions = {
  like: { enabled: false },
  superlike: { enabled: true, message_visibility: "after_match" },
};
function mock(response) {
  const calls = [];
  const client = new Client("partner", {
    commerceKey: "shop",
    transport: async (r) => {
      calls.push(r);
      return typeof response === "function"
        ? response(r)
        : Response.json(response);
    },
  });
  return { calls, client };
}

test("search, profile badges, effective actions and member overrides", async () => {
  const { calls, client } = mock({
    items: [{ intents: ["serious"], actions }],
  });
  const filters = Object.freeze({
    scope: "world",
    countries: ["DE", "FR"],
    intent: "",
  });
  const page = await client.feed.list("a", filters, "page1");
  assert.deepEqual(page.items[0], { intents: ["serious"], actions });
  assert.equal(new URL(calls[0].url).search, "?scope=world&countries=DE%2CFR");
  assert.equal(calls[0].headers.get("X-Feed-Request-Ref"), "page1");
  await client.attributes.feed("a", filters);
  assert.deepEqual(await calls[1].json(), {
    scope: "world",
    countries: ["DE", "FR"],
  });
  const rule = {
    revision: 0,
    rules: [{ mode: "strict", until: "match", same_country: false }],
  };
  await client.audience.setPartner(rule);
  assert.deepEqual(await calls[2].json(), rule);
  const settings = {
    likes: { enabled: false },
    superlikes: { send_enabled: false, message_visibility: "after_match" },
  };
  await client.integration.update(settings);
  assert.deepEqual(await calls[3].json(), settings);
  const reset = { network_id: id, revision: 0, actions: {} };
  await client.actions.setMember("a", reset);
  assert.deepEqual(await calls[4].json(), reset);
  await assert.rejects(
    client.feed.list("a", { intent: "serious" }),
    /conditions/,
  );
  await assert.rejects(
    client.attributes.feed("a", { intent: "serious" }),
    /conditions/,
  );
  await assert.rejects(client.feed.list("a", { countries: [] }), /country/);
  assert.equal(calls.length, 5);
});

test("paid send, status resolution and ordinary like are independent", async () => {
  const { calls, client } = mock((r) =>
    Response.json(
      r.url.endsWith("/resolve")
        ? { status: "applied", matched: true, match_id: id }
        : { matched: false },
    ),
  );
  await client.likes.create(like);
  assert.equal(calls[0].headers.get("X-Commerce-Key"), null);
  assert.deepEqual(await calls[0].json(), like);
  assert.deepEqual(await client.commerce.sendSuperlike(like, "sl-1"), {
    matched: false,
  });
  assert.deepEqual(await calls[1].json(), like);
  assert.deepEqual(await client.commerce.resolveSuperlike("sl-1"), {
    status: "applied",
    matched: true,
    match_id: id,
  });
  assert.deepEqual(await calls[2].json(), {});
  for (const r of calls.slice(1)) {
    assert.equal(r.headers.get("X-Action-Ref"), "sl-1");
    assert.equal(r.headers.get("X-Commerce-Key"), "shop");
  }
  for (const ref of ["", " x", "x".repeat(129)])
    await assert.rejects(client.commerce.resolveSuperlike(ref));
  await assert.rejects(
    client.commerce.sendSuperlike({ ...like, super: false }, "sl-1"),
  );
  const noKey = new Client("partner", {
    transport: async (r) => calls.push(r),
  });
  await assert.rejects(
    noKey.commerce.sendSuperlike(like, "sl-1"),
    /commerce key/i,
  );
  assert.equal(calls.length, 3);
});

test("reject uncertain receipts and keep a 422 without a fallback", async () => {
  for (const body of [
    {},
    { matched: 0 },
    { matched: true },
    { matched: true, match_id: "bad" },
    { matched: false, match_id: id },
    { matched: false, match_id: null },
  ]) {
    await assert.rejects(
      mock(body).client.commerce.sendSuperlike(like, "sl-1"),
    );
    await assert.rejects(
      mock({ ...body, status: "applied" }).client.commerce.resolveSuperlike(
        "sl-1",
      ),
    );
  }
  for (const body of [
    { status: "cancelled", matched: false },
    { status: "other" },
    { matched: false },
  ]) {
    await assert.rejects(mock(body).client.commerce.resolveSuperlike("sl-1"));
  }
  await assert.rejects(
    mock(() =>
      Response.json({ status: "cancelled" }, { status: 202 }),
    ).client.commerce.resolveSuperlike("sl-1"),
  );
  const { calls, client } = mock(() =>
    Response.json(
      { error: "action_unavailable", subject: "target" },
      { status: 422 },
    ),
  );
  await assert.rejects(
    client.commerce.sendSuperlike(like, "sl-1"),
    (e) =>
      e instanceof ApiError &&
      e.status === 422 &&
      e.code === "action_unavailable" &&
      e.subject === "target",
  );
  assert.equal(calls.length, 1);
});
