import { test } from "node:test";
import assert from "node:assert/strict";
import { Client } from "pereval-dating";
test("moderation, partial edits and private reads", async () => {
  const seen = [];
  const client = new Client("test", {
    transport: async (req) => {
      const url = new URL(req.url);
      seen.push([
        req.method,
        url.pathname + url.search,
        req.body ? await req.json() : null,
      ]);
      return new Response("{}", {
        headers: { "Content-Type": "application/json" },
      });
    },
  });
  await client.members.patch(0, { height_cm: null });
  await client.moderation.context("q", "i", "verify");
  await client.messages.markReadWithSharing("m", "001", "msg", false);
  await client.messages.remove("m", "msg", "001");
  assert.deepEqual(seen, [
    ["PATCH", "/v2/members/0", { height_cm: null }],
    [
      "POST",
      "/v2/moderation/cases/q/materials/i/context",
      { reason: "verify" },
    ],
    [
      "POST",
      "/v2/matches/m/read",
      { local_id: "001", up_to: "msg", share: false },
    ],
    ["DELETE", "/v2/matches/m/messages/msg?local_id=001", null],
  ]);
});
