export const adminAppShell = {
  contour: "web-admin",
  primaryUse: "operations-and-geo-admin",
  sourceOfTruth: "doc/ARCHITECTURE.md"
} as const;

export function describeAdminAppShell(): string {
  return `${adminAppShell.contour}:${adminAppShell.primaryUse}`;
}

export * from "./features/characters/index.js";
export * from "./features/chat-search/index.js";
export * from "./features/geo/index.js";
