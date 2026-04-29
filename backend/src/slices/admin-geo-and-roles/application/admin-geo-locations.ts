import { requirePermission, type SessionRbacContext } from "../../../platform/rbac/index.js";
import type { GeoZoneState, SpotKind } from "../../geo-zones-and-spots/index.js";

export interface AdminGeoCityRecord {
  readonly city_id: string;
  readonly public_name: string;
  readonly state: GeoZoneState;
  readonly revision?: bigint | number | string | null;
}

export interface AdminGeoDistrictRecord {
  readonly district_id: string;
  readonly geo_zone_id: string;
  readonly city_id: string;
  readonly public_name: string;
  readonly state: GeoZoneState;
  readonly revision?: bigint | number | string | null;
}

export interface AdminGeoSpotRecord {
  readonly spot_id: string;
  readonly geo_zone_id: string;
  readonly city_id: string;
  readonly district_id?: string | null;
  readonly public_name: string;
  readonly spot_kind: SpotKind;
  readonly short_code: string;
  readonly state: GeoZoneState;
  readonly revision?: bigint | number | string | null;
}

export interface AdminGeoLocationsRepository {
  readonly listCities: () => readonly AdminGeoCityRecord[] | Promise<readonly AdminGeoCityRecord[]>;
  readonly listDistricts: () => readonly AdminGeoDistrictRecord[] | Promise<readonly AdminGeoDistrictRecord[]>;
  readonly listSpots: () => readonly AdminGeoSpotRecord[] | Promise<readonly AdminGeoSpotRecord[]>;
}

export interface AdminGeoLocationsResponse {
  readonly cities: readonly AdminGeoCityDto[];
  readonly totals: {
    readonly cities: number;
    readonly districts: number;
    readonly spots: number;
  };
}

export interface AdminGeoCityDto {
  readonly city_id: string;
  readonly public_name: string;
  readonly state: GeoZoneState;
  readonly revision: string | null;
  readonly districts: readonly AdminGeoDistrictDto[];
  readonly unassigned_spots: readonly AdminGeoSpotDto[];
}

export interface AdminGeoDistrictDto {
  readonly district_id: string;
  readonly geo_zone_id: string;
  readonly public_name: string;
  readonly state: GeoZoneState;
  readonly revision: string | null;
  readonly spots: readonly AdminGeoSpotDto[];
}

export interface AdminGeoSpotDto {
  readonly spot_id: string;
  readonly geo_zone_id: string;
  readonly public_name: string;
  readonly spot_kind: SpotKind;
  readonly short_code: string;
  readonly state: GeoZoneState;
  readonly revision: string | null;
}

export class AdminGeoLocationsError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = "AdminGeoLocationsError";
  }
}

export async function queryAdminGeoLocations(input: {
  readonly actor: SessionRbacContext | null | undefined;
  readonly repository: AdminGeoLocationsRepository;
  readonly filters?: { readonly city_id?: string | null; readonly district_id?: string | null };
}): Promise<AdminGeoLocationsResponse> {
  requirePermission(input.actor, "admin.geo.read");
  const [cities, districts, spots] = await Promise.all([
    input.repository.listCities(),
    input.repository.listDistricts(),
    input.repository.listSpots()
  ]);
  const cityFilter = input.filters?.city_id ?? null;
  const districtFilter = input.filters?.district_id ?? null;
  const filteredCities = cities.filter((city) => cityFilter == null || city.city_id === cityFilter).sort(compareByNameThenId("city_id"));
  const filteredDistricts = districts.filter((district) => (cityFilter == null || district.city_id === cityFilter) && (districtFilter == null || district.district_id === districtFilter));
  const filteredSpots = spots.filter((spot) => (cityFilter == null || spot.city_id === cityFilter) && (districtFilter == null || spot.district_id === districtFilter));

  return {
    cities: filteredCities.map((city) => toCityDto(city, filteredDistricts, filteredSpots)),
    totals: {
      cities: filteredCities.length,
      districts: filteredDistricts.length,
      spots: filteredSpots.length
    }
  };
}

export function createInMemoryAdminGeoLocationsRepository(input: {
  readonly cities: readonly AdminGeoCityRecord[];
  readonly districts?: readonly AdminGeoDistrictRecord[];
  readonly spots?: readonly AdminGeoSpotRecord[];
}): AdminGeoLocationsRepository {
  return {
    listCities: () => input.cities,
    listDistricts: () => input.districts ?? [],
    listSpots: () => input.spots ?? []
  };
}

function toCityDto(city: AdminGeoCityRecord, districts: readonly AdminGeoDistrictRecord[], spots: readonly AdminGeoSpotRecord[]): AdminGeoCityDto {
  const cityDistricts = districts.filter((district) => district.city_id === city.city_id).sort(compareByNameThenId("district_id"));
  return {
    city_id: city.city_id,
    public_name: city.public_name,
    state: city.state,
    revision: stringifyRevision(city.revision),
    districts: cityDistricts.map((district) => toDistrictDto(district, spots.filter((spot) => spot.district_id === district.district_id))),
    unassigned_spots: spots.filter((spot) => spot.city_id === city.city_id && (spot.district_id == null || spot.district_id === "")).sort(compareByNameThenId("spot_id")).map(toSpotDto)
  };
}

function toDistrictDto(district: AdminGeoDistrictRecord, spots: readonly AdminGeoSpotRecord[]): AdminGeoDistrictDto {
  return {
    district_id: district.district_id,
    geo_zone_id: district.geo_zone_id,
    public_name: district.public_name,
    state: district.state,
    revision: stringifyRevision(district.revision),
    spots: [...spots].sort(compareByNameThenId<AdminGeoSpotRecord>("spot_id")).map(toSpotDto)
  };
}

function toSpotDto(spot: AdminGeoSpotRecord): AdminGeoSpotDto {
  return {
    spot_id: spot.spot_id,
    geo_zone_id: spot.geo_zone_id,
    public_name: spot.public_name,
    spot_kind: spot.spot_kind,
    short_code: spot.short_code,
    state: spot.state,
    revision: stringifyRevision(spot.revision)
  };
}

function stringifyRevision(revision: bigint | number | string | null | undefined): string | null {
  return revision == null ? null : String(revision);
}

function compareByNameThenId<T extends { readonly public_name: string }>(idKey: keyof T & string): (left: T, right: T) => number {
  return (left, right) => left.public_name.localeCompare(right.public_name) || String(left[idKey]).localeCompare(String(right[idKey]));
}
