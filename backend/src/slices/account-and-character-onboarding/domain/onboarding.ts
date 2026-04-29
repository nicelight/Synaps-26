export type CharacterGender = "male" | "female" | "bot";
export type CharacterSkillSet = "wanderer";
export type SkillSetChoiceState = "provisional";

export interface AccountRecord {
  readonly id: string;
  readonly telegramUserId: string;
  readonly createdAt: Date;
}

export interface CharacterRecord {
  readonly id: string;
  readonly accountId: string;
  readonly nickname: string;
  readonly gender: CharacterGender;
  readonly avatarUrl: string;
  readonly geoConsentGranted: boolean;
  readonly startingStatusRef: string | null;
  readonly onboardingCompleted: boolean;
  readonly nicknameLockedAfter: Date;
  readonly genderLockedAfter: Date;
  readonly createdAt: Date;
}

export interface CharacterSkillStateRecord {
  readonly characterId: string;
  readonly mainSkillSet: CharacterSkillSet;
  readonly currentSkillSet: CharacterSkillSet;
  readonly skillSetChoiceState: SkillSetChoiceState;
}

export interface NewCharacterProfileInput {
  readonly accountId: string;
  readonly characterId: string;
  readonly telegramUsername?: string | null;
  readonly nickname?: string | null;
  readonly gender: CharacterGender;
  readonly uploadedAvatarUrl?: string | null;
  readonly geoConsentGranted: boolean;
  readonly startingStatusRef?: string | null;
  readonly actorCanSetSystemGender?: boolean;
  readonly now: Date;
}

export interface OnboardingState {
  readonly completed: boolean;
  readonly missingFields: readonly OnboardingRequiredField[];
}

export type OnboardingRequiredField = "gender" | "geo_consent" | "starting_status";

export class OnboardingDomainError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = "OnboardingDomainError";
  }
}

const editableWindowMs = 24 * 60 * 60 * 1000;
const unsafeNicknamePatterns = [
  /<[^>]+>/,
  /(?:^|\s)(?:select|insert|update|delete|drop|alter)\s/i,
  /`/,
  /\*\*[^*]+\*\*/,
  /__[^_]+__/,
  /^#{1,6}\s/,
  /!?\[[^\]]+\]\([^)]+\)/,
  /[{};$]/,
  /(?:\.\.\/|\.\.\\|\/|\\)/,
  /https?:\/\//i
];

export function createInitialCharacterProfile(input: NewCharacterProfileInput): {
  readonly character: CharacterRecord;
  readonly skillState: CharacterSkillStateRecord;
} {
  assertGenderAllowed(input.gender, input.actorCanSetSystemGender === true);
  const nickname = normalizeNickname(input.nickname ?? input.telegramUsername ?? fallbackNickname(input.accountId));
  const startingStatusRef = normalizeRequiredRef(input.startingStatusRef);
  const createdAt = new Date(input.now.getTime());
  const lockAt = new Date(createdAt.getTime() + editableWindowMs);
  const onboardingState = evaluateOnboardingState({
    gender: input.gender,
    geoConsentGranted: input.geoConsentGranted,
    startingStatusRef
  });

  return {
    character: {
      id: input.characterId,
      accountId: input.accountId,
      nickname,
      gender: input.gender,
      avatarUrl: input.uploadedAvatarUrl?.trim() || presetAvatarForGender(input.gender),
      geoConsentGranted: input.geoConsentGranted,
      startingStatusRef,
      onboardingCompleted: onboardingState.completed,
      nicknameLockedAfter: lockAt,
      genderLockedAfter: lockAt,
      createdAt
    },
    skillState: {
      characterId: input.characterId,
      mainSkillSet: "wanderer",
      currentSkillSet: "wanderer",
      skillSetChoiceState: "provisional"
    }
  };
}

export function evaluateOnboardingState(input: {
  readonly gender?: CharacterGender | null;
  readonly geoConsentGranted?: boolean;
  readonly startingStatusRef?: string | null;
}): OnboardingState {
  const missingFields: OnboardingRequiredField[] = [];
  if (!input.gender) {
    missingFields.push("gender");
  }
  if (input.geoConsentGranted !== true) {
    missingFields.push("geo_consent");
  }
  if (!normalizeRequiredRef(input.startingStatusRef)) {
    missingFields.push("starting_status");
  }
  return { completed: missingFields.length === 0, missingFields };
}

export function assertProfileFieldEditable(createdAt: Date, now: Date): void {
  if (now.getTime() - createdAt.getTime() > editableWindowMs) {
    throw new OnboardingDomainError("PROFILE_FIELD_LOCKED", "Nickname and gender are editable only during the first day.");
  }
}

export function assertGenderAllowed(gender: CharacterGender, actorCanSetSystemGender: boolean): void {
  if (gender === "bot" && !actorCanSetSystemGender) {
    throw new OnboardingDomainError("GENDER_ADMIN_ONLY", "Special gender is admin/system only.");
  }
}

export function normalizeNickname(value: string): string {
  const nickname = value.trim().replaceAll(/\s+/g, " ");
  if (nickname.length < 2 || nickname.length > 32) {
    throw new OnboardingDomainError("NICKNAME_INVALID", "Nickname length must be between 2 and 32 characters.");
  }
  if (unsafeNicknamePatterns.some((pattern) => pattern.test(nickname))) {
    throw new OnboardingDomainError("NICKNAME_UNSAFE", "Nickname must not look like code, paths, HTML, SQL or markdown.");
  }
  return nickname;
}

export function presetAvatarForGender(gender: CharacterGender): string {
  return `preset:${gender}:wanderer`;
}

function fallbackNickname(accountId: string): string {
  const suffix = accountId.replaceAll(/[^a-zA-Z0-9]/g, "").slice(-6) || "user";
  return `wanderer-${suffix}`;
}

function normalizeRequiredRef(value?: string | null): string | null {
  const normalized = value?.trim();
  return normalized ? normalized : null;
}
