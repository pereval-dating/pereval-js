#!/bin/sh
# Test both public entry points outside the workspace, without dev dependencies.
set -eu
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
tsc="$PWD/node_modules/.bin/tsc"
archive=$(npm pack --silent --ignore-scripts --pack-destination "$tmp")
cd "$tmp"
echo '{"private":true}' > package.json
npm install --ignore-scripts --no-audit --no-fund "./$archive"
echo 'import { Client } from "pereval-dating";
const agent = new Client("", { mcpKey: "example" });
if (typeof agent.mcp.call !== "function") throw new Error("Missing MCP service");
const client = new Client("example");
if (typeof client.attributes.feed !== "function" || typeof client.audience.setPartner !== "function" || typeof client.reactions.receipt !== "function" || typeof client.exchange.get !== "function") throw new Error("Missing API 2.3");
if (typeof client.actions.getMember !== "function" || typeof client.actions.setMember !== "function" || typeof client.commerce.sendSuperlike !== "function" || typeof client.commerce.resolveSuperlike !== "function") throw new Error("Missing API 2.4");
if (typeof client.feed.list !== "function") throw new Error("Missing feed API");' > smoke.mts
cp smoke.mts smoke.cts
"$tsc" --strict --module NodeNext --target ES2022 smoke.mts smoke.cts
node smoke.mjs
node smoke.cjs
