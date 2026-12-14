# Pereval SDK for Node.js

[![Version](https://img.shields.io/npm/v/pereval-dating)](https://www.npmjs.com/package/pereval-dating)
[![Tests](https://github.com/pereval-dating/pereval-js/actions/workflows/test.yml/badge.svg?branch=main)](https://github.com/pereval-dating/pereval-js/actions/workflows/test.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/pereval-dating/pereval-js/blob/main/LICENSE)
[API documentation](https://pereval.dating/en/docs/) · [API reference](https://pereval.dating/en/docs/reference/)

Server-side client for the Pereval partner API, protocol 1.3.0. Keep partner keys on your server. Use separate credentials, event cursors and storage for sandbox and live.

## Installation

Run `npm install pereval-dating` in a Node.js 20+ backend.

Run `npm ci && npm test && npm pack` in this checkout. Install the resulting `.tgz` with `npm install /path/to/archive.tgz` in your Node.js 20+ application. Includes ESM, CommonJS and TypeScript declarations.

Set `PEREVAL_API_KEY` to your sandbox key. The [quickstart](examples/quickstart.ts) checks the mode without writing data.

```ts
import { Client } from "pereval-dating";

const client = new Client(process.env.PEREVAL_API_KEY!, {
  webhookSecret: process.env.PEREVAL_WEBHOOK_SECRET,
});
const caps = await client.capabilities.get();
if (caps.mode !== "sandbox") throw new Error("Expected sandbox mode");
const page = await client.feed.list("your-member-id", { limit: 10 });
```

## API

See [service methods](src/index.ts) for arguments and defaults. Groups cover health, capabilities, languages, members, feed, likes, matches, messages, events, moderation, photos, commerce and MCP. JSON fields keep their wire names. Photo downloads return bytes and a content type. Only orders require the additional `commerceKey` option.

## Integrating with an existing application

The default transport is Node fetch. Pass `axiosTransport(axiosInstance)` for Axios 1 with the Node HTTP adapter, or `undiciTransport(agent)` for an Undici Agent or Pool. Reuse an existing logger with `pinoLogger(pinoInstance)` or `winstonLogger(winstonInstance)`. None of these packages is a runtime dependency.

```ts
import { Client, axiosTransport, pinoLogger } from "pereval-dating";
import axios from "axios";
import pino from "pino";

const http = axios.create();
const client = new Client(process.env.PEREVAL_API_KEY!, {
  transport: axiosTransport(http),
  logger: pinoLogger(pino()),
});
```

Implement `Transport` with a function from Request to Promise<Response>. Honor the supplied AbortSignal and return redirects without following them. The timeout defaults to 20,000 ms. A Logger may return a promise. The SDK does not wait for logging to complete. See [custom extensions](examples/extensions.ts).

Applications own sessions and agents passed through adapters. Middleware receives the next sender and returns a sender. The first layer runs first. Log entries contain method, status, duration and level (info, warning or error). Avoid logging URLs, headers and payloads in custom code.

HTTP failures raise `ApiError` with status, code and detail. MCP errors raise `RpcError`. Transport exceptions propagate. There are no automatic retries. Use stable operation references when retrying supported writes. Redirects are disabled and responses are limited to 15 MiB.

## Event delivery

See [polling and webhook handlers](examples/events.mjs). Pass the original request bytes and the `X-Network-Signature` header to `client.webhooks.parse`. Persist each event once by ID across both delivery channels. Start polling at cursor 0 and save the next cursor only after the whole page succeeds.

## Tests

Run `npm test`. Tests use local transports and require no partner credentials.

## Sandbox integration test

Use two dedicated test partners with a small feed. Set `PARTNER_A` and `PARTNER_B` through your environment. Optionally set `PEREVAL_ORIGIN` to a trusted HTTPS API origin. Run `npm run test:sandbox` after installing dependencies. The test checks both partners for sandbox mode before writing. It creates two synthetic members, verifies batch updates, discovery, mutual likes, message deduplication, read receipts, event pagination and validation errors, then requests removal of its test members. Test events can still reach configured webhooks. Run this separately from the offline suite.

MIT license.


## API 1.3.0

Check the platform’s integration settings with `await client.integration.get()` and the viewer’s
directional chat capabilities with `await client.matches.capabilities(matchId, viewer)` before enabling attachment controls.
Use `await client.messages.sendPhoto(matchId, input)` to send a chat photo, or the corresponding voice and video-note methods.
Reuse the sender’s `client_message_id` on retries. Message requests accept `reply_to`, and
history includes reaction and attachment metadata.

Profile video HEAD and GET are anonymous. For example, `await client.media.headVideo(asset)` reads asset headers.
Voice and video downloads accept an optional HTTP byte range. The public MCP demo call
`await client.mcp.demo("tools/list")` never sends the partner key.

Download protected profile photos from your backend using the authorized viewer’s external
ID. Derive the photo key from the lowercase hexadecimal SHA-256 digest of the exact URL
in `photos[]`. See [the published OpenAPI contract](https://pereval.dating/openapi.yaml).
