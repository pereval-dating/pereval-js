export * from "./adapters.js";
import { createHmac, timingSafeEqual } from "node:crypto";
export type Payload = Record<string, unknown>;
export type Query = Record<
  string,
  string | boolean | number | undefined | null
>;
export interface Photo {
  bytes: Uint8Array;
  contentType: string;
}
export type Transport = (request: Request) => Promise<Response>;
export type Middleware = (next: Transport) => Transport;
export interface LogEntry {
  level: "info" | "warning" | "error";
  method: string;
  status: number | null;
  durationMs: number;
}
export type Logger = (entry: LogEntry) => void | Promise<void>;
export interface Options {
  origin?: string;
  webhookSecret?: string;
  mcpKey?: string;
  commerceKey?: string;
  timeoutMs?: number;
  transport?: Transport;
  middleware?: readonly Middleware[];
  logger?: Logger;
}
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    public readonly detail: string,
    public readonly field?: string,
    public readonly reason?: string,
    public readonly subject?: string,
    public readonly deletion_id?: string,
  ) {
    super("Pereval HTTP " + status);
  }
}
export class RpcError extends Error {
  constructor(
    public readonly code: number,
    public readonly detail: string,
  ) {
    super("Pereval RPC " + code);
  }
}
export type Pair = { from: string; to: string; erase?: boolean };
export type Flags = Array<
  "link" | "phone" | "messenger" | "money" | "mass_text"
>;
export type MemberInput = ({ birth_date: string } | { birth_year: number }) & {
  consent: {
    network: boolean;
    cross_language?: boolean;
    world?: boolean;
    given_at?: string;
    text_version?: string;
  };
  display_name: string;
  birth_year?: number;
  birth_date?: string;
  share_read_receipts?: boolean;
  updated_at?: string;
  gender: "male" | "female";
  preferred_genders?: ("male" | "female")[];
  recreate?: boolean;
  deletion_id?: string;
  age_min?: number;
  age_max?: number;
  languages: Array<string>;
  city?: { name?: string; country?: string; lat?: number; lon?: number };
  bio?: string;
  photos: Array<string>;
  videos?: Array<Video>;
  photo_verified?: boolean;
  verification?: {
    method?:
      "selfie" | "video" | "liveness" | "document" | "in_person" | "other";
    provider?: string;
    verified_at?: string;
    check_id?: string;
  };
  intents?: Array<"serious" | "casual" | "friendship">;
  last_active_at?: string;
  height_cm?: number;
  show_distance?: boolean;
};
export type Video = { url: string; poster: string };
export type VerificationStatus =
  "accepted" | "none" | "no_photos" | "partner_not_approved" | "photos_changed";
export type MemberPatch = Partial<
  Omit<
    MemberInput,
    "consent" | "verification" | "height_cm" | "recreate" | "deletion_id"
  >
> & {
  consent?: Partial<MemberInput["consent"]>;
  height_cm?: number | null;
  verification?: MemberInput["verification"] | null;
};
export type NoteVisibility =
  "before_match" | "after_match" | "unsupported" | "unknown";
export type ReactionSetting = { enabled?: boolean; send_enabled?: boolean };
export type ActionSettings = {
  likes?: ReactionSetting;
  superlikes?: ReactionSetting & { message_visibility?: NoteVisibility };
};
export type MemberActions = {
  network_id: string;
  revision: number;
  actions: ActionSettings;
};
export type PairActions = {
  like: { enabled: boolean };
  superlike: { enabled: boolean; message_visibility: NoteVisibility };
};
export type SuperlikeResolution =
  { status: "cancelled" } | ({ status: "applied" } & LikeResult);
export type FeedFilters = Record<string, Query[string] | readonly string[]> & {
  countries?: string | readonly string[] | null;
};

export type Profile = {
  actions?: PairActions;
  photo_paths?: string[];
  avatar_path?: string;
  /** Zero-based Pereval selfie matches in visible photos, even on partial checks. */
  verified_photo_indexes?: number[];
  liked_you?: boolean;
  network_id: string;
  partner: { id?: string; name?: string };
  display_name: string;
  age: number;
  gender: "male" | "female";
  city: string;
  country?: string;
  distance_km?: number;
  languages: Array<string>;
  bio: string;
  bio_original?: string;
  bio_translated: boolean;
  photos: Array<string>;
  videos?: Array<Video>;
  photo_verified: boolean;
  /** A legacy platform mark. For older profiles the source may be unknown. */
  verified_by?: "partner";
  verification_source?: "partner" | "pereval";
  intents: Array<string>;
  height_cm?: number;
  super_like?: {
    message?: string;
    message_original?: string;
    translated?: boolean;
    lang?: string;
    flags?: Flags;
  };
};
export type MediaResponse = { bytes: Buffer; headers: Headers; status: number };
export type MatchCapabilities = {
  can_send_text?: boolean;
  can_reply?: boolean;
  can_like_message?: boolean;
  can_receive_read_receipts?: boolean;
  can_send_photo: boolean;
  can_send_voice: boolean;
  can_send_video_note: boolean;
};
export type IntegrationUpdate = ActionSettings & {
  integration_protocol_version?: string | null;
  capabilities?: Partial<
    Record<
      | "chat.read.track"
      | "chat.read.receipts"
      | "chat.replies.receive"
      | "chat.likes.receive"
      | "chat.photos.receive"
      | "chat.voice.receive"
      | "chat.video_note.receive",
      boolean
    >
  >;
};
export type Integration = ActionSettings & {
  integration_protocol_version: string | null;
  capabilities: Record<string, boolean>;
};
type Sender =
  | { local_id: string | number; from?: never }
  | { from: string; local_id?: never };
export type AttachmentInput = Sender & {
  client_message_id: string;
  reply_to?: string;
};

