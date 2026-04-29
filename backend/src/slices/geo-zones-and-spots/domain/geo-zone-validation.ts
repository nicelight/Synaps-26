export type GeoZoneKind = "district" | "spot";
export type GeoZoneState = "active" | "disabled";
export type SpotKind = "social" | "trash" | "other";
export type GeoShapeType = "circle" | "polygon" | "multipolygon";

export interface GeoPoint {
  readonly latitude: number;
  readonly longitude: number;
}

export interface CircleGeometry {
  readonly shapeType: "circle";
  readonly center: GeoPoint;
  readonly radiusMeters: number;
}

export interface PolygonGeometry {
  readonly shapeType: "polygon";
  readonly coordinates: readonly (readonly GeoJsonPosition[])[];
}

export interface MultiPolygonGeometry {
  readonly shapeType: "multipolygon";
  readonly coordinates: readonly (readonly (readonly GeoJsonPosition[])[])[];
}

export type GeoJsonPosition = readonly [longitude: number, latitude: number];
export type DistrictGeometry = PolygonGeometry | MultiPolygonGeometry;
export type SpotGeometry = CircleGeometry;

type RingSegment = readonly [GeoJsonPosition, GeoJsonPosition];

export interface GeoZoneStateInput {
  readonly state: GeoZoneState;
  readonly disabledAt?: Date | null;
}

export interface DistrictValidationInput extends GeoZoneStateInput {
  readonly zoneKind: "district";
  readonly geometry: DistrictGeometry;
}

export interface SpotValidationInput extends GeoZoneStateInput {
  readonly zoneKind: "spot";
  readonly spotKind: SpotKind;
  readonly shortCode: string;
  readonly geometry: SpotGeometry;
}

export type GeoZoneValidationErrorCode =
  | "GEO_ZONE_KIND_INVALID"
  | "GEO_ZONE_STATE_INVALID"
  | "GEO_ZONE_DISABLED_AT_REQUIRED"
  | "GEO_ZONE_ACTIVE_DISABLED_AT_FORBIDDEN"
  | "GEO_GEOMETRY_INVALID"
  | "DISTRICT_GEOMETRY_TYPE_INVALID"
  | "SPOT_GEOMETRY_TYPE_INVALID"
  | "SPOT_KIND_INVALID"
  | "SPOT_SHORT_CODE_INVALID";

export class GeoZoneDomainError extends Error {
  readonly code: GeoZoneValidationErrorCode;

  constructor(code: GeoZoneValidationErrorCode, message: string) {
    super(message);
    this.name = "GeoZoneDomainError";
    this.code = code;
  }
}

export function validateDistrict(input: DistrictValidationInput): DistrictValidationInput {
  if (input.zoneKind !== "district") {
    throw new GeoZoneDomainError("GEO_ZONE_KIND_INVALID", "District must use district GeoZone kind.");
  }
  assertStateInvariant(input);
  assertDistrictGeometry(input.geometry);
  return input;
}

export function validateSpot(input: SpotValidationInput): SpotValidationInput {
  if (input.zoneKind !== "spot") {
    throw new GeoZoneDomainError("GEO_ZONE_KIND_INVALID", "Spot must use spot GeoZone kind.");
  }
  assertStateInvariant(input);
  assertSpotKind(input.spotKind);
  assertSpotShortCode(input.shortCode);
  assertSpotGeometry(input.geometry);
  return input;
}

export function assertSpotShortCode(shortCode: string): string {
  const normalized = shortCode.trim().toUpperCase();
  if (!/^[A-Z]{3}[0-9]?$/.test(normalized)) {
    throw new GeoZoneDomainError(
      "SPOT_SHORT_CODE_INVALID",
      "Spot short code must be 3 English letters plus optional digit."
    );
  }
  return normalized;
}

export function isNormalUserVisibleSpot(input: Pick<SpotValidationInput, "state" | "spotKind">): boolean {
  return input.state === "active" && (input.spotKind === "social" || input.spotKind === "trash");
}

function assertStateInvariant(input: GeoZoneStateInput): void {
  if (input.state !== "active" && input.state !== "disabled") {
    throw new GeoZoneDomainError("GEO_ZONE_STATE_INVALID", "GeoZone state must be active or disabled.");
  }
  if (input.state === "disabled" && !input.disabledAt) {
    throw new GeoZoneDomainError("GEO_ZONE_DISABLED_AT_REQUIRED", "Disabled GeoZone must have disabledAt.");
  }
  if (input.state === "active" && input.disabledAt) {
    throw new GeoZoneDomainError("GEO_ZONE_ACTIVE_DISABLED_AT_FORBIDDEN", "Active GeoZone cannot have disabledAt.");
  }
}

function assertDistrictGeometry(geometry: DistrictGeometry): void {
  if (geometry.shapeType === "polygon") {
    assertPolygonCoordinates(geometry.coordinates);
    return;
  }
  if (geometry.shapeType === "multipolygon") {
    if (!Array.isArray(geometry.coordinates) || geometry.coordinates.length === 0) {
      throw invalidGeometry("MultiPolygon must contain at least one polygon.");
    }
    for (const polygon of geometry.coordinates) {
      assertPolygonCoordinates(polygon);
    }
    return;
  }
  throw new GeoZoneDomainError("DISTRICT_GEOMETRY_TYPE_INVALID", "District geometry must be polygon or multipolygon.");
}

