import { createProjectMapProviderConfig, type MapProviderConfigInput } from "../../platform/map/index.js";
import {
  toSafeSpotDetailsViewModel,
  toSafeSpotMapViewModels,
  type SafeSpotDetailsViewModel,
  type SafeSpotMapViewModel,
  type SpotMapDetailsInput,
  type SpotMapSummaryInput
} from "../geo-zones-and-spots/index.js";

export type BeamInnerPointColor = "male" | "female" | "bot";
export type MapScreenMode = "map-ready" | "map-unavailable";

export interface MapCharacterMarkerInput {
  readonly marker_id: string;
  readonly character_id: string;
  readonly display_location?: {
    readonly lat: number;
    readonly lon: number;
  } | null;
  readonly display_precision_meters?: number;
  readonly beam?: {
    readonly inner_point_color?: BeamInnerPointColor;
  } | null;
  readonly status_preview?: {
    readonly text?: string | null;
  } | null;
}

export interface MapScreenInput {
  readonly characters: readonly MapCharacterMarkerInput[];
  readonly spots?: readonly SpotMapSummaryInput[];
  readonly selectedSpotDetails?: SpotMapDetailsInput | null;
  readonly provider?: MapProviderConfigInput;
  readonly mapLibreAvailable?: boolean;
  readonly viewportWidth: number;
  readonly viewportHeight: number;
}

export interface SafeMapMarkerViewModel {
  readonly markerId: string;
  readonly characterId: string;
  readonly lat: number;
  readonly lon: number;
  readonly beamColor: BeamInnerPointColor;
  readonly statusText: string;
  readonly precisionMeters: number;
}

export interface MapScreenState {
  readonly screen: "map";
  readonly mode: MapScreenMode;
  readonly providerStyleUrl: string | null;
  readonly markers: readonly SafeMapMarkerViewModel[];
  readonly spots: readonly SafeSpotMapViewModel[];
  readonly selectedSpot: SafeSpotDetailsViewModel | null;
  readonly diagnostics: readonly string[];
  readonly visibleCount: number;
  readonly visibleSpotCount: number;
  readonly viewport: {
    readonly width: number;
    readonly height: number;
    readonly mobile: boolean;
  };
  readonly unavailableReason: string | null;
}

export function createMapScreenState(input: MapScreenInput): MapScreenState {
  const provider = createProjectMapProviderConfig(input.provider);
  const markers = input.characters.flatMap(toSafeMarkerViewModel);
  const spots = toSafeSpotMapViewModels(input.spots ?? []);
  const selectedSpot = toSafeSpotDetailsViewModel(input.selectedSpotDetails);
  const diagnostics = markers.length > 30
    ? [`map-characters-contract-overflow:${markers.length}`]
    : [];
  const providerStyleUrl = provider.state === "available" ? provider.config.styleUrl : null;
  const unavailableReason = provider.state === "unavailable"
    ? provider.reason
    : input.mapLibreAvailable === false
      ? "maplibre-unavailable"
      : null;

  return {
    screen: "map",
    mode: unavailableReason ? "map-unavailable" : "map-ready",
    providerStyleUrl,
    markers,
    spots,
    selectedSpot,
    diagnostics,
    visibleCount: markers.length,
    visibleSpotCount: spots.length,
    viewport: {
      width: input.viewportWidth,
      height: input.viewportHeight,
      mobile: input.viewportWidth <= 480
    },
    unavailableReason
  };
}

