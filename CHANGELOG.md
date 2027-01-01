# Changelog

## 2.6.0 — 2027-01-01

- Pass a dedicated MCP key as `mcpKey` for `/mcp`. Existing REST clients keep their API key. Missing credentials fail locally. The public demo stays anonymous.
- Use `tools/list` to discover available tools. Member data and actions over MCP are limited to TEST. The SDK covers 92 of 93 operations in API 2.5.0. The anonymous playground uses a separate MCP client.
- Update the two-partner REST sandbox test for protocol 2.0.0.

## 2.5.0 — 2026-12-30

- Cover the same 92 HTTP operations in API 2.5.0. Existing calls keep their defaults.
- Add an optional per-request playback declaration on both feeds and incoming likes. Preserve explicit false and omit unknown support.
- Support Pereval photo proofs and explicit confirmation for setting and removing rules. Expose the source of the overall mark separately from the visible photo indexes.
- Keep owner-only cover advice separate from moderation. Ignore malformed suggestions and preserve all four cover reasons in signed rejection events.

## 2.4.0 — 2026-12-29

- Cover all 92 HTTP operations in API 2.4.0, including reading and replacing member reaction settings and sending and resolving paid superlikes.
- Support world searches across selected countries and audience rules for the owner's country and country comparisons.
- Preserve explicit false settings, expose per-card permissions and allow required note visibility. Validate paid receipts and keep spending credentials off ordinary likes.
- Reject the removed nonempty feed filter `intent` before sending. Use attribute feed conditions instead. Profile badges (`intents`) are unchanged.

## 2.3.0 — 2026-12-28

- Cover all 88 HTTP operations in API 2.3.0. Add catalogs, answers, mappings, attribute search, partner and member audience rules, exchange settings and reaction receipts.
- Add member summaries, status and counters, individual incoming likes, match details and photo review requests.
- Support optional gender preferences, feature discovery, page queries, guarded removal, partial passes, image sizes and profile details on undo.
- Add a sandbox example and regression tests for request paths, explicit false values and stale revisions. Existing v2 calls remain available.
- Preserve guarded deletion headers and structured error fields for explicit member recovery.

## 2.0.0

- Use Partner API 2.0.0 and the `/v2/` REST namespace.
- Support local identifiers and updated member, moderation and messaging operations.

## 1.1.0 — 2026-12-14

- Cover all 53 operations in Partner API 1.3.0.
- Add integration settings, directional chat capabilities, chat attachments, replies and message likes, reviewed profile videos and anonymous MCP demo calls.

## 1.0.1 — 2026-12-04

Include the Node.js types used by the public declarations. TypeScript projects can now install the SDK without adding a separate types package.

## 1.0.0 — 2026-12-04

Initial release of the JavaScript and TypeScript SDK for Pereval partner API 1.0.1.

- Grouped services, typed responses, signed webhooks and event polling.
- ES modules, CommonJS, Axios, Undici, Pino and Winston.
- Composable middleware and custom transports. Optional adapters reuse existing connection pools.
