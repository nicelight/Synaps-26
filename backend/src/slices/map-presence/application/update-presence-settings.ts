import {
  createCharacterPresenceSettings,
  updateCharacterPresenceSettings,
  type CharacterPresenceSettings,
  type CharacterPresenceSettingsInput
} from "../domain/presence-settings.js";

export interface UpdatePresenceSettingsCommand extends CharacterPresenceSettingsInput {
  readonly characterId: string;
  readonly current?: CharacterPresenceSettings | null;
}

export interface UpdatePresenceSettingsResult {
  readonly characterId: string;
  readonly settings: CharacterPresenceSettings;
}

export function updatePresenceSettings(command: UpdatePresenceSettingsCommand): UpdatePresenceSettingsResult {
  const settings = command.current
    ? updateCharacterPresenceSettings(command.current, command)
    : createCharacterPresenceSettings(command);
  return { characterId: command.characterId, settings };
}
