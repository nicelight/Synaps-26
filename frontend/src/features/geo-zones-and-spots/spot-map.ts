export type SpotMapKind = "social" | "trash";
export type SpotMapDetailLevel = "far" | "nearby";

export interface SpotMapSummaryInput {
  readonly spot_id: string;
  readonly kind: string;
  readonly name: string;
  readonly description: string;
  readonly center?: {
    readonly lat: number;
    readonly lon: number;
  } | null;
  readonly radius_meters?: number;
}

export interface SpotMapDetailsInput {
  readonly spot: {
    readonly spot_id: string;
    readonly kind: string;
    readonly name: string;
    readonly description: string;
    readonly detail_level: SpotMapDetailLevel;
    readonly mvp_options?: readonly string[];
  };
}

export interface SafeSpotMapViewModel {
  readonly spotId: string;
  readonly kind: SpotMapKind;
  readonly name: string;
  readonly description: string;
  readonly center: {
    readonly lat: number;
    readonly lon: number;
  };
  readonly radiusMeters: number;
}

export interface SafeSpotDetailsViewModel {
  readonly spotId: string;
  readonly kind: SpotMapKind;
  readonly name: string;
  readonly description: string;
  readonly detailLevel: SpotMapDetailLevel;
  readonly mvpOptions: readonly string[];
}

export function toSafeSpotMapViewModels(spots: readonly SpotMapSummaryInput[]): readonly SafeSpotMapViewModel[] {
  return spots.flatMap((spot) => {
    const kind = toSpotMapKind(spot.kind);
    if (!kind || !spot.center || !Number.isFinite(spot.center.lat) || !Number.isFinite(spot.center.lon)) {
      return [];
    }

    return [{
      spotId: spot.spot_id,
      kind,
      name: spot.name.trim() || spot.spot_id,
      description: spot.description.trim(),
      center: {
        lat: spot.center.lat,
        lon: spot.center.lon
      },
      radiusMeters: Math.max(1, spot.radius_meters ?? 1)
    }];
  });
}

export function toSafeSpotDetailsViewModel(input: SpotMapDetailsInput | null | undefined): SafeSpotDetailsViewModel | null {
  if (!input) {
    return null;
  }

  const kind = toSpotMapKind(input.spot.kind);
  if (!kind) {
    return null;
  }

  return {
    spotId: input.spot.spot_id,
    kind,
    name: input.spot.name.trim() || input.spot.spot_id,
    description: input.spot.description.trim(),
    detailLevel: input.spot.detail_level,
    mvpOptions: input.spot.detail_level === "nearby" ? input.spot.mvp_options ?? [] : []
  };
}

function toSpotMapKind(kind: string): SpotMapKind | null {
  return kind === "social" || kind === "trash" ? kind : null;
}
