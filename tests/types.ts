import axios from "axios";
import { Agent } from "undici";
import pino from "pino";
import winston from "winston";
import {
  Client,
  axiosTransport,
  undiciTransport,
  pinoLogger,
  winstonLogger,
  type Middleware,
  type Logger,
} from "pereval-dating";
const middleware: Middleware = (next) => (req) => next(req);
const logger: Logger = pinoLogger(pino());
new Client("test", {
  transport: axiosTransport(axios.create()),
  logger,
  middleware: [middleware],
});
new Client("test", {
  transport: undiciTransport(new Agent()),
  logger: winstonLogger(winston.createLogger()),
});

const membershipPatch: import("pereval-dating").MemberPatch = {
  consent: { network: false },
  height_cm: null,
  share_read_receipts: false,
};

import type { AttributeCondition, AudienceRule } from "pereval-dating";
const memberCondition = {
  field: "age",
  version: 1,
  unknown: "exclude",
  range: { min: 0 },
} satisfies AttributeCondition;
const rule: AudienceRule = {
  mode: "strict",
  until: "match",
  condition: memberCondition,
};
// @ts-expect-error exactly one test per rule
const invalidRule: AudienceRule = {
  mode: "strict",
  until: "match",
  countries: ["IT"],
  verified_photo: true,
};
const unknownRule: AudienceRule = {
  mode: "strict",
  until: "match",
  condition: {
    field: "is_pet_owner",
    version: 1,
    // @ts-expect-error search may admit unknown values, audience restrictions cannot
    unknown: "include",
    equals: false,
  },
};

import type {
  LikeInput,
  MessageInput,
  MemberResult,
  MessagePage,
  EventEnvelope,
} from "pereval-dating";
const localLike: LikeInput = { local_id: 0, network_id: "peer" };
const localMessage: MessageInput = { local_id: "001", text: "hi" };
const hidden: MemberResult = { network_id: "new", resume_required: true };
const paths = (page: MessagePage) => page.match?.with.photo_paths;
const eventOwner = (event: EventEnvelope) => event.local_id;

const memberRule: AudienceRule = {
  mode: "strict",
  until: "continuous",
  member_countries: ["DE"],
};
const abroad: AudienceRule = {
  mode: "strict",
  until: "match",
  same_country: false,
};
// @ts-expect-error Each rule evaluates exactly one criterion.
const conflicting: AudienceRule = {
  mode: "strict",
  until: "match",
  countries: ["DE"],
  same_country: true,
};
const paid = (client: Client) =>
  client.commerce.sendSuperlike(
    {
      ...localLike,
      super: true,
      message: "hello",
      require_message_visibility: "after_match",
    },
    "sl-1",
  );

import type {
  AudienceWrite,
  MemberRejectedEvent,
  CoverAdvice,
  Profile,
} from "pereval-dating";

const proofRule: AudienceRule = {
  mode: "strict",
  until: "match",
  photo_proof: "pereval_cover",
};
const confirmedRules: AudienceWrite = {
  revision: 0,
  confirm: true,
  confirm_photo_proof: true,
  rules: [
    proofRule,
    { mode: "strict", until: "match", photo_proof: "pereval" },
  ],
};
// @ts-expect-error a photo proof and another condition require two distinct rules
const invalidProof: AudienceRule = { ...proofRule, verified_photo: true };
// @ts-expect-error a platform mark alone is not a Pereval proof
const invalidSource: AudienceRule = { ...proofRule, photo_proof: "partner" };
const rejectedReason: MemberRejectedEvent["data"]["reason"] = "cover_no_face";
const advice: CoverAdvice = {
  reason: rejectedReason,
  position: 1,
  url: "https://example.org/me.jpg",
};
const source = (p: Profile) => [
  p.verification_source,
  p.verified_photo_indexes,
];

function profileCards(c: Client) {
  c.feed.list("me", {}, "ref", true);
  c.attributes.feed("me", {}, undefined, false);
  c.likes.list("me", 20, false);
  c.likes.page("me", {}, true);
  c.likes.incoming("me", "peer", false);
  // @ts-expect-error a truthy string is not a playback declaration
  c.feed.list("me", {}, undefined, "false");
}
