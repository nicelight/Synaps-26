import { platformBaselineMigration } from "./0001_platform_baseline.js";
import { accountCharacterOnboardingMigration } from "./0002_account_character_onboarding.js";
import { statusSelectionMigration } from "./0003_status_selection.js";
import { geoZonesAndSpotsMigration } from "./0004_geo_zones_and_spots.js";
import { districtChatMigration } from "./0005_district_chat.js";
import { localMinigameFoundationMigration } from "./0006_local_minigame_foundation.js";
import { familyFoundationMigration } from "./0007_family_foundation.js";
import { familyGovernanceMigration } from "./0008_family_governance.js";
import { congressChatMigration } from "./0009_congress_chat.js";
import { moderationAndSafetyMigration } from "./0010_moderation_and_safety.js";
import { platformAuditEventsMigration } from "./0011_platform_audit_events.js";
import { platformDurableRuntimeStoresMigration } from "./0012_platform_durable_runtime_stores.js";
import type { SqlMigration } from "./types.js";

export const migrations: readonly SqlMigration[] = [
  platformBaselineMigration,
  accountCharacterOnboardingMigration,
  statusSelectionMigration,
  geoZonesAndSpotsMigration,
  districtChatMigration,
  localMinigameFoundationMigration,
  familyFoundationMigration,
  familyGovernanceMigration,
  congressChatMigration,
  moderationAndSafetyMigration,
  platformAuditEventsMigration,
  platformDurableRuntimeStoresMigration
] as const;

export type { SqlMigration } from "./types.js";
