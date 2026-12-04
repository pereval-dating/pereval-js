// Persist by event ID before acknowledging delivery or advancing the cursor.
export async function poll(client, after, storeOnce, saveCursor) {
  const page = await client.events.list(after, 100);
  for (const event of page.items) await storeOnce(event.id, event);
  await saveCursor(page.next_after);
}
export async function receive(client, rawBody, signature, storeOnce) {
  let event;
  try {
    event = client.webhooks.parse(rawBody, signature);
  } catch {
    return 400;
  }
  await storeOnce(event.id, event);
  return 204;
}
