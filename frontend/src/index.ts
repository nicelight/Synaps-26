export const miniAppShell = {
  contour: "telegram-mini-app",
  primaryScreen: "map",
  sourceOfTruth: "REQ-001"
} as const;

export function describeMiniAppShell(): string {
  return `${miniAppShell.contour}:${miniAppShell.primaryScreen}`;
}

export * from "./features/map/index.js";
export * from "./features/geo-zones-and-spots/index.js";
export * from "./features/onboarding/index.js";
export * from "./features/status/index.js";
export * from "./features/district-chat/index.js";
export * from "./features/mini-games/index.js";
export * from "./features/moderation/index.js";
export * from "./platform/map/index.js";
export * from "./platform/realtime/index.js";
