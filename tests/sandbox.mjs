import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { randomUUID } from "node:crypto";
import { Client, ApiError } from "pereval-dating";

const [a, b] = ["PARTNER_A", "PARTNER_B"].map(
  (name) =>
    new Client(process.env[name] ?? "", { origin: process.env.PEREVAL_ORIGIN }),
);
for (const client of [a, b]) {
  const caps = await client.capabilities.get();
  assert.equal(caps.mode, "sandbox");
  assert.equal(caps.protocol_version, "2.0.0");
  await client.health.ready();
  assert.ok((await client.languages.list()).translated.includes("en"));
}
const id = randomUUID(),
  alice = "a-" + id,
  bob = "b-" + id;
function profile(name, gender) {
  return {
    display_name: name,
    gender,
    birth_date: new Date().getUTCFullYear() - 31 + "-03-20",
    age_min: 25,
    age_max: 40,
    languages: ["en"],
    city: { name: "Moscow", country: "RU", lat: 55.7558, lon: 37.6173 },
    consent: {
      network: true,
      cross_language: false,
      given_at: new Date().toISOString(),
      text_version: "2026-10-24",
    },
    photos: ["https://pereval.dating/sandbox/6.png"],
  };
}
try {
  const x = await a.members.upsert(alice, profile("Alice", "female"));
  const y = await b.members.upsert(bob, profile("Bob", "male"));
  const batch = await a.members.upsertBatch([
    { external_id: alice, ...profile("Alice", "female") },
  ]);
  assert.equal(batch.items[0].network_id, x.network_id);
  assert.equal((await b.members.touchBatch([bob])).updated, 1);
  for (let attempt = 0; ; attempt++) {
    const [left, right] = await Promise.all([
      a.members.status(alice),
      b.members.status(bob),
    ]);
    if (left.visible && right.visible) break;
    if (attempt === 19) throw new Error("Sandbox profiles are not visible");
    await delay(3000);
  }
  assert.ok(
    (await a.feed.list(alice)).items.some((p) => p.network_id === y.network_id),
  );
  assert.equal(
    (await a.likes.create({ from: alice, to: y.network_id })).matched,
    false,
  );
  assert.ok(
    (await b.likes.list(bob)).items.some(
      (l) => l.from.network_id === x.network_id,
    ),
  );
  const { match_id: match } = await b.likes.create({
    from: bob,
    to: x.network_id,
  });
  assert.ok(
    (await a.matches.list(alice)).items.some((m) => m.match_id === match),
  );
  const input = { from: bob, text: "Hello!", client_message_id: randomUUID() };
  const msg = await b.messages.send(match, input);
  assert.equal((await b.messages.send(match, input)).id, msg.id);
  const messages = (await a.messages.list(match, alice)).items;
  assert.equal(messages.length, 1);
  assert.equal(messages[0].text, input.text);
  await a.messages.markRead(match, alice, msg.id);
  const first = await a.events.list(0, 1);
  assert.equal(first.items.length, 1);
  assert.equal(first.next_after, first.items[0].seq);
  const next = await a.events.list(first.next_after);
  assert.ok(next.items.some((event) => event.seq > first.next_after));
  assert.ok(next.items.every((event) => event.id !== first.items[0].id));
  await assert.rejects(
    a.members.upsert("invalid-" + id, {}),
    (e) => e instanceof ApiError && e.status === 422 && !!e.code,
  );
  console.log("Node.js sandbox passed");
} finally {
  await Promise.all([
    a.members.remove(alice, "account_deleted"),
    b.members.remove(bob, "account_deleted"),
  ]);
}