function assertSpotGeometry(geometry: SpotGeometry): void {
  if (geometry.shapeType !== "circle") {
    throw new GeoZoneDomainError("SPOT_GEOMETRY_TYPE_INVALID", "Spot geometry must be a circle.");
  }
  assertPoint(geometry.center);
  if (!Number.isFinite(geometry.radiusMeters) || geometry.radiusMeters <= 0) {
    throw invalidGeometry("Spot radius must be a positive number.");
  }
}

function assertSpotKind(spotKind: SpotKind): void {
  if (spotKind !== "social" && spotKind !== "trash" && spotKind !== "other") {
    throw new GeoZoneDomainError("SPOT_KIND_INVALID", "Spot kind is not supported.");
  }
}

function assertPolygonCoordinates(polygon: readonly (readonly GeoJsonPosition[])[]): void {
  if (!Array.isArray(polygon) || polygon.length === 0) {
    throw invalidGeometry("Polygon must contain at least one linear ring.");
  }
  for (const ring of polygon) {
    if (!Array.isArray(ring) || ring.length < 4) {
      throw invalidGeometry("Polygon linear ring must contain at least 4 positions.");
    }
    for (const position of ring) {
      assertPosition(position);
    }
    const first = ring[0];
    const last = ring[ring.length - 1];
    if (first[0] !== last[0] || first[1] !== last[1]) {
      throw invalidGeometry("Polygon linear ring must be closed.");
    }
    assertLinearRingValidity(ring);
  }
}

function assertLinearRingValidity(ring: readonly GeoJsonPosition[]): void {
  const openRing = ring.slice(0, -1);
  const distinctPositions = new Set(openRing.map(positionKey));
  if (distinctPositions.size < 3) {
    throw invalidGeometry("Polygon linear ring must contain at least 3 distinct positions.");
  }
  if (ringArea(openRing) === 0) {
    throw invalidGeometry("Polygon linear ring area must be greater than zero.");
  }

  const segments = ring.slice(0, -1).map((start, index) => [start, ring[index + 1]] as RingSegment);
  for (let firstIndex = 0; firstIndex < segments.length; firstIndex += 1) {
    for (let secondIndex = firstIndex + 1; secondIndex < segments.length; secondIndex += 1) {
      if (areAdjacentSegments(firstIndex, secondIndex, segments.length)) {
        continue;
      }
      if (segmentsIntersect(segments[firstIndex], segments[secondIndex])) {
        throw invalidGeometry("Polygon linear ring must not self-intersect.");
      }
    }
  }
}

function areAdjacentSegments(firstIndex: number, secondIndex: number, segmentCount: number): boolean {
  return Math.abs(firstIndex - secondIndex) === 1 || (firstIndex === 0 && secondIndex === segmentCount - 1);
}

function segmentsIntersect(first: RingSegment, second: RingSegment): boolean {
  const [a, b] = first;
  const [c, d] = second;
  const abC = orientation(a, b, c);
  const abD = orientation(a, b, d);
  const cdA = orientation(c, d, a);
  const cdB = orientation(c, d, b);

  if (abC === 0 && isOnSegment(a, c, b)) {
    return true;
  }
  if (abD === 0 && isOnSegment(a, d, b)) {
    return true;
  }
  if (cdA === 0 && isOnSegment(c, a, d)) {
    return true;
  }
  if (cdB === 0 && isOnSegment(c, b, d)) {
    return true;
  }
  return abC !== abD && cdA !== cdB;
}

function orientation(a: GeoJsonPosition, b: GeoJsonPosition, c: GeoJsonPosition): -1 | 0 | 1 {
  const value = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  if (value === 0) {
    return 0;
  }
  return value > 0 ? 1 : -1;
}

function isOnSegment(a: GeoJsonPosition, b: GeoJsonPosition, c: GeoJsonPosition): boolean {
  return b[0] >= Math.min(a[0], c[0])
    && b[0] <= Math.max(a[0], c[0])
    && b[1] >= Math.min(a[1], c[1])
    && b[1] <= Math.max(a[1], c[1]);
}

function ringArea(openRing: readonly GeoJsonPosition[]): number {
  let doubleArea = 0;
  for (let index = 0; index < openRing.length; index += 1) {
    const current = openRing[index];
    const next = openRing[(index + 1) % openRing.length];
    doubleArea += current[0] * next[1] - next[0] * current[1];
  }
  return Math.abs(doubleArea / 2);
}

function positionKey(position: GeoJsonPosition): string {
  return `${position[0]}:${position[1]}`;
}

function assertPosition(position: readonly number[]): void {
  if (!Array.isArray(position) || position.length < 2) {
    throw invalidGeometry("GeoJSON position must include longitude and latitude.");
  }
  const [longitude, latitude] = position;
  assertLongitude(longitude);
  assertLatitude(latitude);
}

function assertPoint(point: GeoPoint): void {
  assertLatitude(point.latitude);
  assertLongitude(point.longitude);
}

function assertLatitude(latitude: number): void {
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
    throw invalidGeometry("Latitude must be between -90 and 90.");
  }
}

function assertLongitude(longitude: number): void {
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    throw invalidGeometry("Longitude must be between -180 and 180.");
  }
}

function invalidGeometry(message: string): GeoZoneDomainError {
  return new GeoZoneDomainError("GEO_GEOMETRY_INVALID", message);
}
