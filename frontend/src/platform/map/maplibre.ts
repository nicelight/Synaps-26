import type { ProjectMapProviderConfig } from "./provider-config.js";

export interface MapLibreLikeMap {
  readonly on?: (eventName: string, listener: (event?: unknown) => void) => void;
  readonly remove?: () => void;
}

export interface MapLibreLikeModule {
  readonly Map: new (options: {
    readonly container: HTMLElement;
    readonly style: string;
    readonly center: readonly [number, number];
    readonly zoom: number;
    readonly attributionControl: boolean;
  }) => MapLibreLikeMap;
}

export interface MapLibreRendererInput {
  readonly container: HTMLElement | null;
  readonly config: ProjectMapProviderConfig | null;
  readonly maplibre: MapLibreLikeModule | null;
  readonly center: readonly [number, number];
  readonly zoom: number;
}

export type MapLibreRendererResult =
  | { readonly state: "ready"; readonly map: MapLibreLikeMap }
  | { readonly state: "unavailable"; readonly reason: "container-missing" | "config-missing" | "maplibre-missing" | "webgl-unavailable" | "init-failed" };

export function createMapLibreRenderer(input: MapLibreRendererInput): MapLibreRendererResult {
  if (!input.container) {
    return { state: "unavailable", reason: "container-missing" };
  }
  if (!input.config) {
    return { state: "unavailable", reason: "config-missing" };
  }
  if (!input.maplibre) {
    return { state: "unavailable", reason: "maplibre-missing" };
  }
  if (!hasWebGlSupport()) {
    return { state: "unavailable", reason: "webgl-unavailable" };
  }

  try {
    return {
      state: "ready",
      map: new input.maplibre.Map({
        container: input.container,
        style: input.config.styleUrl,
        center: input.center,
        zoom: input.zoom,
        attributionControl: false
      })
    };
  } catch {
    return { state: "unavailable", reason: "init-failed" };
  }
}

export function hasWebGlSupport(): boolean {
  if (typeof document === "undefined") {
    return true;
  }

  const canvas = document.createElement("canvas");
  return Boolean(canvas.getContext("webgl") || canvas.getContext("experimental-webgl"));
}
