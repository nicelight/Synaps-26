export type AccountRole = "user" | "moderator" | "geo_admin" | "role_admin" | "admin" | "super_admin";

export type Permission =
  | "moderation.report.review"
  | "moderation.case.grant"
  | "admin.geo.read"
  | "admin.geo.mutate"
  | "admin.chat.search"
  | "admin.character.mutate"
  | "admin.role.update"
  | "admin.break_glass";

export interface SessionRbacContext {
  readonly accountId: string;
  readonly characterId?: string | null;
  readonly roles: readonly AccountRole[];
}

export class RbacError extends Error {
  constructor(readonly code: "AUTH_REQUIRED" | "MODERATOR_ONLY" | "ADMIN_ONLY", message: string) {
    super(message);
    this.name = "RbacError";
  }
}

export function hasPermission(context: SessionRbacContext | null | undefined, permission: Permission): boolean {
  if (!context?.accountId) {
    return false;
  }
  const roles = new Set(context.roles.length > 0 ? context.roles : ["user"]);
  if (roles.has("super_admin")) {
    return true;
  }
  if (permission === "moderation.report.review" || permission === "moderation.case.grant") {
    return roles.has("moderator") || roles.has("admin");
  }
  if (permission === "admin.role.update") {
    return roles.has("role_admin") || roles.has("admin");
  }
  if (permission === "admin.geo.read") {
    return roles.has("moderator") || roles.has("geo_admin") || roles.has("admin");
  }
  if (permission === "admin.geo.mutate") {
    return roles.has("geo_admin") || roles.has("admin");
  }
  if (permission === "admin.chat.search") {
    return roles.has("admin");
  }
  if (permission === "admin.character.mutate") {
    return roles.has("admin");
  }
  if (permission === "admin.break_glass") {
    return false;
  }
  return false;
}

export function requirePermission(context: SessionRbacContext | null | undefined, permission: Permission): void {
  if (!context?.accountId) {
    throw new RbacError("AUTH_REQUIRED", "Authenticated session is required.");
  }
  if (!hasPermission(context, permission)) {
    throw new RbacError(permission.startsWith("admin.") ? "ADMIN_ONLY" : "MODERATOR_ONLY", "Insufficient role for this operation.");
  }
}
