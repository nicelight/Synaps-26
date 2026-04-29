export interface CharacterPresenceSettings {
  readonly activeLocationIntervalSeconds: ActiveLocationIntervalSeconds;
  readonly backgroundLocationTargetSeconds: 300;
  readonly offlineMarkerVisibilityMinutes: number;
}

export type ActiveLocationIntervalSeconds = 3 | 5 | 10 | 15;

export interface CharacterPresenceSettingsInput {
  readonly activeLocationIntervalSeconds?: number | null;
  readonly offlineMarkerVisibilityMinutes?: number | null;
}

export class PresenceSettingsDomainError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = "PresenceSettingsDomainError";
  }
}

export const activeLocationIntervalOptions = [3, 5, 10, 15] as const;
export const defaultCharacterPresenceSettings: CharacterPresenceSettings = {
  activeLocationIntervalSeconds: 10,
  backgroundLocationTargetSeconds: 300,
  offlineMarkerVisibilityMinutes: 5
} as const;

export function createCharacterPresenceSettings(
  input: CharacterPresenceSettingsInput = {}
): CharacterPresenceSettings {
  return {
    activeLocationIntervalSeconds: normalizeActiveInterval(input.activeLocationIntervalSeconds),
    backgroundLocationTargetSeconds: 300,
    offlineMarkerVisibilityMinutes: normalizeOfflineMarkerVisibility(input.offlineMarkerVisibilityMinutes)
  };
}

export function updateCharacterPresenceSettings(
  current: CharacterPresenceSettings,
  input: CharacterPresenceSettingsInput
): CharacterPresenceSettings {
  return createCharacterPresenceSettings({
    activeLocationIntervalSeconds: input.activeLocationIntervalSeconds ?? current.activeLocationIntervalSeconds,
    offlineMarkerVisibilityMinutes: input.offlineMarkerVisibilityMinutes ?? current.offlineMarkerVisibilityMinutes
  });
}

function normalizeActiveInterval(value?: number | null): ActiveLocationIntervalSeconds {
  if (value == null) {
    return defaultCharacterPresenceSettings.activeLocationIntervalSeconds;
  }
  if (!activeLocationIntervalOptions.includes(value as ActiveLocationIntervalSeconds)) {
    throw new PresenceSettingsDomainError(
      "ACTIVE_LOCATION_INTERVAL_INVALID",
      "Active location interval must be one of 3, 5, 10 or 15 seconds."
    );
  }
  return value as ActiveLocationIntervalSeconds;
}

function normalizeOfflineMarkerVisibility(value?: number | null): number {
  if (value == null) {
    return defaultCharacterPresenceSettings.offlineMarkerVisibilityMinutes;
  }
  if (!Number.isInteger(value) || value < 5 || value > 60) {
    throw new PresenceSettingsDomainError(
      "OFFLINE_MARKER_VISIBILITY_INVALID",
      "Offline marker visibility must be an integer from 5 to 60 minutes."
    );
  }
  return value;
}
