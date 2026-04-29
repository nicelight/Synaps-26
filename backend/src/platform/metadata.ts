export const platformCapabilities = [
  "auth",
  "rbac",
  "http",
  "errors",
  "idempotency",
  "audit",
  "outbox",
  "realtime-sse",
  "geo",
  "config",
  "telemetry"
] as const;

export type PlatformCapability = (typeof platformCapabilities)[number];
