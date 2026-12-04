import { Client } from "pereval-dating";
const key = process.env.PEREVAL_API_KEY;
if (!key) throw new Error("Set PEREVAL_API_KEY");
const client = new Client(key);
const caps = await client.capabilities.get();
if (caps.mode !== "sandbox") throw new Error("Expected sandbox mode");
console.log("Sandbox protocol", caps.protocol_version);
