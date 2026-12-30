import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { Client, ApiError, Webhooks } from "pereval-dating";

function recording(reply = () => Response.json({})) {
  const calls = [];
  const client = new Client("demo", {
    transport: async (req) => {
      calls.push(req);
      return reply(req);
    },
  });
  return { client, calls };
}

test("playback is a per-request header on feed and incoming cards", async () => {
  const { client: c, calls } = recording();
  const header = "X-Profile-Video-Playback";
  for (const support of [true, false, undefined]) {
    const start = calls.length;
    await c.feed.list("me", { limit: 1 }, "ref", support);
    await c.attributes.feed("me", { limit: 1 }, "ref", support);
    await c.likes.list("me", 1, support);
    await c.likes.page("me", { limit: 1 }, support);
    await c.likes.incoming("me", "peer", support);
    const page = calls.slice(start);
    for (const req of page)
      assert.equal(req.headers.get(header), support?.toString() ?? null);
    assert.deepEqual(
      page.map((r) => new URL(r.url).search),
      ["?limit=1", "", "?limit=1", "?limit=1", ""],
    );
    assert.deepEqual(await page[1].json(), { limit: 1 });
    for (const req of page.slice(0, 2))
      assert.equal(req.headers.get("X-Feed-Request-Ref"), "ref");
    await c.members.status("me");
    assert.equal(calls.at(-1).headers.has(header), false);
  }
  const sent = calls.length;
  for (const bad of [0, "false", null, []])
    await assert.rejects(c.feed.list("me", {}, undefined, bad), TypeError);
  assert.equal(calls.length, sent);
});

test("photo rules use explicit confirmation even on removal", async () => {
  const { client: c, calls } = recording(async (req) => {
    const body = await req.clone().json();
    if (body.confirm_photo_proof !== true)
      return Response.json({ error: "invalid" }, { status: 422 });
    return Response.json(body);
  });
  const input = {
    revision: 3,
    confirm: true,
    rules: ["pereval", "pereval_cover"].map((photo_proof) => ({
      mode: "strict",
      until: "match",
      photo_proof,
    })),
  };
  await assert.rejects(
    c.audience.setPartner(input),
    (e) => e instanceof ApiError && e.status === 422,
  );
  assert.deepEqual(await calls[0].json(), input);
  const approved = { ...input, confirm_photo_proof: true };
  assert.deepEqual(await c.audience.setPartner(approved), approved);
  const removal = {
    network_id: "member",
    revision: 5,
    confirm: true,
    rules: [],
  };
  await assert.rejects(
    c.audience.setMember("me", removal),
    (e) => e.status === 422,
  );
  assert.deepEqual(await calls[2].json(), removal);
  const confirmed = { ...removal, confirm_photo_proof: true };
  assert.deepEqual(await c.audience.setMember("me", confirmed), confirmed);
  assert.equal(calls.length, 4);
});

test("verification source, partial matches and cover advice stay separate", async () => {
  const advice = {
    reason: "cover_no_face",
    position: 2,
    url: "https://example.org/2.jpg",
  };
  const profiles = [
    {
      photo_verified: true,
      verification_source: "partner",
      verified_by: "partner",
    },
    {
      photo_verified: true,
      verification_source: "pereval",
      verified_photo_indexes: [1],
    },
    { photo_verified: false, verified_photo_indexes: [0] },
    { photo_verified: true },
  ];
  const { client: c } = recording((req) => {
    if (req.url.endsWith("/capabilities"))
      return Response.json({ photo_proof: true });
    if (req.url.endsWith("/status"))
      return Response.json({
        visible: true,
        moderation: "ok",
        cover_advice: advice,
      });
    return Response.json({ items: profiles });
  });
  assert.equal((await c.capabilities.get()).photo_proof, true);
  assert.deepEqual((await c.feed.list("me")).items, profiles);
  assert.deepEqual(await c.members.status("me"), {
    visible: true,
    moderation: "ok",
    cover_advice: advice,
  });
});

test("signed rejection events preserve all four cover reasons", () => {
  const hooks = new Webhooks("secret");
  for (const reason of [
    "cover_no_face",
    "cover_multiple_faces",
    "cover_too_small",
    "cover_invalid",
  ]) {
    const event = {
      id: "evt",
      type: "member.rejected",
      created_at: "2026-12-30T00:00:00Z",
      data: { member: "me", reason, photo: "https://example.org/1.jpg" },
    };
    const body = JSON.stringify(event);
    const signature =
      "sha256=" + createHmac("sha256", "secret").update(body).digest("hex");
    assert.deepEqual(hooks.parse(body, signature), event);
  }
});

test("bad advice is ignored without swallowing status failures", async () => {
  const hint = {
    reason: "cover_invalid",
    position: 1,
    url: "https://example.org/1.jpg",
  };
  const status = {
    visible: false,
    moderation: "rejected",
    reason: "contact_info",
  };
  for (const bad of [
    null,
    "broken",
    {},
    { ...hint, reason: "unknown" },
    { ...hint, position: 0 },
    { ...hint, position: true },
    { ...hint, url: "" },
  ]) {
    const { client: c } = recording(() =>
      Response.json({ ...status, cover_advice: bad }),
    );
    assert.deepEqual(await c.members.status("me"), status);
  }
  const { client: c } = recording(() =>
    Response.json({ error: "not_found" }, { status: 404 }),
  );
  await assert.rejects(c.members.status("me"), (e) => e.status === 404);
  const broken = recording(() => new Response("{"));
  await assert.rejects(broken.client.members.status("me"), SyntaxError);
});
