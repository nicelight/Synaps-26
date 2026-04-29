import {
  assertWhisperStartAllowed,
  createWhisperChatSummary,
  decideWhisperStart,
  type WhisperChatSummary
} from "../domain/whisper-rules.js";
import type { GladeLocationEvidence } from "../../glade-chat/domain/glade-visibility.js";

export interface WhisperParticipantActivityRepository {
  readonly findActiveWhisperByParticipant: (characterId: string) => WhisperChatSummary | null | Promise<WhisperChatSummary | null>;
  readonly isParticipatingInPublicGladeChat: (characterId: string) => boolean | Promise<boolean>;
}

export interface StartWhisperResult {
  readonly whisper: WhisperChatSummary;
  readonly distanceMeters: number;
}

export class StartWhisperApplicationError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = "StartWhisperApplicationError";
  }
}

export async function startWhisper(input: {
  readonly whisperId: string;
  readonly requesterCharacterId: string;
  readonly targetCharacterId: string;
  readonly requesterLocationEvidence: GladeLocationEvidence;
  readonly targetLocationEvidence: GladeLocationEvidence;
  readonly repository: WhisperParticipantActivityRepository;
}): Promise<StartWhisperResult> {
  const [requesterActiveWhisper, targetActiveWhisper, requesterInPublicGladeChat, targetInPublicGladeChat] = await Promise.all([
    input.repository.findActiveWhisperByParticipant(input.requesterCharacterId),
    input.repository.findActiveWhisperByParticipant(input.targetCharacterId),
    input.repository.isParticipatingInPublicGladeChat(input.requesterCharacterId),
    input.repository.isParticipatingInPublicGladeChat(input.targetCharacterId)
  ]);

  const decision = decideWhisperStart({
    requesterCharacterId: input.requesterCharacterId,
    targetCharacterId: input.targetCharacterId,
    requesterLocationEvidence: input.requesterLocationEvidence,
    targetLocationEvidence: input.targetLocationEvidence,
    requesterHasActiveWhisper: requesterActiveWhisper !== null,
    targetHasActiveWhisper: targetActiveWhisper !== null,
    requesterInPublicGladeChat,
    targetInPublicGladeChat
  });
  assertWhisperStartAllowed(decision);

  if (decision.distanceMeters === null) {
    throw new StartWhisperApplicationError("WHISPER_DISTANCE_UNAVAILABLE", "Whisper distance evidence is unavailable.");
  }

  return {
    whisper: createWhisperChatSummary({
      whisperId: input.whisperId,
      requesterCharacterId: input.requesterCharacterId,
      targetCharacterId: input.targetCharacterId
    }),
    distanceMeters: decision.distanceMeters
  };
}
