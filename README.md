# Pereval SDK for Node.js

[![Version](https://img.shields.io/github/v/tag/pereval-dating/pereval-js)](https://github.com/pereval-dating/pereval-js/tags)
[![Tests](https://github.com/pereval-dating/pereval-js/actions/workflows/test.yml/badge.svg?branch=main)](https://github.com/pereval-dating/pereval-js/actions/workflows/test.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/pereval-dating/pereval-js/blob/main/LICENSE)
[API documentation](https://pereval.dating/en/docs/) · [API reference](https://pereval.dating/en/docs/reference/)

Server-side client for the Pereval partner API 2.5.0. Keep partner keys on your server. Use separate credentials, event cursors and storage for sandbox and live.

The SDK covers **92 of 93 HTTP operations** in the [API specification](https://pereval.dating/openapi.yaml), including the optional commerce pilot. Use a standard MCP client for the separate [interactive playground](https://pereval.dating/en/docs/agent-kit/#mcp-playground). Check capabilities with your sandbox key before enabling optional features.

## Separate MCP credentials in SDK 2.6.0

[Issue an MCP key](https://pereval.dating/en/docs/agent-kit/#mcp-setup) for the
selected TEST or LIVE connection. Give the agent only `PEREVAL_MCP_KEY` and
pass it as `mcpKey`. Partner calls to `/mcp` now require this key.
Keep the REST key and webhook secret in the application. If you shared a REST
key with an agent, rotate that key in the application and revoke the old one.
The SDK never substitutes one key for the other. The public demo sends neither.

```js
import { Client } from "pereval-dating";
const agent = new Client("", { mcpKey: process.env.PEREVAL_MCP_KEY });
const tools = await agent.mcp.call("tools/list");
```

Check `tools/list` for this connection. The default LIVE tools are
`capabilities` and `list_languages`. Diagnostics, aggregate analytics and
platform settings require additional grants. Member data, actions, events and commerce
are available over MCP only in TEST. Keep actual user operations in the
application's REST client. Before a test write, call the `capabilities` tool
and require `structuredContent.mode` to equal `sandbox`. Stop on any error,
including `isError: true` in a successful HTTP response.

## Installation

Use Node.js 20 or newer. The package includes ESM and CommonJS entry points and TypeScript declarations.

```sh
npm install --save-exact pereval-dating@2.6.0
```

The [npm package](https://www.npmjs.com/package/pereval-dating/v/2.6.0) is also available as a [standalone archive](https://pereval.dating/sdk/pereval-dating-2.6.0.tgz) with its [SHA-256 checksum](https://pereval.dating/sdk/pereval-dating-2.6.0.tgz.sha256).

To build from source, check out `v2.6.0`, run `npm ci && npm test && npm pack` and install the archive with `npm install /path/to/pereval-dating-2.6.0.tgz`.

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

See [service methods](src/index.ts) for arguments and defaults. Groups cover health, capabilities, languages, members, feed, likes, matches, messages, events, moderation, photos, commerce and MCP. JSON fields keep their wire names. Photo downloads return bytes and a content type. Orders and both paid superlike methods require the additional `commerceKey` option.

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

Use two dedicated TEST connections with a small feed and no other event readers. Set `PARTNER_A` and `PARTNER_B` to their REST API keys in the environment. This scenario uses REST only. Optionally set `PEREVAL_ORIGIN` to a trusted HTTPS API origin. Run `npm run test:sandbox` after installing dependencies. The test checks both partners for sandbox mode before writing. It creates two synthetic members, verifies batch updates, discovery, mutual likes, message deduplication, read receipts, event pagination and validation errors, then requests removal of its test members. Test events can still reach configured webhooks. Run this separately from the offline suite.

MIT license.


## Photo checks and playback in API 2.5.0

A profile mark and a selfie match on an individual photo can differ. `photo_verified` is the overall mark. `verification_source` identifies an accepted platform claim (`partner`) or a network check (`pereval`). If `verification_source` is absent, leave the source unknown. Older responses could set `verified_by` to `partner` even for a network check. `verified_photo_indexes` counts **visible photos from zero**. A partial check can match photo 0 even when the profile has no overall mark.

The owner's status may include `cover_advice`. Show it only on a visible profile with moderation `ok` and no recheck in progress. Match its URL and **one-based position in submitted photos** first. Videos do not count in either numbering system. A missing or malformed suggestion says nothing about moderation. Keep using `visible` and `moderation` for their respective decisions. A separate `member.rejected` webhook can carry `cover_no_face`, `cover_multiple_faces`, `cover_too_small` or `cover_invalid`. Check current status before acting on an older event. A photos-only PATCH preserves existing videos. A full PUT must include them to keep them.

For audience rules, check both `attribute_audience` and `photo_proof` in capabilities. Select one criterion per rule.

| Criterion | Requirement |
| --- | --- |
| `verified_photo: true` | An accepted overall mark from either source |
| `photo_proof: "pereval"` | A Pereval mark and at least one visible photo matched by Pereval |
| `photo_proof: "pereval_cover"` | A selfie match on the first visible photo, even if the overall check is incomplete |

Use two separate rules to require both Pereval checks. The [example](examples/photo-proof.ts) prepares a first rule without saving it. After the operator reviews the impact and approves the draft, submit the complete rule set.

```ts
// draft is the reviewed result of firstCoverRule(client).
await client.audience.setPartner({
  ...draft,
  confirm: true,
  confirm_photo_proof: true,
});
```

The SDK never adds either confirmation. If the previous **or** new rules contain `photo_proof`, explicitly send `confirm_photo_proof: true` even when removing the last proof rule. The same applies to a member's rules, which also require `network_id`. Keep the current revision and any required mapping token. On 409, fetch the rules again and request a new review. On 422, inspect the error before changing the request.

The last optional argument `profileVideoPlayback` declares whether the receiving client can play profile videos. Pass `true` or `false` per request. Omit it for unknown support. The SDK sends `X-Profile-Video-Playback` only on the ordinary feed, attribute feed, likes list and single incoming like. This supports aggregate comparisons. It grants no upload rights and records no human view.

```ts
await client.feed.list("me", { limit: 5 }, undefined, true);
await client.attributes.feed("me", { locale: "en" }, undefined, false);
await client.likes.list("me", 10, true);
await client.likes.page("me", { limit: 10 }, false);
await client.likes.incoming("me", peerId, true);
```

## API 2.4.0 features

See the [example](examples/actions.ts) for a country search and per-member reaction settings. Check the capabilities of the partner key on every serving replica before enabling new options. Older servers can ignore new fields.

- With `world_countries`, use `scope=world` and `countries` (for example, DE and FR) on either feed. Start with a new cursor when changing or clearing the search. With `audience_geography`, a rule can check the visitor's `countries`, the owner's `member_countries`, or `same_country` (false requires different known countries). Combine separate rules to restrict both sides.
- The legacy feed filter `intent` has been removed. A nonempty value fails locally. Use `conditions` on the attribute feed for search. Profile `intents` remain display badges.
- With `pair_actions`, configure platform defaults via integration updates. Within `likes` and `superlikes`, `enabled` controls receiving and `send_enabled` controls sending. Read `actions.getMember` and replace overrides with `actions.setMember` using the returned network ID and revision. An empty actions object resets overrides. Re-read after a conflict.
- Check `actions.like.enabled` and `actions.superlike.enabled` independently on fresh profiles. Availability does not imply a sufficient balance. Before attaching a note, inspect `message_visibility`. For guaranteed timing send `require_message_visibility` with `before_match` or `after_match`. On 422 `action_unavailable`, refresh the card. Never silently weaken the requirement or change the reaction.

### Server-side paid superlikes

With `commerce_superlikes` and a spending key, use `commerce.sendSuperlike` with `super: true` and a durable, unique action reference. Reuse it only for the identical request. Never fall back to ordinary likes. For an uncertain result, stop sending and call `commerce.resolveSuperlike` with that reference. This finalizes the operation. An absent send becomes permanently cancelled and late delivery is blocked. Settle the reservation once on `applied`, even when `matched` is false. Release it only on confirmed `cancelled`. If resolution fails or the response is invalid, keep the reservation and retry resolution with the same reference. Never resolve a legacy like.

## API 2.3.0 features

Try the [attribute feed example](examples/attributes.ts) with a sandbox API origin in `PEREVAL_ORIGIN`, a test key in `PEREVAL_API_KEY` and an existing local member ID in `PEREVAL_LOCAL_ID`. It prints the catalog revision and number of profiles. Requesting a feed may use the sandbox quota.

The base `protocol_version` remains `2.0.0`. Check capabilities per key. A platform without extra fields can keep using the ordinary feed.

- With `gender_preferences`, include `updated_at` when changing `preferred_genders`. Omitting the list on an update preserves the existing choice.
- With `profile_attributes`, publish a catalog before submitting answers. Use `attribute_mappings` for explicitly reviewed conversions and `attribute_search` for search conditions. A display label alone never establishes a match.
- With `attribute_audience`, partner and member restrictions both apply. Conditions on unknown values must use `unknown: "exclude"`. Disable liking for cards with `can_like: false`. Never retry by silently dropping a restriction.
- With `partner_exchange`, both sides must allow exchange. Review the impact before confirming closures. Process `like.withdrawn` and `match.closed` even if your local cache still shows the pair.
- For replacement writes, fetch the revision, edit the complete set and send it back. On HTTP 409, re-read and resolve the conflict. On 503 `not_ready`, wait before retrying. Keep the same `operation_id` for retries of one reaction and retrieve its receipt after a timeout.

The same methods are available from the ESM and CommonJS entry points.

| Client method | HTTP operation |
| --- | --- |
| `attributes.definitions()` | `GET /v2/integration/attribute-definitions` |
| `attributes.catalogs(partnerId)` | `GET /v2/integration/attribute-catalogs` |
| `attributes.getCatalog()` | `GET /v2/integration/attributes` |
| `attributes.setCatalog(input)` | `PUT /v2/integration/attributes` |
| `attributes.getMappings()` | `GET /v2/integration/attribute-mappings` |
| `attributes.setMappings(input)` | `PUT /v2/integration/attribute-mappings` |
| `attributes.preview(input)` | `POST /v2/integration/attribute-mappings/preview` |
| `attributes.getAnswers(localId)` | `GET /v2/members/{local_id}/attributes` |
| `attributes.setAnswers(localId, input)` | `PUT /v2/members/{local_id}/attributes` |
| `attributes.feed(localId, input, requestRef)` | `POST /v2/members/{local_id}/attribute-feed` |
| `audience.getPartner()` | `GET /v2/integration/audience` |
| `audience.setPartner(input)` | `PUT /v2/integration/audience` |
| `audience.getMember(localId)` | `GET /v2/members/{local_id}/audience` |
| `audience.setMember(localId, input)` | `PUT /v2/members/{local_id}/audience` |
| `exchange.get()` | `GET /v2/integration/exchange` |
| `exchange.set(input)` | `PUT /v2/integration/exchange` |
| `reactions.submit(input)` | `POST /v2/reaction-operations` |
| `reactions.receipt(id)` | `GET /v2/reaction-operations/{id}` |
| `members.summaries(filters)` | `GET /v2/members` |
| `members.status(localId)` | `GET /v2/members/{local_id}/status` |
| `members.counters(localId)` | `GET /v2/members/{local_id}/counters` |
| `likes.incoming(localId, networkId)` | `GET /v2/members/{local_id}/likes/{network_id}` |
| `matches.get(matchId, localId)` | `GET /v2/matches/{match_id}` |
| `photos.dispute(id)` | `POST /v2/photo-checks/{id}/dispute` |

Use `likes.page`, `matches.page` and `messages.page` with query parameters to keep the full response, including pagination cursors. Use `members.removeWithOptions` for guarded member removal, `likes.withdrawWithOptions` and `likes.undoDislikeWithOptions` for `include=profile`, `likes.dislikePartial` for per-item results and `photos.browse` for image sizes.

### Guarded deletion and return

Use `members.removeWithOptions` with `reason`, `network_id` and `requested_at`. Keep those values stable across retries. The SDK maps the HTTP 204 headers to `ignored: true` if a guard failed, or `deletion_id` if deletion succeeded. Custom transports must preserve response headers. Save the deletion ID. It can also be available on a `member_deleted` error as `ApiError.deletion_id`.

Only send `recreate: true` with that ID after the member has explicitly chosen to register again. A successful upsert with `resume_required: true` still leaves the profile hidden. Check each batch item separately. Use the returned `photo_paths` only for the authorized viewer.

## API 2.0.0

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
