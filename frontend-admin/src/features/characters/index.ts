export type AdminCharacterGender = "male" | "female" | "bot";

export interface AdminCharacterMutationMeta {
  readonly operation_id: string;
}

export interface AdminUpdateCharacterGenderRequest extends AdminCharacterMutationMeta {
  readonly gender: AdminCharacterGender;
}

export interface AdminSetCharacterEnlightenedRequest extends AdminCharacterMutationMeta {
  readonly enlightened: boolean;
}

export const adminCharacterRoutes = {
  updateGender: "/api/v1/admin/characters/{character_id}/gender",
  setEnlightened: "/api/v1/admin/characters/{character_id}/enlightened"
} as const;

export function createAdminCharacterActionLabels(input: { readonly nickname: string; readonly gender: AdminCharacterGender; readonly enlightened: boolean }): readonly string[] {
  return [
    `${input.nickname}: gender=${input.gender}`,
    `${input.nickname}: enlightened=${input.enlightened ? "yes" : "no"}`
  ];
}
