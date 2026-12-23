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
  Omit<MemberInput, "consent" | "verification" | "height_cm">
> & {
  consent?: Partial<MemberInput["consent"]>;
  height_cm?: number | null;
  verification?: MemberInput["verification"] | null;
};
export type Profile = {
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
  verified_by?: "partner";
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
export type IntegrationUpdate = {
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
export type Integration = {
  integration_protocol_version: string | null;
  capabilities: Record<string, boolean>;
};
export type AttachmentInput = {
  from: string;
  client_message_id: string;
  reply_to?: string;
};

export type Message = {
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
    verdict?: "match" | "no_match" | "unsure" | "no_face";
  }>;
  created_at: string;
};
export type EventEnvelope = {
  id: string;
  type: string;
  created_at: string;
  data: Payload;
};
export type LikeInput = {
  from: string;
  to: string;
  super?: boolean;
  message?: string;
};
export type MessageInput = {
  reply_to?: string;
  from: string;
  text: string;
  client_message_id?: string;
};
export type LanguageList = { translated: Array<string> };
export type MemberResult = {
  network_id: string;
  photo_verified?: boolean;
  verification?: VerificationStatus;
};
export type BatchResult = {
  items: Array<{
    local_id?: string;
    external_id: string;
    network_id?: string;
    photo_verified?: boolean;
    verification?: VerificationStatus;
    error?: { code?: "invalid" | "location_change_limited"; message?: string };
  }>;
};
export type ActivityResult = { updated?: number };
export type LikeResult = { matched: boolean; match_id?: string };
export type LikePage = { items: Array<{ from: Profile; liked_at: string }> };
export type MatchPage = {
  items: Array<{
    match_id: string;
    created_at: string;
    with: Profile;
    frozen?: boolean;
    freeze_reason?: "account_deleting" | "suspended" | "partner_suspended";
  }>;
};
export type Capabilities = {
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
  items: Array<Profile>;
  remaining_today: number;
  next_cursor?: string;
};
export type EventPage = {
  items: Array<{
    seq: number;
    id: string;
    type: string;
    created_at: string;
    data: Payload;
  }>;
  next_after: number;
};
export type MessagePage = { items: Array<Message> };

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
export class Client {
  #key: string;
  #origin: string;
  #commerce: string;
  #timeout: number;
  #send: Transport;
  #logger?: Options["logger"];
  readonly webhooks: Webhooks;
  constructor(apiKey: string, options: Options = {}) {
    const origin = new URL(options.origin ?? "https://api.pereval.dating");
    if (
      !apiKey.trim() ||
      /[\r\n]/.test(apiKey) ||
      origin.protocol !== "https:" ||
      origin.username ||
      origin.password ||
      origin.pathname !== "/" ||
      origin.search ||
      origin.hash
    )
      throw new TypeError("Expected an API key and HTTPS origin");
    this.#key = apiKey;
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
    if (!probe && path !== "/mcp/demo" && !path.startsWith("/v2/media/video/"))
      headers.set("Authorization", "Bearer " + this.#key);
    if (path === "/v2/commerce/orders") {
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
        );
      }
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
      if (status === 204 && path !== "/mcp") return {} as T;
      const value: unknown = JSON.parse(
        new TextDecoder("utf-8", { fatal: true }).decode(bytes),
      );
      if (!object(value)) throw new Error("Expected JSON object");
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
  readonly members = {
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
    remove: async (id: string, reason: string): Promise<Payload> =>
      this.request<Payload>("DELETE", `/v2/members/${segment(id)}`, {
        query: { reason: reason },
      }),
  };
  readonly feed = {
    list: async (
      id: string,
      filters?: Query,
      requestRef?: string,
    ): Promise<FeedPage> =>
      this.request<FeedPage>("GET", `/v2/members/${segment(id)}/feed`, {
        query: filters,
        headers: { "X-Feed-Request-Ref": requestRef },
      }),
  };
  readonly likes = {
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
    list: async (id: string, limit?: number): Promise<LikePage> =>
      this.request<LikePage>("GET", `/v2/members/${segment(id)}/likes`, {
        query: { limit: limit },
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
    browse: async (viewer: string, peer: string, key: string): Promise<Photo> =>
      this.request<Photo>(
        "GET",
        `/v2/members/${segment(viewer)}/photos/${segment(peer)}/${segment(key)}`,
      ),
  };
  readonly commerce = {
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
