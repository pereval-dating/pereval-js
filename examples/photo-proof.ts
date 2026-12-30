import type { AudienceWrite, Client, Profile } from "pereval-dating";

// The submitted list is in the owner's original order and excludes videos.
export async function ownerAdvice(
  client: Client,
  id: string,
  submitted: readonly string[],
) {
  const status = await client.members.status(id);
  if (!status.visible || status.moderation !== "ok" || status.rechecking)
    return;
  const hint = status.cover_advice;
  if (hint && submitted[hint.position - 1] === hint.url) return hint.reason;
}

export function evidence(card: Profile) {
  return {
    marked: card.photo_verified,
    source: card.verification_source,
    coverMatched:
      card.photos.length > 0 &&
      card.verified_photo_indexes?.includes(0) === true,
  };
}

// Read only. Show this draft to the operator before confirming any change.
export async function firstCoverRule(
  client: Client,
): Promise<Omit<AudienceWrite, "confirm" | "confirm_photo_proof">> {
  const caps = await client.capabilities.get();
  if (!caps.attribute_audience || !caps.photo_proof)
    throw new Error("Photo proof is unavailable");
  const current = await client.audience.getPartner();
  if (current.revision !== 0 || current.needs_review || current.rules.length)
    throw new Error("Review existing rules before replacing them");
  return {
    revision: current.revision,
    rules: [{ mode: "strict", until: "match", photo_proof: "pereval_cover" }],
  };
}
