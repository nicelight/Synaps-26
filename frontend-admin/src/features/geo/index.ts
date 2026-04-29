export type AdminGeoState = "active" | "disabled";
export type AdminSpotKind = "social" | "trash" | "other";

export interface AdminGeoMutationMeta {
  readonly operation_id: string;
}

export interface AdminCityMutationRequest extends AdminGeoMutationMeta {
  readonly city_id: string;
  readonly public_name: string;
  readonly state?: AdminGeoState;
}

export interface AdminDistrictMutationRequest extends AdminGeoMutationMeta {
  readonly district_id: string;
  readonly geo_zone_id: string;
  readonly city_id: string;
  readonly public_name: string;
  readonly state: AdminGeoState;
  readonly disabled_at?: string | null;
  readonly geometry: unknown;
}

export interface AdminSpotMutationRequest extends AdminGeoMutationMeta {
  readonly spot_id: string;
  readonly geo_zone_id: string;
  readonly city_id: string;
  readonly district_id?: string | null;
  readonly public_name: string;
  readonly spot_kind: AdminSpotKind;
  readonly short_code: string;
  readonly state: AdminGeoState;
  readonly disabled_at?: string | null;
  readonly geometry: unknown;
}

export interface AdminGeoLocationsResponse {
  readonly cities: readonly AdminGeoCityDto[];
  readonly totals: { readonly cities: number; readonly districts: number; readonly spots: number };
}

export interface AdminGeoCityDto {
  readonly city_id: string;
  readonly public_name: string;
  readonly state: AdminGeoState;
  readonly districts: readonly AdminGeoDistrictDto[];
  readonly unassigned_spots: readonly AdminGeoSpotDto[];
}

export interface AdminGeoDistrictDto {
  readonly district_id: string;
  readonly public_name: string;
  readonly state: AdminGeoState;
  readonly spots: readonly AdminGeoSpotDto[];
}

export interface AdminGeoSpotDto {
  readonly spot_id: string;
  readonly public_name: string;
  readonly spot_kind: AdminSpotKind;
  readonly short_code: string;
  readonly state: AdminGeoState;
}

export const adminGeoRoutes = {
  createCity: "/api/v1/admin/geo/cities",
  updateCity: "/api/v1/admin/geo/cities/{city_id}",
  disableCity: "/api/v1/admin/geo/cities/{city_id}/disable",
  createDistrict: "/api/v1/admin/geo/districts",
  updateDistrict: "/api/v1/admin/geo/districts/{district_id}",
  disableDistrict: "/api/v1/admin/geo/districts/{district_id}/disable",
  createSpot: "/api/v1/admin/geo/spots",
  updateSpot: "/api/v1/admin/geo/spots/{spot_id}",
  disableSpot: "/api/v1/admin/geo/spots/{spot_id}/disable",
  locations: "/api/v1/admin/geo/locations"
} as const;

export function createAdminGeoGroupedListRows(response: AdminGeoLocationsResponse): readonly string[] {
  const rows: string[] = [];
  for (const city of response.cities) {
    rows.push(`city:${city.city_id}:${city.public_name}:${city.state}`);
    for (const district of city.districts) {
      rows.push(`district:${district.district_id}:${district.public_name}:${district.state}`);
      for (const spot of district.spots) {
        rows.push(`spot:${spot.spot_id}:${spot.short_code}:${spot.spot_kind}:${spot.state}`);
      }
    }
    for (const spot of city.unassigned_spots) {
      rows.push(`spot:${spot.spot_id}:${spot.short_code}:${spot.spot_kind}:${spot.state}`);
    }
  }
  return rows;
}

export function createAdminGeoMapActionLabels(input: { readonly canMutate: boolean; readonly selectedKind?: "city" | "district" | "spot" }): readonly string[] {
  const labels = ["view grouped locations"];
  if (input.canMutate) {
    labels.push("create city", "create district", "create spot");
    if (input.selectedKind) {
      labels.push(`update ${input.selectedKind}`, `disable ${input.selectedKind}`);
    }
  }
  return labels;
}
