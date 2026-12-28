import { Client } from "pereval-dating";

const origin = process.env.PEREVAL_ORIGIN;
const key = process.env.PEREVAL_API_KEY;
const id = process.env.PEREVAL_LOCAL_ID;
if (!origin || !key || !id) {
  throw new Error("PEREVAL_ORIGIN / PEREVAL_API_KEY / PEREVAL_LOCAL_ID");
}
const client = new Client(key, { origin });
const caps = await client.capabilities.get();
if (caps.mode !== "sandbox" || !caps.profile_attributes) {
  throw new Error("sandbox / profile_attributes");
}
const catalog = await client.attributes.getCatalog();
const page = await client.attributes.feed(id, { locale: "en" });
console.log(catalog.revision, page.items.length);
