import type { GeoBbox, UserSpotRecord, UserSpotsReadRepository } from "../application/user-spot-query.js";

export function createInMemoryUserSpotsReadRepository(spots: readonly UserSpotRecord[]): UserSpotsReadRepository {
  return {
    findSpotsInBbox(_bbox: GeoBbox): readonly UserSpotRecord[] {
      return spots;
    },
    findSpotById(spotId: string): UserSpotRecord | null {
      return spots.find((spot) => spot.spotId === spotId) ?? null;
    }
  };
}
