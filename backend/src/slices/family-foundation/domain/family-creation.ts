import { distanceMeters, type LocationPoint } from "../../map-presence/domain/location-decision.js";

export const familyFounderCount = 5;
export const familyFounderMaxDistanceMeters = 25;
export const familyFounderLocationFreshnessMs = 10_000;
export const familyFounderMaxAccuracyMeters = 25;
export const familyFounderSyncWindowMs = 30_000;

export type FamilyType = "white" | "state";
export type FamilyCreationLocationState = "clean" | "suspicious" | "stale" | "denied";

export interface FamilyFounderLocationEvidence {
  readonly evidenceKind: "verified_location";
  readonly locationState: FamilyCreationLocationState;
  readonly canAuthorizeExactActions: boolean;
  readonly point: LocationPoint;
  readonly capturedAt: Date;
  readonly accuracyMeters: number;
}

export interface FamilyFounderInput {
  readonly characterId: string;
  readonly confirmedAt: Date;
  readonly evidence: FamilyFounderLocationEvidence;
}

export interface EstablishedFriendshipEdge {
  readonly firstCharacterId: string;
  readonly secondCharacterId: string;
}

export interface FamilyCreationDecision {
  readonly familyId: string;
  readonly name: string;
  readonly tag: string;
  readonly type: FamilyType;
  readonly color: "white" | "state";
  readonly founderCharacterIds: readonly string[];
  readonly memberCharacterIds: readonly string[];
  readonly elderCharacterIds: readonly string[];
  readonly createdAt: Date;
}

export class FamilyCreationDomainError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = "FamilyCreationDomainError";
  }
}

export function createFamilyFoundation(input: {
  readonly familyId: string;
  readonly name: string;
  readonly tag: string;
  readonly type?: FamilyType | "gray";
  readonly founders: readonly FamilyFounderInput[];
  readonly establishedFriendships: readonly EstablishedFriendshipEdge[];
  readonly existingFamilyTags?: readonly string[];
  readonly now: Date;
}): FamilyCreationDecision {
  assertOpaqueId(input.familyId, "FAMILY_ID_REQUIRED", "Family id is required.");
  assertValidDate(input.now, "FAMILY_CREATION_TIME_INVALID", "Family creation time must be valid.");

  const name = normalizeFamilyName(input.name);
  const tag = normalizeFamilyTag(input.tag);
  const type = input.type ?? "white";
  if (type === "gray") {
    throw new FamilyCreationDomainError("FAMILY_TYPE_RESERVED", "Gray families are reserved for a later product path.");
  }
  if (tag === "STATE" || tag === "GRAY") {
    throw new FamilyCreationDomainError("FAMILY_TAG_RESERVED", "Family tag is reserved.");
  }
  if ((input.existingFamilyTags ?? []).map((value) => value.toUpperCase()).includes(tag)) {
    throw new FamilyCreationDomainError("FAMILY_TAG_TAKEN", "Family tag is already taken.");
  }

  const founders = [...input.founders];
  assertFounderSet(founders);
  assertFullMeshFriendships(founders.map((founder) => founder.characterId), input.establishedFriendships);
  assertFounderMeetInOnePlace(founders, input.now);

  const founderCharacterIds = founders.map((founder) => founder.characterId).sort();
  return {
    familyId: input.familyId,
    name,
    tag,
    type,
    color: type === "state" ? "state" : "white",
    founderCharacterIds,
    memberCharacterIds: founderCharacterIds,
    elderCharacterIds: founderCharacterIds,
    createdAt: new Date(input.now.getTime())
  };
}

function normalizeFamilyName(value: string): string {
  const name = value.trim().replaceAll(/\s+/g, " ");
  if (name.length < 2 || name.length > 80) {
    throw new FamilyCreationDomainError("FAMILY_NAME_INVALID", "Family name must be between 2 and 80 characters.");
  }
  if (/state|gray|государство/i.test(name)) {
    throw new FamilyCreationDomainError("FAMILY_NAME_RESERVED", "Family name is reserved.");
  }
  return name;
}

function normalizeFamilyTag(value: string): string {
  const tag = value.trim().toUpperCase();
  if (!/^[A-Z0-9]{3,8}$/.test(tag)) {
    throw new FamilyCreationDomainError("FAMILY_TAG_INVALID", "Family tag must be 3-8 uppercase letters or digits.");
  }
  return tag;
}

function assertFounderSet(founders: readonly FamilyFounderInput[]): void {
  if (founders.length !== familyFounderCount) {
    throw new FamilyCreationDomainError("FAMILY_FOUNDERS_COUNT_INVALID", "Family creation requires exactly five founders.");
  }
  const ids = new Set<string>();
  for (const founder of founders) {
    assertOpaqueId(founder.characterId, "FAMILY_FOUNDER_REQUIRED", "Founder character id is required.");
    if (ids.has(founder.characterId)) {
      throw new FamilyCreationDomainError("FAMILY_FOUNDERS_DUPLICATE", "Founders must be unique characters.");
    }
    ids.add(founder.characterId);
    assertValidDate(founder.confirmedAt, "FAMILY_FOUNDER_CONFIRMATION_TIME_INVALID", "Founder confirmation time must be valid.");
  }
}

