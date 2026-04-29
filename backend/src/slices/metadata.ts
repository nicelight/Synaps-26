export const sliceLayerNames = ["presentation", "application", "domain", "infrastructure"] as const;

export type SliceLayerName = (typeof sliceLayerNames)[number];

export interface SliceMetadata {
  readonly name: string;
  readonly primaryContour: "user" | "admin" | "moderator" | "telegram-webhook" | "platform";
  readonly layers: readonly SliceLayerName[];
}

export const mvpSlices = [
  { name: "account-and-character-onboarding", primaryContour: "user", layers: sliceLayerNames },
  { name: "status-selection", primaryContour: "user", layers: sliceLayerNames },
  { name: "map-presence", primaryContour: "user", layers: sliceLayerNames },
  { name: "geo-zones-and-spots", primaryContour: "user", layers: sliceLayerNames },
  { name: "glade-chat", primaryContour: "user", layers: sliceLayerNames },
  { name: "whisper-chat", primaryContour: "user", layers: sliceLayerNames },
  { name: "district-chat", primaryContour: "user", layers: sliceLayerNames },
  { name: "friendship", primaryContour: "user", layers: sliceLayerNames },
  { name: "family-foundation", primaryContour: "user", layers: sliceLayerNames },
  { name: "family-governance", primaryContour: "user", layers: sliceLayerNames },
  { name: "congress-chat", primaryContour: "user", layers: sliceLayerNames },
  { name: "moderation-and-safety", primaryContour: "moderator", layers: sliceLayerNames },
  { name: "admin-geo-and-roles", primaryContour: "admin", layers: sliceLayerNames },
  { name: "local-minigame-foundation", primaryContour: "user", layers: sliceLayerNames },
  { name: "telegram-notifications", primaryContour: "telegram-webhook", layers: sliceLayerNames }
] as const satisfies readonly SliceMetadata[];