export type Message = {
  message_id?: string;
  match_id?: string;
  outgoing?: boolean;
  has_photo?: boolean;
  voice_duration_ms?: number;
  video_duration_ms?: number;
  liked?: boolean;
  like_version?: number;
  reply_to?: string;
  id: string;
  from: string;
  client_message_id?: string;
  text: string;
  text_original?: string;
  translated: boolean;
  lang: string;
  created_at: string;
  suspicious?: boolean;
  flags?: Flags;
  read_at?: string;
};
export type PhotoCheckInput = {
  ref: string;
  photos: Array<{ id?: string; url: string }>;
  lang?: "ru" | "en";
  return_url?: string;
};
export type PhotoCheck = {
  id: string;
  ref: string;
  url?: string;
  status:
    | "created"
    | "passed"
    | "partial"
    | "failed"
    | "disputed"
    | "resolved"
    | "expired";
  reason?:
    "no_match" | "no_face" | "many_faces" | "no_gesture" | "virtual_camera";
  attempts: number;
  expires_at: string;
  checked_at?: string;
  dispute_until?: string;
  disputed_at?: string;
  decided_at?: string;
  note?: string;
  photos: Array<{
    id: string;
    url: string;
    comparisons_remaining?: number;
    verdict?: "match" | "no_match" | "unsure" | "no_face";
  }>;
  created_at: string;
};
export type EventEnvelope = {
  local_id?: string;
  id: string;
  type: string;
  created_at: string;
  data: Payload;
};
export type LikeInput = (
  | { local_id: string | number; network_id: string; from?: never; to?: never }
  | { from: string; to: string; local_id?: never; network_id?: never }
) & {
  super?: boolean;
  message?: string;
  require_message_visibility?: "before_match" | "after_match";
};
export type MessageInput = Sender & {
  reply_to?: string;
  text: string;
  client_message_id?: string;
};
export type LanguageList = { translated: Array<string> };
export type DeletionResult = { deletion_id?: string; ignored?: boolean };
export type MemberResult = {
  resume_required?: boolean;
  ignored?: boolean;
  network_id: string;
  photo_verified?: boolean;
  verification?: VerificationStatus;
};
export type BatchResult = {
  items: Array<{
    local_id?: string;
    external_id: string;
    ignored?: boolean;
    resume_required?: boolean;
    network_id?: string;
    photo_verified?: boolean;
    verification?: VerificationStatus;
    error?: {
      code?:
        | "invalid"
        | "location_change_limited"
        | "member_deleted"
        | "stale_registration"
        | "platform_paused";
      message?: string;
      field?: string;
      reason?: string;
      deletion_id?: string;
    };
  }>;
};
export type ActivityResult = { updated?: number };
export type LikeResult = { matched: boolean; match_id?: string };
export type LikePage = {
  total?: number;
  next_cursor?: string;
  items: Array<{ from: Profile; liked_at: string; super?: boolean }>;
};
export type MatchPage = {
  next_cursor?: string;
  items: Array<{
    match_id: string;
    created_at: string;
    with: Profile;
    frozen?: boolean;
    unread_count?: number;
    last_message?: Message | null;
    freeze_reason?: "account_deleting" | "suspended" | "partner_suspended";
  }>;
};
export type AttributeUses = ("display" | "search" | "audience")[];
export type AttributeValue = string | string[] | number | boolean;
export type AttributeLabel = Record<string, string>;
export type ReactionOperation = {
  operation_id: string;
  local_id: string;
  network_id: string;
  decision: "like" | "pass";
};
export type ExchangeWrite = {
  revision: number;
  mode: "all" | "selected";
  partner_ids: Array<string>;
  confirm_close?: boolean;
};
const coverReasons = [
  "cover_no_face",
  "cover_multiple_faces",
  "cover_too_small",
  "cover_invalid",
] as const;
export type CoverReason = (typeof coverReasons)[number];
export type CoverAdvice = {
  reason: CoverReason;
  /** One-based in submitted photos, excluding videos. Check the URL too. */
  position: number;
  url: string;
};
export type MemberRejectionReason =
  | CoverReason
  | "photo_nudity"
  | "offensive_text"
  | "contact_info"
  | "photo_unavailable"
  | "video_invalid"
  | "video_too_long"
  | "video_unavailable"
  | "video_nudity";
export type MemberRejectedEvent = EventEnvelope & {
  type: "member.rejected";
  data: {
    member: string;
    reason: MemberRejectionReason;
    photo?: string;
    video?: string;
    materials?: ExcludedMaterial[];
  };
};
export type MemberStatus = {
  /** Optional owner advice. This alone never changes moderation or visibility. */
  cover_advice?: CoverAdvice;
  network_id: string;
  network: boolean;
  moderation: "pending" | "ok" | "rejected";
  reason?: string;
  rechecking?: boolean;
  visible: boolean;
  reasons: Array<string>;
  photos: PhotoCounts;
  unavailable_media?: Array<UnavailableMedium>;
  retry_at?: string;
  excluded_materials?: Array<ExcludedMaterial>;
  rejected_media: Array<RejectedMedium>;
};
export type MemberCounters = {
  incoming_likes: number;
  unread_messages?: number;
  unread_chats?: number;
};
export type MemberSummaries = {
  next_cursor?: string;
  sync_at?: string;
  items: Array<MemberSummary>;
};
export type AttributeFeedPage = {
  items: Array<AttributeProfile>;
  remaining_today: number;
  next_cursor?: string;
  refresh_cursor?: string;
  restarted?: boolean;
};
export type ReactionReceipt = {
  operation_id: string;
  request_hash: string;
  decision: "like" | "pass";
  outcome: "confirmed" | "rejected";
  matched: boolean;
  match_id?: string;
};
export type ExchangeSettings = {
  partner_id: string;
  revision: number;
  mode: "all" | "selected";
  partner_ids: Array<string>;
};
export type AttributeDefinitions = {
  definitions: Array<AttributeDefinition>;
};
export type MappingRef = {
  field: string;
  version: number;
};
export type MappingLocal = {
  field: string;
  version: number;
  option?: string;
};
export type MappingSource = {
  partner_id: string;
  field: string;
  version: number;
};
export type MappingBinding = {
  field: string;
  version: number;
  definition: string;
  values?: Record<string, "true" | "false">;
};
export type MappingCatalogs = {
  partner_id: string;
  fields: CatalogField[];
  partners: Array<CatalogPartner>;
  source?: SourceCatalog;
};
export type MappingConfig = {
  revision: number;
  published: Array<MappingRef>;
  bindings: Array<MappingBinding>;
  rules: Array<MappingRule>;
};
export type MappingSettings = {
  config: MappingConfig;
  warnings: Array<MappingWarning>;
};
export type MappingPreview = {
  local: MappingLocal;
  source: MappingSource;
  value: AttributeValue | null;
  min?: number;
  max?: number;
  draft?: MappingConfig;
};
export type MappingResult = {
  result: "match" | "no_match" | "unknown";
  reason: "direct" | "shared" | "missing" | "unmapped" | "units";
  converted_value?: number;
};
export type AudienceRule = {
  mode: "strict" | "invite" | "view_only";
  until: "match" | "conversation" | "continuous";
} & (
  | {
      photo_proof: "pereval" | "pereval_cover";
      verified_photo?: never;
      member_countries?: never;
      same_country?: never;
      countries?: never;
      genders?: never;
      owner_first?: never;
      condition?: never;
    }
  | {
      photo_proof?: never;
      member_countries?: never;
      same_country?: never;
      verified_photo: true;
      countries?: never;
      genders?: never;
      owner_first?: never;
      condition?: never;
    }
  | {
      photo_proof?: never;
      member_countries?: never;
      same_country?: never;
      countries: Array<string>;
      verified_photo?: never;
      genders?: never;
      owner_first?: never;
      condition?: never;
    }
  | {
      photo_proof?: never;
      member_countries?: never;
      same_country?: never;
      genders: Array<"male" | "female">;
      verified_photo?: never;
      countries?: never;
      owner_first?: never;
      condition?: never;
    }
  | {
      photo_proof?: never;
      member_countries?: never;
      same_country?: never;
      owner_first: true;
      verified_photo?: never;
      countries?: never;
      genders?: never;
      condition?: never;
    }
  | {
      photo_proof?: never;
      member_countries?: never;
      same_country?: never;
      condition: AttributeCondition & { unknown: "exclude" };
      verified_photo?: never;
      countries?: never;
      genders?: never;
      owner_first?: never;
    }
  | {
      photo_proof?: never;
      member_countries: string[];
      same_country?: never;
      verified_photo?: never;
      countries?: never;
      genders?: never;
      owner_first?: never;
      condition?: never;
    }
  | {
      same_country: boolean;
      photo_proof?: never;
      member_countries?: never;
      verified_photo?: never;
      countries?: never;
      genders?: never;
      owner_first?: never;
      condition?: never;
    }
);
export type AudienceWrite = {
  /** Supply true explicitly when either the old or the new rules use photo_proof. */
  confirm_photo_proof?: boolean;
  network_id?: string;
  revision: number;
  confirm: true;
  pause_supported?: boolean;
  mapping_token?: string;
  rules: Array<AudienceRule>;
};
export type Audience = {
  network_id?: string;
  revision: number;
  rules: Array<AudienceRule>;
  pause_supported: boolean;
  mapping_token: string;
  needs_review: boolean;
};
export type AttributeCondition = {
  field: string;
  version: number;
  unknown: "exclude" | "include";
} & (
  | { any_of: Array<string>; all_of?: never; equals?: never; range?: never }
  | { all_of: Array<string>; any_of?: never; equals?: never; range?: never }
  | { equals: boolean; any_of?: never; all_of?: never; range?: never }
  | { range: AttributeRange; any_of?: never; all_of?: never; equals?: never }
);
export type AttributeCatalog = {
  revision: number;
  fields: Array<AttributeField>;
};
export type AttributeAnswers = {
  network_id: string;
  revision: number;
  answers: Array<AttributeAnswer>;
};
export type AttributeFeedRequest = {
  countries?: string[];
  locale?: string;
  cursor?: string;
  limit?: number;
  scope?: "nearby" | "world";
  radius_km?: number;
  lat?: number;
  lon?: number;
  city?: string;
  country?: string;
  age_min?: number;
  age_max?: number;
  gender?: "male" | "female";
  language?: string;
  verified_only?: boolean;
  background?: boolean;
  include_view_only?: boolean;
  conditions?: Array<AttributeCondition>;
};
export type ExcludedMaterial = {
  type: "bio" | "photo" | "video" | "poster";
  position?: number;
  reason: string;
};
export type AttributeProfile = Profile & {
  can_like?: boolean;
  attributes: Array<DisplayAttribute>;
};
export type MatchDetails = {
  match_id: string;
  created_at: string;
  with: Profile;
  frozen: boolean;
  freeze_reason?: "account_deleting" | "suspended" | "partner_suspended";
  unread_count?: number;
  last_message?: Message | null;
};
export type IncomingLikeResult =
  { from: Profile; liked_at: string; super: boolean } | { match_id: string };
