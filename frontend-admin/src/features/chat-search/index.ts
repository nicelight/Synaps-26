export type AdminChatSearchConversationType = "glade" | "whisper" | "district" | "congress";
export type AdminChatSearchReasonCode = "safety_investigation" | "user_support" | "abuse_prevention" | "legal_request" | "system_debug";

export interface AdminChatSearchQuery {
  readonly reason_code: AdminChatSearchReasonCode;
  readonly q: string;
  readonly chat_type?: AdminChatSearchConversationType | readonly AdminChatSearchConversationType[];
  readonly from?: string;
  readonly to?: string;
}

export const adminChatSearchRoutes = {
  search: "/api/v1/admin/chat-search"
} as const;

export function createAdminChatSearchSummary(input: { readonly query: AdminChatSearchQuery; readonly matchCount: number; readonly contextCount: number }): string {
  const chatTypes = Array.isArray(input.query.chat_type) ? input.query.chat_type.join(",") : input.query.chat_type ?? "all";
  return `${input.query.reason_code}:${chatTypes}:matches=${input.matchCount}:context=${input.contextCount}`;
}