export function renderMapScreenHtml(state: MapScreenState): string {
  const statusItems = state.markers
    .slice(0, 6)
    .map((marker) => `<li class="synaps-map__preview-item">${escapeHtml(marker.statusText)}</li>`)
    .join("");
  const markerItems = state.markers
    .map((marker) => `<button class="synaps-beam synaps-beam--${marker.beamColor}" data-marker-id="${escapeHtml(marker.markerId)}" aria-label="${escapeHtml(marker.statusText)}"><span></span></button>`)
    .join("");
  const spotMarkers = state.spots
    .map((spot) => `<button class="synaps-spot synaps-spot--${spot.kind}" data-spot-id="${escapeHtml(spot.spotId)}" aria-label="${escapeHtml(`${spot.name}: ${spot.description}`)}"><span>${spot.kind === "trash" ? "T" : "S"}</span></button>`)
    .join("");
  const spotItems = state.spots
    .map((spot) => `<li class="synaps-spots__item"><strong>${escapeHtml(spot.name)}</strong><span>${escapeHtml(spot.kind)}</span><p>${escapeHtml(spot.description)}</p></li>`)
    .join("");
  const spotList = state.spots.length > 0
    ? `<section class="synaps-spots" data-testid="spot-list"><header><strong>Nearby spots</strong><span>${state.visibleSpotCount} active MVP</span></header><ol>${spotItems}</ol></section>`
    : `<section class="synaps-spots synaps-spots--empty" data-testid="spot-list"><strong>No active MVP spots here</strong><p>Only active social and trash spots appear on the normal map.</p></section>`;
  const spotDetails = renderSpotDetails(state.selectedSpot);
  const diagnostics = state.diagnostics.length > 0
    ? `<aside class="synaps-map__diagnostics" data-testid="map-contract-diagnostic">Backend marker contract needs review</aside>`
    : "";
  const unavailable = state.mode === "map-unavailable"
    ? `<section class="synaps-map__fallback" data-testid="map-unavailable"><h1>Map temporarily unavailable</h1><p>Retry when connection or WebView graphics recover. Nearby previews stay privacy-safe.</p></section>`
    : "";

  return `<main class="synaps-map synaps-map--${state.viewport.mobile ? "mobile" : "wide"}" data-screen="${state.screen}" data-mode="${state.mode}"><section class="synaps-map__canvas" data-testid="map-canvas">${markerItems}${spotMarkers}${unavailable}</section><header class="synaps-map__status"><strong>Nearby beams</strong><span>${state.visibleCount} backend markers</span></header>${diagnostics}${spotDetails}<ol class="synaps-map__previews">${statusItems}</ol>${spotList}</main>`;
}