export type MemberFilters = {
  limit?: number;
  network?: boolean;
  since?: string;
  cursor?: string;
};
export type CatalogField = {
  key: string;
  version: number;
  type: "single" | "multi" | "boolean" | "number" | "text";
  label: AttributeLabel;
  allowed_uses?: AttributeUses;
  unit?: string;
  min?: number;
  max?: number;
  options?: Array<AttributeOption>;
};
export type PhotoCounts = {
  approved: number;
  pending: number;
  rejected: number;
};
export type UnavailableMedium = {
  type: "photo" | "video" | "poster";
  position: number;
};
export type RejectedMedium = {
  type: "photo" | "video" | "poster";
  position: number;
  url: string;
  reason: string;
};
export type AttributeDefinition = {
  key: string;
  type: "boolean" | "number";
  label: AttributeLabel;
  unit?: string;
};
export type CatalogPartner = {
  partner_id: string;
  name: string;
};
export type SourceCatalog = {
  partner_id: string;
  name: string;
  fields: CatalogField[];
  bindings: Array<MappingBinding>;
};
export type MappingRule = {
  local: MappingLocal;
  source: MappingSource;
  accept?: Array<string>;
  reject?: Array<string>;
  min?: number;
  max?: number;
};
export type MappingWarning = {
  section: "published" | "bindings" | "rules";
  index: number;
};
export type AttributeField = {
  key: string;
  version: number;
  type: "single" | "multi" | "number" | "boolean" | "text";
  label: AttributeLabel;
  allowed_uses: AttributeUses;
  unit?: string;
  min?: number;
  max?: number;
  options?: Array<AttributeOption>;
};
export type AttributeAnswer = {
  field: string;
  version: number;
  uses: AttributeUses;
  value: AttributeValue;
};
export type DisplayAttribute = {
  field: string;
  version: number;
  type: string;
  locale: string;
  label: string;
  display: Array<string>;
};
export type AttributeRange = {
  min?: number;
  max?: number;
};
export type AttributeOption = {
  key: string;
  label: AttributeLabel;
};
export type MemberSummary =
  | {
      local_id: string;
      network_id: string;
      updated_at: string;
      network: boolean;
      visible: boolean;
    }
  | { local_id: string; deleted: true; deleted_at: string };

export type Capabilities = {
  world_countries?: boolean;
  audience_geography?: boolean;
  pair_actions?: boolean;
  commerce_superlikes?: boolean;
  gender_preferences?: boolean;
  partner_exchange?: boolean;
  profile_attributes?: boolean;
  attribute_mappings?: boolean;
  attribute_search?: boolean;
  attribute_audience?: boolean;
  photo_proof?: boolean;

  chat_photos: boolean;
  chat_voice: boolean;
  chat_video_notes: boolean;
  protocol_version: string;
  mode: "sandbox" | "live";
  commerce_enabled: boolean;
  commerce_live_zero_only: boolean;
  commerce_pilot: boolean;
  client_message_id: boolean;
  videos: boolean;
  photo_checks: boolean;
  profile_moderation: boolean;
};
export type FeedPage = {
  refresh_cursor?: string;
  restarted?: boolean;
  items: Array<Profile>;
  remaining_today: number;
  next_cursor?: string;
};
export type EventPage = {
  items: Array<{
    seq: number;
    local_id?: string;
    id: string;
    type: string;
    created_at: string;
    data: Payload;
  }>;
  next_after: number;
};
export type MessagePage = {
  items: Array<Message>;
  next_cursor?: string;
  match?: MatchPage["items"][number] | null;
  capabilities?: MatchCapabilities;
};

