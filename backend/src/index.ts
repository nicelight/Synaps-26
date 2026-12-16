export { databaseRoots } from "./db/metadata.js";
export { migrationSqlPlan, orderedMigrations, runMigrationInTransaction, runMigrations } from "./db/migrator.js";
export { migrations } from "./db/migrations/index.js";
export { postgisAvailabilitySql } from "./db/postgis.js";
export { parseDatabaseConfig, redactDatabaseUrl } from "./platform/config/database.js";
export { parseTelegramWebhookConfig, type TelegramWebhookConfig } from "./platform/config/telegram.js";
export { platformCapabilities } from "./platform/metadata.js";
export * from "./platform/auth/index.js";
export {
  assertAuditMetadataSafe,
  commitAuditDrafts,
  createInMemoryAuditEventStore,
  createPostgresAuditEventStore,
  AuditEventStoreError,
  type AuditEventDraft as PlatformAuditEventDraft,
  type AuditEventRecord,
  type AuditEventStore,
  type AuditSqlExecutor
} from "./platform/audit/index.js";
export * from "./platform/rbac/index.js";
export * from "./platform/realtime-sse/index.js";
export {
  assertForbiddenFieldsAbsent,
  assertOutboxEventDraftMatchesContract,
  assertPayloadAllowlist,
  createEventPayloadContractRegistry,
  createInMemoryOutboxEventStore,
  createPostgresOutboxEventStore,
  OutboxEventContractError,
  PostgresOutboxEventStore,
  type DurableOutboxEventStore,
  type EventPayloadContract,
  type EventPayloadContractRegistry,
  type OutboxEventDraft,
  type OutboxEventRecord,
  type OutboxSqlExecutor,
  type OutboxEventPayload
} from "./platform/outbox/index.js";
export * from "./slices/account-and-character-onboarding/index.js";
export * from "./slices/admin-geo-and-roles/index.js";
export * from "./slices/congress-chat/index.js";
export * from "./slices/district-chat/index.js";
export * from "./slices/geo-zones-and-spots/index.js";
export * from "./slices/family-foundation/index.js";
export * from "./slices/family-governance/index.js";
export * from "./slices/friendship/index.js";
export * from "./slices/glade-chat/index.js";
export * from "./slices/local-minigame-foundation/index.js";
export * from "./slices/map-presence/index.js";
export * from "./slices/moderation-and-safety/index.js";
export * from "./slices/status-selection/index.js";
export * from "./slices/telegram-notifications/index.js";
export * from "./slices/whisper-chat/index.js";
export { mvpSlices, sliceLayerNames } from "./slices/metadata.js";

export const backendSkeleton = {
  architecture: "modular-layered-monolith",
  sourceOfTruth: "doc/ARCHITECTURE.md"
} as const;