function assertFullMeshFriendships(founderCharacterIds: readonly string[], friendships: readonly EstablishedFriendshipEdge[]): void {
  const edgeKeys = new Set(friendships.map((edge) => pairKey(edge.firstCharacterId, edge.secondCharacterId)));
  for (let left = 0; left < founderCharacterIds.length; left += 1) {
    for (let right = left + 1; right < founderCharacterIds.length; right += 1) {
      if (!edgeKeys.has(pairKey(founderCharacterIds[left], founderCharacterIds[right]))) {
        throw new FamilyCreationDomainError("FAMILY_FOUNDERS_NOT_FULL_MESH", "All founder pairs must have established friendship.");
      }
    }
  }
}

function assertFounderMeetInOnePlace(founders: readonly FamilyFounderInput[], now: Date): void {
  const nowMs = now.getTime();
  const firstConfirmedAt = Math.min(...founders.map((founder) => founder.confirmedAt.getTime()));
  const lastConfirmedAt = Math.max(...founders.map((founder) => founder.confirmedAt.getTime()));
  if (lastConfirmedAt - firstConfirmedAt > familyFounderSyncWindowMs) {
    throw new FamilyCreationDomainError("FAMILY_FOUNDERS_SYNC_WINDOW_EXPIRED", "Founder confirmations must fit one creation attempt window.");
  }
  for (const founder of founders) {
    const confirmationAgeMs = nowMs - founder.confirmedAt.getTime();
    if (confirmationAgeMs < 0 || confirmationAgeMs > familyFounderSyncWindowMs) {
      throw new FamilyCreationDomainError("FAMILY_FOUNDERS_SYNC_WINDOW_EXPIRED", "Founder confirmations must be tied to the current creation attempt.");
    }
  }

  for (const founder of founders) {
    assertFreshVerifiedFounderEvidence(founder.evidence, now);
  }
  for (let left = 0; left < founders.length; left += 1) {
    for (let right = left + 1; right < founders.length; right += 1) {
      if (distanceMeters(founders[left].evidence.point, founders[right].evidence.point) > familyFounderMaxDistanceMeters) {
        throw new FamilyCreationDomainError("FAMILY_FOUNDERS_NOT_IN_ONE_PLACE", "Founders must be in one place for family creation.");
      }
    }
  }
}

function assertFreshVerifiedFounderEvidence(evidence: FamilyFounderLocationEvidence, now: Date): void {
  if (evidence.evidenceKind !== "verified_location" || evidence.canAuthorizeExactActions !== true) {
    throw new FamilyCreationDomainError("FAMILY_FOUNDERS_VERIFIED_LOCATION_REQUIRED", "Verified location evidence is required.");
  }
  if (evidence.locationState === "stale" || evidence.locationState === "denied") {
    throw new FamilyCreationDomainError("FAMILY_FOUNDERS_LOCATION_STALE", "Founder location is stale or denied.");
  }
  if (evidence.locationState === "suspicious") {
    throw new FamilyCreationDomainError("FAMILY_FOUNDERS_LOCATION_SUSPICIOUS", "Suspicious location cannot create a family.");
  }
  if (!Number.isFinite(evidence.capturedAt.getTime())) {
    throw new FamilyCreationDomainError("FAMILY_FOUNDERS_LOCATION_TIMESTAMP_INVALID", "Founder location timestamp must be valid.");
  }
  if (!Number.isFinite(evidence.accuracyMeters) || evidence.accuracyMeters < 0) {
    throw new FamilyCreationDomainError("FAMILY_FOUNDERS_LOCATION_ACCURACY_INVALID", "Founder location accuracy must be valid.");
  }
  if (evidence.accuracyMeters > familyFounderMaxAccuracyMeters) {
    throw new FamilyCreationDomainError("FAMILY_FOUNDERS_LOCATION_ACCURACY_LOW", "Founder location accuracy is too low.");
  }
  const ageMs = now.getTime() - evidence.capturedAt.getTime();
  if (ageMs < 0 || ageMs > familyFounderLocationFreshnessMs) {
    throw new FamilyCreationDomainError("FAMILY_FOUNDERS_LOCATION_STALE", "Founder location is too stale.");
  }
}

function pairKey(first: string, second: string): string {
  return [first, second].sort().join(":");
}

function assertOpaqueId(value: string, code: string, message: string): void {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) {
    throw new FamilyCreationDomainError(code, message);
  }
}

function assertValidDate(value: Date, code: string, message: string): void {
  if (!Number.isFinite(value.getTime())) {
    throw new FamilyCreationDomainError(code, message);
  }
}