const max = 21 * 1024 * 1024;
function segment(value: string): string {
  if (typeof value !== "string" || !value || value === "." || value === "..")
    throw new TypeError("Invalid path segment");
  return encodeURIComponent(value);
}
function object(v: unknown): v is Payload {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
async function read(response: Response): Promise<Buffer> {
  const reader = response.body?.getReader();
  if (!reader) return Buffer.alloc(0);
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.length;
      if (length > max) {
        await reader.cancel();
        throw new RangeError("Response exceeds 21 MiB");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks, length);
}
export class Webhooks {
  #secret: string;
  constructor(secret: string) {
    this.#secret = secret;
  }
  verify(body: string | Uint8Array, signature: string): boolean {
    if (
      !this.#secret.trim() ||
      typeof signature !== "string" ||
      !/^sha256=[a-f0-9]{64}$/.test(signature)
    )
      return false;
    return timingSafeEqual(
      createHmac("sha256", this.#secret).update(body).digest(),
      Buffer.from(signature.slice(7), "hex"),
    );
  }
  parse(body: string | Uint8Array, signature: string): EventEnvelope {
    if (!this.verify(body, signature))
      throw new Error("Invalid webhook signature");
    const e: unknown = JSON.parse(
      typeof body === "string"
        ? body
        : new TextDecoder("utf-8", { fatal: true }).decode(body),
    );
    if (
      !object(e) ||
      typeof e.id !== "string" ||
      !e.id ||
      typeof e.type !== "string" ||
      !e.type ||
      !object(e.data) ||
      typeof e.created_at !== "string" ||
      !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(
        e.created_at,
      ) ||
      !Number.isFinite(Date.parse(e.created_at)) ||
      new Date(e.created_at.slice(0, 10)).toISOString().slice(0, 10) !==
        e.created_at.slice(0, 10)
    )
      throw new Error("Invalid event envelope");
    return e as EventEnvelope;
  }
}
function validAdvice(value: unknown): value is CoverAdvice {
  return (
    object(value) &&
    coverReasons.some((reason) => value.reason === reason) &&
    typeof value.position === "number" &&
    Number.isSafeInteger(value.position) &&
    value.position > 0 &&
    typeof value.url === "string" &&
    value.url.length > 0
  );
}
function playbackHeaders(value?: boolean) {
  if (value !== undefined && typeof value !== "boolean")
    throw new TypeError("profileVideoPlayback must be a boolean");
  return { "X-Profile-Video-Playback": value?.toString() };
}
function withoutIntent<T extends object>(input: T): T {
  if (!("intent" in input)) return input;
  if (input.intent != null && input.intent !== "")
    throw new TypeError(
      "Feed intent was removed. Use conditions in attributes.feed (attribute-feed).",
    );
  const copy = { ...input };
  Reflect.deleteProperty(copy, "intent");
  return copy;
}

function feedQuery(filters: FeedFilters = {}): Query {
  const query: Query = {};
  for (const [key, value] of Object.entries(withoutIntent(filters))) {
    if (typeof value === "object" && value !== null) {
      if (
        key !== "countries" ||
        !Array.isArray(value) ||
        !value.length ||
        value.some((code) => typeof code !== "string" || code.includes(","))
      )
        throw new TypeError("Expected a non-empty list of country codes");
      query[key] = value.join(",");
    } else query[key] = value;
  }
  return query;
}

const superlikesPath = "/v2/commerce/superlikes";
function validateSuperlikeReceipt(value: Payload, resolve: boolean): void {
  if (
    resolve &&
    value.status === "cancelled" &&
    !("matched" in value) &&
    !("match_id" in value)
  )
    return;
  const match = value.match_id;
  if (
    (resolve ? value.status !== "applied" : "status" in value) ||
    typeof value.matched !== "boolean" ||
    (value.matched
      ? typeof match !== "string" ||
        !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(match) ||
        match === "00000000-0000-0000-0000-000000000000"
      : "match_id" in value)
  ) {
    throw new Error("Invalid superlike receipt");
  }
}

export class Client {
  #key: string;
  #mcpKey: string;
  #origin: string;
  #commerce: string;
  #timeout: number;
  #send: Transport;
  #logger?: Options["logger"];
  readonly webhooks: Webhooks;
  constructor(apiKey: string, options: Options = {}) {
    const origin = new URL(options.origin ?? "https://api.pereval.dating");
    if (
      (!apiKey.trim() && !options.mcpKey?.trim()) ||
      /[\r\n]/.test(options.mcpKey ?? "") ||
      /[\r\n]/.test(apiKey) ||
      origin.protocol !== "https:" ||
      origin.username ||
      origin.password ||
      origin.pathname !== "/" ||
      origin.search ||
      origin.hash
    )
      throw new TypeError("Expected an API or MCP key and HTTPS origin");
    this.#key = apiKey;
    this.#mcpKey = options.mcpKey ?? "";
    this.#origin = origin.origin;
    this.#commerce = options.commerceKey ?? "";
    this.#timeout = options.timeoutMs ?? 20000;
    if (
      !Number.isSafeInteger(this.#timeout) ||
      this.#timeout <= 0 ||
      this.#timeout > 2147483647
    )
      throw new RangeError("Invalid timeout");
    this.#send = (options.middleware ?? []).reduceRight<Transport>(
      (next, layer) => layer(next),
      options.transport ?? ((request) => fetch(request)),
    );
    this.#logger = options.logger;
    this.webhooks = new Webhooks(options.webhookSecret ?? "");
  }
  private async request<T>(
    method: string,
    path: string,
    options: {
      query?: Query;
      body?: unknown;
      headers?: Record<string, string | undefined>;
      media?: readonly string[];
    } = {},
  ): Promise<T> {
    const url = new URL(this.#origin + path);
    for (const [k, v] of Object.entries(options.query ?? {}))
      if (v != null) url.searchParams.set(k, String(v));
    const headers = new Headers({ "Content-Type": "application/json" });
    const probe = path === "/healthz" || path === "/readyz";
    if (
      !probe &&
      path !== "/mcp/demo" &&
      !path.startsWith("/v2/media/video/")
    ) {
      const key = path === "/mcp" ? this.#mcpKey : this.#key;
      if (!key.trim())
        throw new TypeError(
          path === "/mcp" ? "Missing MCP key" : "Missing API key",
        );
      headers.set("Authorization", "Bearer " + key);
    }
    const paid =
      path === superlikesPath || path === superlikesPath + "/resolve";
    if (paid) {
      const ref = options.headers?.["X-Action-Ref"];
      if (
        typeof ref !== "string" ||
        !ref ||
        ref.trim() !== ref ||
        Buffer.byteLength(ref) > 128
      )
        throw new TypeError("Invalid superlike action reference");
    }
    if (paid || path === "/v2/commerce/orders") {
      if (!this.#commerce.trim()) throw new Error("Missing commerce key");
      headers.set("X-Commerce-Key", this.#commerce);
    }
    for (const [k, v] of Object.entries(options.headers ?? {}))
      if (v !== undefined) headers.set(k, v);
    const req = new Request(url, {
      method,
      headers,
      body: JSON.stringify(options.body),
      redirect: "manual",
      signal: AbortSignal.timeout(this.#timeout),
    });
    const start = performance.now();
    let status: number | null = null;
    let failed = false;
    try {
      const res = await this.#send(req);
      status = res.status;
      const bytes = await read(res);
      if (!res.ok) {
        let value: unknown;
        try {
          value = JSON.parse(bytes.toString());
        } catch {}
        const error = object(value) ? value : {};
        throw new ApiError(
          status,
          typeof error.error === "string" ? error.error : "",
          typeof error.message === "string" ? error.message : "",
          typeof error.field === "string" ? error.field : undefined,
          typeof error.reason === "string" ? error.reason : undefined,
          typeof error.subject === "string" ? error.subject : undefined,
          typeof error.deletion_id === "string" ? error.deletion_id : undefined,
        );
      }
      if (paid && status !== 200)
        throw new Error("Invalid superlike receipt status");
      if (options.media) {
        const mime = res.headers.get("content-type")?.split(";", 1)[0].trim();
        if (
          !mime ||
          !options.media.includes(mime) ||
          (method !== "HEAD" && !bytes.length)
        )
          throw new Error("Invalid media response");
        return { bytes, headers: res.headers, status } as T;
      }
      if (probe) {
        if (bytes.toString() !== "ok")
          throw new Error("Unexpected health response");
        return {} as T;
      }
      if (
        path.startsWith("/v2/members/") &&
        path.split("/").length === 7 &&
        path.split("/")[4] === "photos"
      ) {
        const contentType = res.headers
          .get("content-type")
          ?.split(";")[0]
          .trim()
          .toLowerCase();
        if (
          status !== 200 ||
          !bytes.length ||
          !contentType ||
          !/^image\/(png|jpeg|gif|webp|svg\+xml)$/.test(contentType)
        )
          throw new Error("Invalid photo response");
        return { bytes, contentType } as T;
      }
      if (status === 204 && path !== "/mcp") {
        if (method === "DELETE" && /^\/v2\/members\/[^/]+$/.test(path)) {
          if (res.headers.get("X-Deletion-Ignored") === "true")
            return { ignored: true } as T;
          const deletion_id = res.headers.get("X-Deletion-ID");
          if (deletion_id) return { deletion_id } as T;
        }
        return {} as T;
      }
      const value: unknown = JSON.parse(
        new TextDecoder("utf-8", { fatal: true }).decode(bytes),
      );
      if (!object(value)) throw new Error("Expected JSON object");
      if (paid) validateSuperlikeReceipt(value, path !== superlikesPath);
      if (path === "/mcp" || path === "/mcp/demo") {
        if (object(value.error))
          throw new RpcError(
            Number(value.error.code),
            String(value.error.message),
          );
        if (value.jsonrpc !== "2.0" || value.id !== 1 || !("result" in value))
          throw new Error("Invalid RPC response");
        return value.result as T;
      }
      return value as T;
    } catch (error) {
      failed = true;
      throw error;
    } finally {
      try {
        void Promise.resolve(
          this.#logger?.({
            level:
              status !== null && status >= 400 && status < 500
                ? "warning"
                : failed
                  ? "error"
                  : "info",
            method,
            status,
            durationMs: performance.now() - start,
          }),
        ).catch(() => {});
      } catch {
        /* Logging must not affect delivery. */
      }
    }
  }
  readonly health = {
    live: async (): Promise<Payload> =>
      this.request<Payload>("GET", `/healthz`),
    ready: async (): Promise<Payload> =>
      this.request<Payload>("GET", `/readyz`),
  };
  readonly capabilities = {
    get: async (): Promise<Capabilities> =>
      this.request<Capabilities>("GET", `/v2/capabilities`),
  };
  readonly languages = {
    list: async (): Promise<LanguageList> =>
      this.request<LanguageList>("GET", `/v2/languages`),
  };
  readonly attributes = {
    /** List voluntary versioned definitions for manual bindings. */
    definitions: async (): Promise<AttributeDefinitions> =>
      this.request<AttributeDefinitions>(
        "GET",
        `/v2/integration/attribute-definitions`,
      ),
    /** List partners with published fields or fetch a selected catalog. */
    catalogs: async (partnerId?: string): Promise<MappingCatalogs> =>
      this.request<MappingCatalogs>(
        "GET",
        `/v2/integration/attribute-catalogs`,
        { query: { partner_id: partnerId } },
      ),
    /** Read the authenticated platform's profile fields. */
    getCatalog: async (): Promise<AttributeCatalog> =>
      this.request<AttributeCatalog>("GET", `/v2/integration/attributes`),
    /** Replace the authenticated platform's profile fields. */
    setCatalog: async (input: AttributeCatalog): Promise<AttributeCatalog> =>
      this.request<AttributeCatalog>("PUT", `/v2/integration/attributes`, {
        body: input,
      }),
    /** Read your mapping settings and warnings. */
    getMappings: async (): Promise<MappingSettings> =>
      this.request<MappingSettings>(
        "GET",
        `/v2/integration/attribute-mappings`,
      ),
    /** Replace published fields, common bindings and private rules. */
    setMappings: async (input: MappingConfig): Promise<MappingSettings> =>
      this.request<MappingSettings>(
        "PUT",
        `/v2/integration/attribute-mappings`,
        { body: input },
      ),
    /** Test one condition against an invented answer. */
    preview: async (input: MappingPreview): Promise<MappingResult> =>
      this.request<MappingResult>(
        "POST",
        `/v2/integration/attribute-mappings/preview`,
        { body: input },
      ),
    /** Read your own member's approved display answers and revision. */
    getAnswers: async (localId: string | number): Promise<AttributeAnswers> =>
      this.request<AttributeAnswers>(
        "GET",
        `/v2/members/${segment(String(localId))}/attributes`,
      ),
    /** Replace only your own member's optional answers. */
    setAnswers: async (
      localId: string | number,
      input: AttributeAnswers,
    ): Promise<AttributeAnswers> =>
      this.request<AttributeAnswers>(
        "PUT",
        `/v2/members/${segment(String(localId))}/attributes`,
        { body: input },
      ),
    /** Request a feed with localized profile fields and optional search conditions. */
    feed: async (
      localId: string | number,
      input: AttributeFeedRequest,
      requestRef?: string,
      profileVideoPlayback?: boolean,
    ): Promise<AttributeFeedPage> =>
      this.request<AttributeFeedPage>(
        "POST",
        `/v2/members/${segment(String(localId))}/attribute-feed`,
        {
          body: withoutIntent(input),
          headers: {
            "X-Feed-Request-Ref": requestRef,
            ...playbackHeaders(profileVideoPlayback),
          },
        },
      ),
  };
  readonly actions = {
    getMember: async (localId: string | number): Promise<MemberActions> =>
      this.request<MemberActions>(
        "GET",
        `/v2/members/${segment(String(localId))}/actions`,
      ),
    /** Replace the member's settings. Preserve network_id and revision from getMember. */
    setMember: async (
      localId: string | number,
      input: MemberActions,
    ): Promise<MemberActions> =>
      this.request<MemberActions>(
        "PUT",
        `/v2/members/${segment(String(localId))}/actions`,
        { body: input },
      ),
  };
  readonly audience = {
    /** Read your platform's mandatory audience rules. */
    getPartner: async (): Promise<Audience> =>
      this.request<Audience>("GET", `/v2/integration/audience`),
    /** Replace your platform's mandatory audience rules. */
    setPartner: async (input: AudienceWrite): Promise<Audience> =>
      this.request<Audience>("PUT", `/v2/integration/audience`, {
        body: input,
      }),
    /** Read one of your members' additional audience rules. */
    getMember: async (localId: string | number): Promise<Audience> =>
      this.request<Audience>(
        "GET",
        `/v2/members/${segment(String(localId))}/audience`,
      ),
    /** Replace one member's additional audience rules. */
    setMember: async (
      localId: string | number,
      input: AudienceWrite,
    ): Promise<Audience> =>
      this.request<Audience>(
        "PUT",
        `/v2/members/${segment(String(localId))}/audience`,
        { body: input },
      ),
  };
  readonly exchange = {
    /** Read your platform's exchange settings. */
    get: async (): Promise<ExchangeSettings> =>
      this.request<ExchangeSettings>("GET", `/v2/integration/exchange`),
    /** Replace the list of platforms allowed to exchange profiles with yours. */
    set: async (input: ExchangeWrite): Promise<ExchangeSettings> =>
      this.request<ExchangeSettings>("PUT", `/v2/integration/exchange`, {
        body: input,
      }),
  };
  readonly reactions = {
    /** Record a single like or pass with a durable receipt. */
    submit: async (input: ReactionOperation): Promise<ReactionReceipt> =>
      this.request<ReactionReceipt>("POST", `/v2/reaction-operations`, {
        body: input,
      }),
    /** Look up a committed reaction without submitting it again. */
    receipt: async (id: string): Promise<ReactionReceipt> =>
      this.request<ReactionReceipt>(
        "GET",
        `/v2/reaction-operations/${segment(String(id))}`,
      ),
  };
  readonly members = {
    /** Supports network_id, requested_at and reason. */
    removeWithOptions: async (
      localId: string,
      filters: Query,
    ): Promise<DeletionResult> =>
      this.request<DeletionResult>(
        "DELETE",
        `/v2/members/${segment(localId)}`,
        {
          query: filters,
        },
      ),

    /** Reconcile your own profiles in this environment. */
    summaries: async (filters?: MemberFilters): Promise<MemberSummaries> =>
      this.request<MemberSummaries>("GET", `/v2/members`, { query: filters }),
    /** Check the current moderation decision for your own member. */
    status: async (localId: string | number): Promise<MemberStatus> => {
      const status = await this.request<MemberStatus>(
        "GET",
        `/v2/members/${segment(String(localId))}/status`,
      );
      // A malformed optional suggestion cannot invalidate a moderation decision.
      if (!validAdvice(status.cover_advice)) delete status.cover_advice;
      return status;
    },
    /** Counts for the home screen without downloading profiles or conversations. */
    counters: async (localId: string | number): Promise<MemberCounters> =>
      this.request<MemberCounters>(
        "GET",
        `/v2/members/${segment(String(localId))}/counters`,
      ),

    patch: async (localId: string | number, changes: MemberPatch) =>
      this.request<MemberResult>(
        "PATCH",
        `/v2/members/${segment(String(localId))}`,
        { body: changes },
      ),

    upsert: async (
      id: string | number,
      profile: MemberInput,
    ): Promise<MemberResult> =>
      this.request<MemberResult>("PUT", `/v2/members/${segment(String(id))}`, {
        body: profile,
      }),
    upsertBatch: async (
      items: (MemberInput &
        ({ local_id: string | number } | { external_id: string }))[],
    ): Promise<BatchResult> =>
      this.request<BatchResult>("PUT", `/v2/members`, {
        body: { items: items },
      }),
    touchBatch: async (
      localIds: (string | number)[],
    ): Promise<ActivityResult> =>
      this.request<ActivityResult>("POST", `/v2/activity`, {
        body: { local_ids: localIds },
      }),
    touch: async (id: string): Promise<Payload> =>
      this.request<Payload>("POST", `/v2/members/${segment(id)}/active`),
    deactivate: async (id: string): Promise<Payload> =>
      this.request<Payload>("POST", `/v2/members/${segment(id)}/deactivate`),
    restore: async (id: string): Promise<Payload> =>
      this.request<Payload>("POST", `/v2/members/${segment(id)}/restore`),
    reinstate: async (id: string): Promise<Payload> =>
      this.request<Payload>("POST", `/v2/members/${segment(id)}/reinstate`),
    remove: async (id: string, reason: string): Promise<DeletionResult> =>
      this.request<DeletionResult>("DELETE", `/v2/members/${segment(id)}`, {
        query: { reason: reason },
      }),
  };
  readonly feed = {
    list: async (
      id: string,
      filters?: FeedFilters,
      requestRef?: string,
      profileVideoPlayback?: boolean,
    ): Promise<FeedPage> =>
      this.request<FeedPage>("GET", `/v2/members/${segment(id)}/feed`, {
        query: feedQuery(filters),
        headers: {
          "X-Feed-Request-Ref": requestRef,
          ...playbackHeaders(profileVideoPlayback),
        },
      }),
  };
  readonly likes = {
    /** Request per-item results for a batch of passes. */
    dislikePartial: async (items: Payload[]): Promise<Payload> =>
      this.request<Payload>("POST", `/v2/dislikes`, {
        query: { partial: true },
        body: { items },
      }),

    /** Supports local_id and include=profile. */
    undoDislikeWithOptions: async (
      networkId: string,
      filters: Query,
      actionRef?: string,
    ): Promise<Payload> =>
      this.request<Payload>("DELETE", `/v2/dislikes/${segment(networkId)}`, {
        query: filters,
        headers: { "X-Action-Ref": actionRef },
      }),

    /** Supports local_id and include=profile. */
    withdrawWithOptions: async (
      networkId: string,
      filters: Query,
      actionRef?: string,
    ): Promise<Payload> =>
      this.request<Payload>("DELETE", `/v2/likes/${segment(networkId)}`, {
        query: filters,
        headers: { "X-Action-Ref": actionRef },
      }),

    /** Supports direction, count_only, limit and cursor. */
    page: async (
      localId: string,
      filters: Query,
      profileVideoPlayback?: boolean,
    ): Promise<Payload> =>
      this.request<Payload>("GET", `/v2/members/${segment(localId)}/likes`, {
        query: filters,
        headers: playbackHeaders(profileVideoPlayback),
      }),

    /** Open a like notification or find the resulting match. */
    incoming: async (
      localId: string | number,
      networkId: string,
      profileVideoPlayback?: boolean,
    ): Promise<IncomingLikeResult> =>
      this.request<IncomingLikeResult>(
        "GET",
        `/v2/members/${segment(String(localId))}/likes/${segment(String(networkId))}`,
        { headers: playbackHeaders(profileVideoPlayback) },
      ),

    create: async (like: LikeInput, actionRef?: string): Promise<LikeResult> =>
      this.request<LikeResult>("POST", `/v2/likes`, {
        body: like,
        headers: { "X-Action-Ref": actionRef },
      }),
    withdraw: async (
      sender: string,
      to: string,
      actionRef?: string,
    ): Promise<Payload> =>
      this.request<Payload>("DELETE", `/v2/likes/${segment(to)}`, {
        query: { from: sender },
        headers: { "X-Action-Ref": actionRef },
      }),
    undoDislike: async (
      sender: string,
      to: string,
      actionRef?: string,
    ): Promise<Payload> =>
      this.request<Payload>("DELETE", `/v2/dislikes/${segment(to)}`, {
        query: { from: sender },
        headers: { "X-Action-Ref": actionRef },
      }),
    dislike: async (sender: string, to: string): Promise<Payload> =>
      this.request<Payload>("POST", `/v2/dislikes`, {
        body: { from: sender, to: to },
      }),
    dislikeBatch: async (items: Payload[]): Promise<Payload> =>
      this.request<Payload>("POST", `/v2/dislikes`, { body: { items: items } }),
    list: async (
      id: string,
      limit?: number,
      profileVideoPlayback?: boolean,
    ): Promise<LikePage> =>
      this.request<LikePage>("GET", `/v2/members/${segment(id)}/likes`, {
        query: { limit: limit },
        headers: playbackHeaders(profileVideoPlayback),
      }),
  };
  readonly integration = {
    get: () => this.request<Integration>("GET", "/v2/integration"),
    update: (input: IntegrationUpdate) =>
      this.request<Integration>("PATCH", "/v2/integration", { body: input }),
  };
  readonly media = {
    getVideo: (asset: string, range?: string) =>
      this.request<MediaResponse>("GET", `/v2/media/video/${segment(asset)}`, {
        headers: { Range: range },
        media: ["video/mp4", "image/jpeg", "image/png", "image/webp"],
      }),
    headVideo: (asset: string, range?: string) =>
      this.request<MediaResponse>("HEAD", `/v2/media/video/${segment(asset)}`, {
        headers: { Range: range },
        media: ["video/mp4", "image/jpeg", "image/png", "image/webp"],
      }),
  };
  readonly matches = {
    /** Supports include=last_message, limit and cursor. */
    page: async (localId: string, filters: Query): Promise<Payload> =>
      this.request<Payload>("GET", `/v2/members/${segment(localId)}/matches`, {
        query: filters,
      }),

    /** Get one open match for a participant. */
    get: async (
      matchId: string,
      localId: string | number,
    ): Promise<MatchDetails> =>
      this.request<MatchDetails>(
        "GET",
        `/v2/matches/${segment(String(matchId))}`,
        { query: { local_id: localId } },
      ),

    capabilities: (match: string, viewer: string) =>
      this.request<MatchCapabilities>(
        "GET",
        `/v2/matches/${segment(match)}/capabilities`,
        { query: { as: viewer } },
      ),

    list: async (id: string): Promise<MatchPage> =>
      this.request<MatchPage>("GET", `/v2/members/${segment(id)}/matches`),
    end: async (
      matchId: string,
      by: string,
      erase: boolean = false,
      cooldownDays: number = 30,
    ): Promise<Payload> =>
      this.request<Payload>("DELETE", `/v2/matches/${segment(matchId)}`, {
        query: { by: by, erase: erase, cooldown_days: cooldownDays },
      }),
    clearHistory: async (matchId: string, actor: string): Promise<Payload> =>
      this.request<Payload>("POST", `/v2/matches/${segment(matchId)}/clear`, {
        body: { as: actor },
      }),
  };
  readonly messages = {
    /** Supports local_id, include, before, after and limit. */
    page: async (matchId: string, filters: Query): Promise<Payload> =>
      this.request<Payload>("GET", `/v2/matches/${segment(matchId)}/messages`, {
        query: filters,
      }),

    remove: async (
      matchId: string,
      messageId: string,
      localId: string | number,
    ) =>
      this.request<Payload>(
        "DELETE",
        `/v2/matches/${segment(String(matchId))}/messages/${segment(String(messageId))}`,
        { query: { local_id: localId } },
      ),
    markReadWithSharing: async (
      matchId: string,
      localId: string | number,
      upTo: string,
      share: boolean,
    ) =>
      this.request<Payload>(
        "POST",
        `/v2/matches/${segment(String(matchId))}/read`,
        { body: { local_id: localId, up_to: upTo, share: share } },
      ),

    sendPhoto: (
      match: string,
      input: AttachmentInput & { photo_jpeg: string; text?: string },
    ) =>
      this.request<Message>("POST", `/v2/matches/${segment(match)}/photos`, {
        body: input,
      }),
    sendVoice: (match: string, input: AttachmentInput & { audio: string }) =>
      this.request<Message>("POST", `/v2/matches/${segment(match)}/voice`, {
        body: input,
      }),
    sendVideoNote: (
      match: string,
      input: AttachmentInput & { video: string },
    ) =>
      this.request<Message>(
        "POST",
        `/v2/matches/${segment(match)}/video-note`,
        { body: input },
      ),
    getPhoto: (match: string, message: string, viewer: string) =>
      this.request<MediaResponse>(
        "GET",
        `/v2/matches/${segment(match)}/messages/${segment(message)}/photo`,
        {
          query: { as: viewer },
          media: ["image/jpeg"],
        },
      ),
    getVoice: (
      match: string,
      message: string,
      viewer: string,
      range?: string,
    ) =>
      this.request<MediaResponse>(
        "GET",
        `/v2/matches/${segment(match)}/messages/${segment(message)}/voice`,
        {
          query: { as: viewer },
          headers: { Range: range },
          media: ["audio/mp4"],
        },
      ),
    getVideoNote: (
      match: string,
      message: string,
      viewer: string,
      range?: string,
    ) =>
      this.request<MediaResponse>(
        "GET",
        `/v2/matches/${segment(match)}/messages/${segment(message)}/video-note`,
        {
          query: { as: viewer },
          headers: { Range: range },
          media: ["video/mp4"],
        },
      ),
    setLike: (match: string, message: string, viewer: string, liked: boolean) =>
      this.request<Payload>(
        "PUT",
        `/v2/matches/${segment(match)}/messages/${segment(message)}/like`,
        {
          body: { as: viewer, liked },
        },
      ),

    send: async (matchId: string, message: MessageInput): Promise<Message> =>
      this.request<Message>(
        "POST",
        `/v2/matches/${segment(matchId)}/messages`,
        { body: message },
      ),
    list: async (
      matchId: string,
      actor: string,
      before?: string,
      limit?: number,
    ): Promise<MessagePage> =>
      this.request<MessagePage>(
        "GET",
        `/v2/matches/${segment(matchId)}/messages`,
        { query: { as: actor, before: before, limit: limit } },
      ),
    markRead: async (
      matchId: string,
      actor: string,
      upTo: string,
    ): Promise<Payload> =>
      this.request<Payload>("POST", `/v2/matches/${segment(matchId)}/read`, {
        body: { as: actor, up_to: upTo },
      }),
  };
  readonly events = {
    list: async (after: number = 0, limit: number = 100): Promise<EventPage> =>
      this.request<EventPage>("GET", `/v2/events`, {
        query: { after: after, limit: limit },
      }),
  };
  readonly moderation = {
    blocks: async (localId: string | number, after?: string) =>
      this.request<Payload>(
        "GET",
        `/v2/members/${segment(String(localId))}/blocks`,
        { query: { after: after } },
      ),
    unblock: async (localId: string | number, blockId: string) =>
      this.request<Payload>(
        "DELETE",
        `/v2/members/${segment(String(localId))}/blocks/${segment(String(blockId))}`,
      ),
    member: async (localId: string | number) =>
      this.request<Payload>("GET", `/v2/moderation/member`, {
        query: { local_id: localId },
      }),
    memberAction: async (input: Payload) =>
      this.request<Payload>("POST", `/v2/moderation/member`, { body: input }),
    cases: async (state?: string, offset?: number) =>
      this.request<Payload>("GET", `/v2/moderation/cases`, {
        query: { state: state, offset: offset },
      }),
    evidence: async (caseId: string) =>
      this.request<Payload>(
        "POST",
        `/v2/moderation/cases/${segment(String(caseId))}/evidence`,
      ),
    material: async (caseId: string, itemId: string) =>
      this.request<Payload>(
        "POST",
        `/v2/moderation/cases/${segment(String(caseId))}/materials/${segment(String(itemId))}`,
      ),
    context: async (caseId: string, itemId: string, reason: string) =>
      this.request<Payload>(
        "POST",
        `/v2/moderation/cases/${segment(String(caseId))}/materials/${segment(String(itemId))}/context`,
        { body: { reason: reason } },
      ),
    act: async (input: Payload) =>
      this.request<Payload>("POST", `/v2/moderation/actions`, { body: input }),
    reportItem: async (input: Payload) =>
      this.request<Payload>("POST", `/v2/reports`, { body: input }),

    block: async (
      sender: string,
      to: string,
      erase: boolean = false,
    ): Promise<Payload> =>
      this.request<Payload>("POST", `/v2/blocks`, {
        body: { from: sender, to: to, erase: erase },
      }),
    report: async (
      sender: string,
      to: string,
      reason: string,
      comment: string = "",
    ): Promise<Payload> =>
      this.request<Payload>("POST", `/v2/reports`, {
        body: { from: sender, to: to, reason: reason, comment: comment },
      }),
  };
  readonly photos = {
    /** Request manual review at the user’s request. */
    dispute: async (id: string): Promise<PhotoCheck> =>
      this.request<PhotoCheck>(
        "POST",
        `/v2/photo-checks/${segment(String(id))}/dispute`,
      ),

    createCheck: async (
      ref: string,
      lang: string,
      returnUrl: string,
      photos: PhotoCheckInput["photos"],
    ): Promise<PhotoCheck> =>
      this.request<PhotoCheck>("POST", `/v2/photo-checks`, {
        body: { ref: ref, lang: lang, return_url: returnUrl, photos: photos },
      }),
    getCheck: async (id: string): Promise<PhotoCheck> =>
      this.request<PhotoCheck>("GET", `/v2/photo-checks/${segment(id)}`),
    browse: async (
      viewer: string,
      peer: string,
      key: string,
      size?: "small" | "medium" | "large",
    ): Promise<Photo> =>
      this.request<Photo>(
        "GET",
        `/v2/members/${segment(viewer)}/photos/${segment(peer)}/${segment(key)}`,
        { query: { size } },
      ),
  };
  readonly commerce = {
    /** Server only. Reuse an actionRef only for the identical decision. */
    sendSuperlike: async (
      like: LikeInput & { super: true },
      actionRef: string,
    ): Promise<LikeResult> => {
      if (like.super !== true) throw new TypeError("Expected super: true");
      return this.request<LikeResult>("POST", superlikesPath, {
        body: like,
        headers: { "X-Action-Ref": actionRef },
      });
    },
    /** Final. A missing receipt is permanently cancelled. Only cancelled permits a refund. */
    resolveSuperlike: async (actionRef: string): Promise<SuperlikeResolution> =>
      this.request<SuperlikeResolution>("POST", superlikesPath + "/resolve", {
        body: {},
        headers: { "X-Action-Ref": actionRef },
      }),
    catalog: async (): Promise<Payload> =>
      this.request<Payload>("GET", `/v2/commerce/catalog`),
    balance: async (): Promise<Payload> =>
      this.request<Payload>("GET", `/v2/commerce/balance`),
    quote: async (
      member: string,
      sku: string,
      quantity: number,
    ): Promise<Payload> =>
      this.request<Payload>("POST", `/v2/commerce/quotes`, {
        body: { member: member, sku: sku, quantity: quantity },
      }),
    order: async (
      quoteId: string,
      externalOrderRef: string,
    ): Promise<Payload> =>
      this.request<Payload>("POST", `/v2/commerce/orders`, {
        body: { quote_id: quoteId, external_order_ref: externalOrderRef },
      }),
    grants: async (id: string): Promise<Payload> =>
      this.request<Payload>("GET", `/v2/members/${segment(id)}/entitlements`),
    incognito: async (id: string): Promise<Payload> =>
      this.request<Payload>("GET", `/v2/members/${segment(id)}/incognito`),
    setIncognito: async (id: string, enabled: boolean): Promise<Payload> =>
      this.request<Payload>("PUT", `/v2/members/${segment(id)}/incognito`, {
        body: { enabled: enabled },
      }),
    boost: async (id: string): Promise<Payload> =>
      this.request<Payload>("GET", `/v2/members/${segment(id)}/boost`),
    setDelivery: async (format: string, enabled: boolean): Promise<Payload> =>
      this.request<Payload>("PUT", `/v2/commerce/delivery`, {
        body: { format: format, enabled: enabled },
      }),
  };
  readonly mcp = {
    demo: (method: string, params?: Payload) =>
      this.request<unknown>("POST", "/mcp/demo", {
        headers: { Accept: "application/json, text/event-stream" },
        body: { jsonrpc: "2.0", id: 1, method, params },
      }),

    call: async (method: string, params?: Payload): Promise<unknown> =>
      this.request<unknown>("POST", `/mcp`, {
        headers: { Accept: "application/json, text/event-stream" },
        body: { jsonrpc: "2.0", id: 1, method: method, params },
      }),
  };
}
