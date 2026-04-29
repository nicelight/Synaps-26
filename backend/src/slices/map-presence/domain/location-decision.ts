export type LocationState = "clean" | "suspicious" | "stale" | "denied";
export type LocationReportSource = "active" | "background" | "forced";

export interface LocationPoint {
  readonly latitude: number;
  readonly longitude: number;
}

export interface LocationSnapshot {
  readonly point: LocationPoint;
  readonly capturedAt: Date;
  readonly accuracyMeters: number;
}

export interface PreviousLocationSnapshot extends LocationSnapshot {
  readonly locationState: LocationState;
}

export interface LocationReportInput extends LocationSnapshot {
  readonly source: LocationReportSource;
  readonly receivedAt: Date;
  readonly previous?: PreviousLocationSnapshot | null;
  readonly geoConsentGranted?: boolean;
}

export interface LocationDecisionPolicy {
  readonly maxFreshnessMs: number;
  readonly maxAccuracyMeters: number;
  readonly maxSpeedMetersPerSecond: number;
}

export interface LocationDecision {
  readonly locationState: LocationState;
  readonly displayLocation: LocationSnapshot | null;
  readonly verifiedLocation: LocationSnapshot | null;
  readonly exactActionsAuthorized: boolean;
  readonly reasons: readonly LocationDecisionReason[];
}

export type LocationDecisionReason =
  | "geo_consent_denied"
  | "future_timestamp"
  | "stale"
  | "accuracy_low"
  | "impossible_speed";

export class MapPresenceDomainError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = "MapPresenceDomainError";
  }
}

export function decideLocationReport(
  input: LocationReportInput,
  policy: LocationDecisionPolicy
): LocationDecision {
  assertLocationSnapshot(input);
  assertPolicy(policy);

  if (input.geoConsentGranted === false) {
    return {
      locationState: "denied",
      displayLocation: null,
      verifiedLocation: null,
      exactActionsAuthorized: false,
      reasons: ["geo_consent_denied"]
    };
  }

  const reasons: LocationDecisionReason[] = [];
  const ageMs = input.receivedAt.getTime() - input.capturedAt.getTime();
  if (ageMs < 0) {
    reasons.push("future_timestamp");
  } else if (ageMs > policy.maxFreshnessMs) {
    reasons.push("stale");
  }
  if (input.accuracyMeters > policy.maxAccuracyMeters) {
    reasons.push("accuracy_low");
  }
  if (input.previous && isImpossibleSpeed(input.previous, input, policy.maxSpeedMetersPerSecond)) {
    reasons.push("impossible_speed");
  }

  if (reasons.includes("stale")) {
    return createUnverifiedDecision("stale", input.previous ?? null, reasons);
  }
  if (reasons.length > 0) {
    return createUnverifiedDecision("suspicious", input, reasons);
  }
  return {
    locationState: "clean",
    displayLocation: cloneLocationSnapshot(input),
    verifiedLocation: cloneLocationSnapshot(input),
    exactActionsAuthorized: true,
    reasons: []
  };
}

export function canAuthorizeExactAction(input: {
  readonly locationState: LocationState;
  readonly verifiedLocation?: LocationSnapshot | null;
  readonly now: Date;
  readonly policy: LocationDecisionPolicy;
}): boolean {
  assertPolicy(input.policy);
  if (input.locationState !== "clean" || !input.verifiedLocation) {
    return false;
  }
  assertLocationSnapshot(input.verifiedLocation);
  const ageMs = input.now.getTime() - input.verifiedLocation.capturedAt.getTime();
  return ageMs >= 0
    && ageMs <= input.policy.maxFreshnessMs
    && input.verifiedLocation.accuracyMeters <= input.policy.maxAccuracyMeters;
}

export function distanceMeters(a: LocationPoint, b: LocationPoint): number {
  assertLocationPoint(a);
  assertLocationPoint(b);
  const earthRadiusMeters = 6_371_000;
  const lat1 = toRadians(a.latitude);
  const lat2 = toRadians(b.latitude);
  const deltaLat = toRadians(b.latitude - a.latitude);
  const deltaLon = toRadians(b.longitude - a.longitude);
  const haversine = Math.sin(deltaLat / 2) ** 2
    + Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon / 2) ** 2;
  return 2 * earthRadiusMeters * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

function createUnverifiedDecision(
  locationState: "suspicious" | "stale",
  displayLocation: LocationSnapshot | null,
  reasons: readonly LocationDecisionReason[]
): LocationDecision {
  return {
    locationState,
    displayLocation: displayLocation ? cloneLocationSnapshot(displayLocation) : null,
    verifiedLocation: null,
    exactActionsAuthorized: false,
    reasons: [...reasons]
  };
}

function isImpossibleSpeed(
  previous: LocationSnapshot,
  next: LocationSnapshot,
  maxSpeedMetersPerSecond: number
): boolean {
  const elapsedSeconds = (next.capturedAt.getTime() - previous.capturedAt.getTime()) / 1000;
  if (elapsedSeconds <= 0) {
    return true;
  }
  return distanceMeters(previous.point, next.point) / elapsedSeconds > maxSpeedMetersPerSecond;
}

function cloneLocationSnapshot<T extends LocationSnapshot>(snapshot: T): LocationSnapshot {
  return {
    point: { latitude: snapshot.point.latitude, longitude: snapshot.point.longitude },
    capturedAt: new Date(snapshot.capturedAt.getTime()),
    accuracyMeters: snapshot.accuracyMeters
  };
}

function assertLocationSnapshot(snapshot: LocationSnapshot): void {
  assertLocationPoint(snapshot.point);
  if (!Number.isFinite(snapshot.capturedAt.getTime())) {
    throw new MapPresenceDomainError("LOCATION_TIMESTAMP_INVALID", "Location timestamp must be valid.");
  }
  if (!Number.isFinite(snapshot.accuracyMeters) || snapshot.accuracyMeters < 0) {
    throw new MapPresenceDomainError("LOCATION_ACCURACY_INVALID", "Location accuracy must be a non-negative number.");
  }
}

function assertLocationPoint(point: LocationPoint): void {
  if (!Number.isFinite(point.latitude) || point.latitude < -90 || point.latitude > 90) {
    throw new MapPresenceDomainError("LOCATION_LATITUDE_INVALID", "Location latitude must be between -90 and 90.");
  }
  if (!Number.isFinite(point.longitude) || point.longitude < -180 || point.longitude > 180) {
    throw new MapPresenceDomainError("LOCATION_LONGITUDE_INVALID", "Location longitude must be between -180 and 180.");
  }
}

function assertPolicy(policy: LocationDecisionPolicy): void {
  if (policy.maxFreshnessMs <= 0 || policy.maxAccuracyMeters <= 0 || policy.maxSpeedMetersPerSecond <= 0) {
    throw new MapPresenceDomainError("LOCATION_POLICY_INVALID", "Location decision policy thresholds must be positive.");
  }
}

function toRadians(degrees: number): number {
  return degrees * Math.PI / 180;
}
