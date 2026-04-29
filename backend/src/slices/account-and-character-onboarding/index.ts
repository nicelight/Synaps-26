export {
  assertGenderAllowed,
  assertProfileFieldEditable,
  createInitialCharacterProfile,
  evaluateOnboardingState,
  normalizeNickname,
  OnboardingDomainError,
  presetAvatarForGender,
  type AccountRecord,
  type CharacterGender,
  type CharacterRecord,
  type CharacterSkillStateRecord,
  type OnboardingRequiredField,
  type OnboardingState
} from "./domain/onboarding.js";

export {
  createAccountCharacterOnboarding,
  createInMemoryAccountCharacterIdempotencyStore,
  type CreateAccountCharacterCommand,
  type CreateAccountCharacterIdempotencyEntry,
  type CreateAccountCharacterIdempotencyStore,
  type CreateAccountCharacterResult,
  type OperationLogDraft,
  type OutboxEventDraft
} from "./application/create-account-character.js";

export {
  extractAuthSessionFromRequest,
  handleLogoutRequest,
  handleTelegramAuthRequest,
  telegramAuthRoute,
  telegramLogoutRoute,
  type AuthSessionResponse,
  type ErrorEnvelope as AuthTelegramErrorEnvelope,
  type LogoutRequest,
  type SessionExtractionRequest,
  type TelegramAccountSessionTarget,
  type TelegramAuthDependencies,
  type TelegramAuthHandlerResult,
  type TelegramAuthHttpRequest,
  type TelegramAuthRequestBody
} from "./presentation/auth-telegram.js";