export const mapScreenCss = `
.synaps-map{min-height:100svh;background:#08110f;color:#f2f7f1;font:500 15px/1.35 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;position:relative;overflow:hidden;padding:calc(env(safe-area-inset-top,0px) + 12px) 14px calc(env(safe-area-inset-bottom,0px) + 14px)}
.synaps-map__canvas{position:absolute;inset:0;background:radial-gradient(circle at 48% 42%,#203a32 0,#13241f 42%,#07100e 100%)}
.synaps-map__status{position:relative;z-index:2;display:flex;justify-content:space-between;gap:12px;align-items:center;letter-spacing:.01em}
.synaps-map__status span{color:#aabbb4;font-size:13px}
.synaps-map__diagnostics{position:relative;z-index:2;margin-top:10px;display:inline-flex;border:1px solid rgba(255,207,112,.35);border-radius:999px;padding:7px 10px;background:rgba(8,17,15,.78);color:#ffd98a;font-size:12px}
.synaps-map__previews{position:absolute;z-index:2;left:14px;right:14px;bottom:calc(env(safe-area-inset-bottom,0px) + 14px);display:flex;gap:8px;overflow:auto;margin:0;padding:0;list-style:none}
.synaps-map__preview-item{white-space:nowrap;border:1px solid rgba(242,247,241,.15);border-radius:999px;padding:8px 10px;background:rgba(8,17,15,.78)}
.synaps-beam{position:relative;z-index:1;width:34px;height:58px;border:0;background:transparent;margin:0;padding:0;transform:translate(-50%,-50%)}
.synaps-beam::before{content:"";position:absolute;left:50%;top:4px;width:2px;height:46px;background:linear-gradient(to bottom,rgba(255,255,255,.88),rgba(255,255,255,0));transform:translateX(-50%);animation:synaps-beam-pulse 1.9s ease-in-out infinite}
.synaps-beam span{position:absolute;left:50%;top:0;width:12px;height:12px;border-radius:999px;transform:translateX(-50%);box-shadow:0 0 0 4px rgba(255,255,255,.12)}
.synaps-beam--male span{background:#7bb7ff}.synaps-beam--female span{background:#ff8bbd}.synaps-beam--bot span{background:#c8d1cf}
.synaps-spot{position:relative;z-index:1;width:32px;height:32px;border:1px solid rgba(242,247,241,.22);border-radius:999px;background:#10251f;color:#f2f7f1;margin:0;padding:0;transform:translate(-50%,-50%)}
.synaps-spot span{display:grid;place-items:center;width:100%;height:100%;font-size:12px;font-weight:750}.synaps-spot--social{background:#1c5f4a}.synaps-spot--trash{background:#594b21;color:#ffe6a6}
.synaps-spots{position:absolute;z-index:2;left:14px;right:14px;bottom:calc(env(safe-area-inset-bottom,0px) + 62px);padding:10px 0 0;background:linear-gradient(to top,rgba(8,17,15,.95),rgba(8,17,15,.72),rgba(8,17,15,0));pointer-events:none}
.synaps-spots header{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:8px}.synaps-spots header span{color:#aabbb4;font-size:12px}.synaps-spots ol{display:flex;gap:8px;overflow:auto;margin:0;padding:0 0 2px;list-style:none;pointer-events:auto}.synaps-spots__item{min-width:190px;max-width:230px;border:1px solid rgba(242,247,241,.14);border-radius:18px;padding:10px;background:rgba(8,17,15,.86)}.synaps-spots__item strong{display:block}.synaps-spots__item span{display:inline-flex;margin-top:5px;color:#aabbb4;font-size:12px}.synaps-spots__item p{margin:7px 0 0;color:#d7e2dd;font-size:13px}.synaps-spots--empty{max-width:310px}.synaps-spots--empty p{margin:7px 0 0;color:#aabbb4}
.synaps-spot-detail{position:relative;z-index:2;margin-top:10px;max-width:340px;border:1px solid rgba(242,247,241,.14);border-radius:20px;padding:12px;background:rgba(8,17,15,.82)}.synaps-spot-detail h2{margin:0;font-size:17px}.synaps-spot-detail p{margin:6px 0 0;color:#d7e2dd}.synaps-spot-detail__options{display:flex;gap:8px;overflow:auto;margin:10px 0 0;padding:0;list-style:none}.synaps-spot-detail__options li{white-space:nowrap;border-radius:999px;padding:7px 10px;background:#1c5f4a;color:#f2f7f1}.synaps-spot-detail__level{display:inline-flex;margin-top:8px;color:#aabbb4;font-size:12px}
.synaps-map__fallback{position:absolute;inset:0;display:grid;place-content:center;text-align:center;padding:24px;background:#08110f}.synaps-map__fallback h1{font-size:22px;margin:0 0 8px}.synaps-map__fallback p{color:#aabbb4;margin:0;max-width:310px}
@keyframes synaps-beam-pulse{0%,100%{opacity:.45;transform:translateX(-50%) scaleY(.94)}50%{opacity:1;transform:translateX(-50%) scaleY(1)}}
`;

function renderSpotDetails(spot: SafeSpotDetailsViewModel | null): string {
  if (!spot) {
    return "";
  }

  const options = spot.mvpOptions.length > 0
    ? `<ul class="synaps-spot-detail__options">${spot.mvpOptions.map((option) => `<li>${escapeHtml(option)}</li>`).join("")}</ul>`
    : "";

  return `<section class="synaps-spot-detail synaps-spot-detail--${spot.kind}" data-testid="spot-details"><h2>${escapeHtml(spot.name)}</h2><p>${escapeHtml(spot.description)}</p><span class="synaps-spot-detail__level">${spot.detailLevel === "nearby" ? "Nearby options available" : "Move closer to see spot options"}</span>${options}</section>`;
}

function toSafeMarkerViewModel(marker: MapCharacterMarkerInput): readonly SafeMapMarkerViewModel[] {
  if (!marker.display_location || !Number.isFinite(marker.display_location.lat) || !Number.isFinite(marker.display_location.lon)) {
    return [];
  }

  return [{
    markerId: marker.marker_id,
    characterId: marker.character_id,
    lat: marker.display_location.lat,
    lon: marker.display_location.lon,
    beamColor: marker.beam?.inner_point_color ?? "bot",
    statusText: marker.status_preview?.text?.trim() || "Nearby character",
    precisionMeters: Math.max(50, marker.display_precision_meters ?? 50)
  }];
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
