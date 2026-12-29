import { Client } from "pereval-dating";

// The caller supplies a server-side client. Reading a feed may use quota.
export async function search(client: Client, id: string) {
  const caps = await client.capabilities.get();
  if (!caps.world_countries || !caps.pair_actions)
    throw new Error("Missing country or reaction support");
  const page = await client.feed.list(id, {
    scope: "world",
    countries: ["DE", "FR"],
  });
  return page.items.map(({ network_id, actions }) => ({
    network_id,
    like: actions?.like.enabled === true,
    superlike: actions?.superlike.enabled === true,
    visibility: actions?.superlike.message_visibility,
  }));
}

// Only call after a member chooses to disable sending superlikes.
export async function disableSending(client: Client, id: string) {
  if (!(await client.capabilities.get()).pair_actions)
    throw new Error("Missing reaction support");
  const current = await client.actions.getMember(id);
  return client.actions.setMember(id, {
    ...current,
    actions: {
      ...current.actions,
      superlikes: { ...current.actions.superlikes, send_enabled: false },
    },
  });
}

// Use only for an unresolved commerce send. Never create a new send here.
export async function settle(client: Client, actionRef: string) {
  const receipt = await client.commerce.resolveSuperlike(actionRef);
  // Persist the result exactly once by actionRef. On error, keep the hold.
  return receipt.status === "applied" ? "capture" : "release";
}
