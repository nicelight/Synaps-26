import { createMapScreenState, mapScreenCss, renderMapScreenHtml, type MapScreenState } from "./features/map/index.js";

export const miniAppShell = {
  contour: "telegram-mini-app",
  primaryScreen: "map",
  sourceOfTruth: "REQ-001"
} as const;

export type BrowserShellRoot = Pick<HTMLElement, "innerHTML">;

export interface MiniAppBrowserShellOptions {
  readonly viewportWidth?: number;
  readonly viewportHeight?: number;
}

export interface MiniAppBrowserShellResult {
  readonly state: MapScreenState;
  readonly html: string;
}

let miniAppAutoMounted = false;

export function describeMiniAppShell(): string {
  return `${miniAppShell.contour}:${miniAppShell.primaryScreen}`;
}

export function renderMiniAppBrowserShell(options: MiniAppBrowserShellOptions = {}): MiniAppBrowserShellResult {
  const state = createMapScreenState({
    viewportWidth: options.viewportWidth ?? 390,
    viewportHeight: options.viewportHeight ?? 740,
    characters: [
      {
        marker_id: "demo-marker-1",
        character_id: "demo-character-1",
        display_location: { lat: 55.751, lon: 37.617 },
        display_precision_meters: 50,
        beam: { inner_point_color: "female" },
        status_preview: { text: "ищу компанию во дворе" }
      },
      {
        marker_id: "demo-marker-2",
        character_id: "demo-character-2",
        display_location: { lat: 55.752, lon: 37.619 },
        display_precision_meters: 80,
        beam: { inner_point_color: "male" },
        status_preview: { text: "прогулка и кофе" }
      }
    ],
    spots: [
      {
        spot_id: "demo-social-spot",
        kind: "social",
        name: "Лавочка у сквера",
        description: "Место для первого контакта рядом с районом.",
        center: { lat: 55.7515, lon: 37.618 },
        radius_meters: 20
      }
    ],
    selectedSpotDetails: {
      spot: {
        spot_id: "demo-social-spot",
        kind: "social",
        name: "Лавочка у сквера",
        description: "Demo onboarding: карта первая, точные действия проверяет backend.",
        detail_level: "nearby",
        mvp_options: ["Открыть районку", "Посмотреть рядом"]
      }
    }
  });

  return {
    state,
    html: `<style>${mapScreenCss}${browserShellCss}</style>${renderMapScreenHtml(state)}`
  };
}

export function mountMiniAppBrowserShell(root: BrowserShellRoot, options: MiniAppBrowserShellOptions = {}): MiniAppBrowserShellResult {
  const result = renderMiniAppBrowserShell(options);
  root.innerHTML = "";
  root.innerHTML = result.html;
  return result;
}

function mountMiniAppBrowserShellFromDocument(): void {
  if (miniAppAutoMounted || typeof document === "undefined") {
    return;
  }
  const root = document.getElementById("app");
  if (!root) {
    return;
  }
  miniAppAutoMounted = true;
  mountMiniAppBrowserShell(root, {
    viewportWidth: window.innerWidth,
    viewportHeight: window.innerHeight
  });
}

const browserShellCss = `
html,body,#app{margin:0;min-height:100%;background:#08110f}
#app{min-height:100svh}
*{box-sizing:border-box}
`;

mountMiniAppBrowserShellFromDocument();

export * from "./features/map/index.js";
export * from "./features/geo-zones-and-spots/index.js";
export * from "./features/onboarding/index.js";
export * from "./features/status/index.js";
export * from "./features/district-chat/index.js";
export * from "./features/mini-games/index.js";
export * from "./features/moderation/index.js";
export * from "./platform/map/index.js";
export * from "./platform/realtime/index.js";
