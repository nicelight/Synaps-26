export interface AuditEventDraft {
  readonly auditType: string;
  readonly actorAccountId: string;
  readonly actorCharacterId: string | null;
  readonly targetRef: string;
  readonly payload: Record<string, unknown>;
  readonly occurredAt: string;
}

export interface AuditEventRecord {
  readonly id: string;
  readonly actorAccountId: string;
  readonly actorCharacterId: string | null;
  readonly action: string;
  readonly reasonCode: string | null;
  readonly targetRef: string;
  readonly metadata: Record<string, unknown>;
  readonly createdAt: Date;
}

export interface AuditEventStore {
  readonly append: (draft: AuditEventDraft, options?: { readonly id?: string; readonly createdAt?: Date }) => AuditEventRecord | Promise<AuditEventRecord>;
  readonly appendMany: (drafts: readonly AuditEventDraft[]) => readonly AuditEventRecord[] | Promise<readonly AuditEventRecord[]>;
}

export interface AuditSqlExecutor {
  readonly query: (sql: string, params: readonly unknown[]) => Promise<unknown>;
}

export class AuditEventStoreError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = "AuditEventStoreError";
  }
}

const forbiddenMetadataKeys = new Set([
  "q",
  "query",
  "query_text",
  "query_hash",
  "body",
  "message_body",
  "preview_text",
  "text_excerpt",
  "media_url",
  "media_body",
  "verified_location",
  "telegramInitData",
  "initData",
  "sessionToken",
  "accessToken",
  "refreshToken",
  "bot_token",
  "webhook_secret"
]);

export function createInMemoryAuditEventStore(initialRecords: readonly AuditEventRecord[] = []): AuditEventStore & { readonly list: () => readonly AuditEventRecord[] } {
  const records = new Map<string, AuditEventRecord>();
  for (const record of initialRecords) {
    records.set(record.id, record);
  }

  return {
    append: (draft, options) => {
      const record = normalizeAuditDraft(draft, options);
      if (records.has(record.id)) {
        throw new AuditEventStoreError("AUDIT_EVENT_ID_DUPLICATE", "Audit event id must be unique.");
      }
      records.set(record.id, record);
      return record;
    },
    appendMany: (drafts) => drafts.map((draft) => {
      const record = normalizeAuditDraft(draft);
      if (records.has(record.id)) {
        throw new AuditEventStoreError("AUDIT_EVENT_ID_DUPLICATE", "Audit event id must be unique.");
      }
      records.set(record.id, record);
      return record;
    }),
    list: () => [...records.values()].sort((left, right) => left.createdAt.getTime() - right.createdAt.getTime() || left.id.localeCompare(right.id))
  };
}

export function createPostgresAuditEventStore(executor: AuditSqlExecutor): AuditEventStore {
  return {
    append: async (draft, options) => {
      const record = normalizeAuditDraft(draft, { ...options, id: options?.id ?? globalThis.crypto.randomUUID() });
      await executor.query(
        `INSERT INTO audit_events (id, actor_account_id, actor_character_id, action, reason_code, target_ref, metadata, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8)`,
        [record.id, record.actorAccountId, record.actorCharacterId, record.action, record.reasonCode, record.targetRef, JSON.stringify(record.metadata), record.createdAt.toISOString()]
      );
      return record;
    },
    appendMany: async (drafts) => {
      const records: AuditEventRecord[] = [];
      for (const draft of drafts) {
        records.push(await thisAppend(executor, draft));
      }
      return records;
    }
  };
}

export async function commitAuditDrafts<TDraft extends AuditEventDraft>(input: {
  readonly drafts: readonly TDraft[];
  readonly auditStore?: AuditEventStore | null;
  readonly commitAuditEvents?: ((drafts: readonly TDraft[]) => void | Promise<void>) | null;
}): Promise<readonly AuditEventRecord[]> {
  if (input.drafts.length === 0) {
    return [];
  }
  if (input.auditStore) {
    return await input.auditStore.appendMany(input.drafts);
  }
  if (input.commitAuditEvents) {
    await input.commitAuditEvents(input.drafts);
    return [];
  }
  throw new AuditEventStoreError("AUDIT_STORE_REQUIRED", "Audit event store is required for audited content access.");
}

function normalizeAuditDraft(draft: AuditEventDraft, options?: { readonly id?: string; readonly createdAt?: Date }): AuditEventRecord {
  validateDraft(draft);
  assertAuditMetadataSafe(draft.payload);
  const createdAt = options?.createdAt ?? new Date(draft.occurredAt);
  if (!Number.isFinite(createdAt.getTime())) {
    throw new AuditEventStoreError("AUDIT_CREATED_AT_INVALID", "Audit event timestamp is invalid.");
  }
  return {
    id: options?.id ?? `audit_${globalThis.crypto.randomUUID().replaceAll("-", "")}`,
    actorAccountId: draft.actorAccountId,
    actorCharacterId: draft.actorCharacterId ?? null,
    action: draft.auditType,
    reasonCode: typeof draft.payload.reason_code === "string" ? draft.payload.reason_code : null,
    targetRef: draft.targetRef,
    metadata: { ...draft.payload },
    createdAt
  };
}

async function thisAppend(executor: AuditSqlExecutor, draft: AuditEventDraft): Promise<AuditEventRecord> {
  const record = normalizeAuditDraft(draft, { id: globalThis.crypto.randomUUID() });
  await executor.query(
    `INSERT INTO audit_events (id, actor_account_id, actor_character_id, action, reason_code, target_ref, metadata, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8)`,
    [record.id, record.actorAccountId, record.actorCharacterId, record.action, record.reasonCode, record.targetRef, JSON.stringify(record.metadata), record.createdAt.toISOString()]
  );
  return record;
}

function validateDraft(draft: AuditEventDraft): void {
  if (!draft.auditType.trim() || !draft.actorAccountId.trim() || !draft.targetRef.trim()) {
    throw new AuditEventStoreError("AUDIT_DRAFT_INVALID", "Audit event draft must include actor, action and target.");
  }
}

export function assertAuditMetadataSafe(value: unknown, path = "metadata"): void {
  if (Array.isArray(value)) {
    value.forEach((item, index) => assertAuditMetadataSafe(item, `${path}[${index}]`));
    return;
  }
  if (!value || typeof value !== "object") {
    return;
  }
  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    if (forbiddenMetadataKeys.has(key)) {
      throw new AuditEventStoreError("AUDIT_METADATA_FORBIDDEN_FIELD", `Audit metadata contains forbidden field at ${path}.${key}.`);
    }
    assertAuditMetadataSafe(child, `${path}.${key}`);
  }
}
