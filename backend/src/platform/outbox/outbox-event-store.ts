import { OutboxEventContractError, type EventPayloadContract, type OutboxEventDraft } from "./event-payload-contract.js";

export type OutboxEventStatus = "pending" | "published" | "failed";

export interface OutboxEventRecord {
  readonly id: string;
  readonly draft: OutboxEventDraft;
  readonly status: OutboxEventStatus;
  readonly createdAt: Date;
  readonly publishedAt?: Date;
  readonly failureReason?: string;
}

export interface OutboxEventStore {
  append(draft: OutboxEventDraft, options?: { readonly id?: string; readonly createdAt?: Date }): OutboxEventRecord;
  listPending(limit?: number): readonly OutboxEventRecord[];
  markPublished(id: string, publishedAt: Date): OutboxEventRecord;
  markFailed(id: string, failureReason: string): OutboxEventRecord;
  get(id: string): OutboxEventRecord | null;
}

export interface OutboxSqlExecutor {
  readonly query: (sql: string, params: readonly unknown[]) => Promise<unknown>;
}

export interface DurableOutboxEventStore {
  append(draft: OutboxEventDraft, options?: { readonly id?: string; readonly createdAt?: Date }): Promise<OutboxEventRecord>;
  listPending(limit?: number): Promise<readonly OutboxEventRecord[]>;
  markPublished(id: string, publishedAt: Date): Promise<OutboxEventRecord>;
  markFailed(id: string, failureReason: string): Promise<OutboxEventRecord>;
  get(id: string): Promise<OutboxEventRecord | null>;
}

export interface EventPayloadContractRegistry {
  resolve(eventType: string): EventPayloadContract | null;
}

export function createInMemoryOutboxEventStore(initialRecords: readonly OutboxEventRecord[] = []): OutboxEventStore {
  const records = new Map<string, OutboxEventRecord>();
  for (const record of initialRecords) {
    records.set(record.id, record);
  }

  return {
    append: (draft, options) => {
      const id = options?.id ?? `outbox_${globalThis.crypto.randomUUID().replaceAll("-", "")}`;
      if (records.has(id)) {
        throw new OutboxEventContractError("OUTBOX_EVENT_ID_DUPLICATE", "Outbox event id must be unique.");
      }
      const record: OutboxEventRecord = {
        id,
        draft,
        status: "pending",
        createdAt: options?.createdAt ?? new Date()
      };
      records.set(id, record);
      return record;
    },
    listPending: (limit = Number.POSITIVE_INFINITY) => [...records.values()]
      .filter((record) => record.status === "pending")
      .sort((left, right) => left.createdAt.getTime() - right.createdAt.getTime() || left.id.localeCompare(right.id))
      .slice(0, limit),
    markPublished: (id, publishedAt) => updateRecord(records, id, { status: "published", publishedAt, failureReason: undefined }),
    markFailed: (id, failureReason) => updateRecord(records, id, { status: "failed", failureReason, publishedAt: undefined }),
    get: (id) => records.get(id) ?? null
  };
}

export class PostgresOutboxEventStore implements DurableOutboxEventStore {
  constructor(private readonly executor: OutboxSqlExecutor) {}

  async append(draft: OutboxEventDraft, options?: { readonly id?: string; readonly createdAt?: Date }): Promise<OutboxEventRecord> {
    const record = createOutboxEventRecord(draft, options);
    await this.executor.query(
      `INSERT INTO outbox_events (id, event_type, aggregate_type, aggregate_id, payload, status, created_at, published_at, event_group, owning_slice, topic_key, producer_source, failure_reason)
       VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7, $8, $9, $10, $11, $12, $13)`,
      [
        record.id,
        record.draft.eventType,
        record.draft.eventGroup,
        record.draft.topicKey,
        JSON.stringify(record.draft.payload),
        record.status,
        record.createdAt.toISOString(),
        record.publishedAt?.toISOString() ?? null,
        record.draft.eventGroup,
        record.draft.owningSlice,
        record.draft.topicKey,
        record.draft.producerSource,
        record.failureReason ?? null
      ]
    );
    return record;
  }

  async listPending(limit = 100): Promise<readonly OutboxEventRecord[]> {
    const rows = await this.executor.query(
      `SELECT id, event_type, event_group, owning_slice, topic_key, producer_source, payload, status, created_at, published_at, failure_reason
       FROM outbox_events
       WHERE status = 'pending'
       ORDER BY created_at ASC, id ASC
       LIMIT $1`,
      [limit]
    );
    return mapOutboxRows(rows);
  }

  async markPublished(id: string, publishedAt: Date): Promise<OutboxEventRecord> {
    const rows = await this.executor.query(
      `UPDATE outbox_events
       SET status = 'published', published_at = $2, failure_reason = NULL
       WHERE id = $1
       RETURNING id, event_type, event_group, owning_slice, topic_key, producer_source, payload, status, created_at, published_at, failure_reason`,
      [id, publishedAt.toISOString()]
    );
    return requireOneOutboxRow(rows);
  }

  async markFailed(id: string, failureReason: string): Promise<OutboxEventRecord> {
    const rows = await this.executor.query(
      `UPDATE outbox_events
       SET status = 'failed', published_at = NULL, failure_reason = $2
       WHERE id = $1
       RETURNING id, event_type, event_group, owning_slice, topic_key, producer_source, payload, status, created_at, published_at, failure_reason`,
      [id, failureReason]
    );
    return requireOneOutboxRow(rows);
  }

  async get(id: string): Promise<OutboxEventRecord | null> {
    const rows = await this.executor.query(
      `SELECT id, event_type, event_group, owning_slice, topic_key, producer_source, payload, status, created_at, published_at, failure_reason
       FROM outbox_events
       WHERE id = $1`,
      [id]
    );
    return mapOutboxRows(rows)[0] ?? null;
  }
}

export function createPostgresOutboxEventStore(executor: OutboxSqlExecutor): DurableOutboxEventStore {
  return new PostgresOutboxEventStore(executor);
}

export function createEventPayloadContractRegistry(contracts: readonly EventPayloadContract[]): EventPayloadContractRegistry {
  const contractsByType = new Map<string, EventPayloadContract>();
  for (const contract of contracts) {
    if (contractsByType.has(contract.eventType)) {
      throw new OutboxEventContractError("EVENT_PAYLOAD_CONTRACT_DUPLICATE", "Event payload contract event_type must be unique.");
    }
    contractsByType.set(contract.eventType, contract);
  }
  return {
    resolve: (eventType) => contractsByType.get(eventType) ?? null
  };
}

function updateRecord(
  records: Map<string, OutboxEventRecord>,
  id: string,
  patch: Pick<OutboxEventRecord, "status"> & Partial<Pick<OutboxEventRecord, "publishedAt" | "failureReason">>
): OutboxEventRecord {
  const current = records.get(id);
  if (!current) {
    throw new OutboxEventContractError("OUTBOX_EVENT_NOT_FOUND", "Outbox event record was not found.");
  }
  const next: OutboxEventRecord = {
    id: current.id,
    draft: current.draft,
    createdAt: current.createdAt,
    status: patch.status,
    ...(patch.publishedAt === undefined ? {} : { publishedAt: patch.publishedAt }),
    ...(patch.failureReason === undefined ? {} : { failureReason: patch.failureReason })
  };
  records.set(id, next);
  return next;
}

function createOutboxEventRecord(draft: OutboxEventDraft, options?: { readonly id?: string; readonly createdAt?: Date }): OutboxEventRecord {
  return {
    id: options?.id ?? globalThis.crypto.randomUUID(),
    draft,
    status: "pending",
    createdAt: options?.createdAt ?? new Date()
  };
}

function mapOutboxRows(rows: unknown): OutboxEventRecord[] {
  if (!Array.isArray(rows)) {
    return [];
  }
  return rows.map((row) => {
    const record = row as Record<string, unknown>;
    const payload = typeof record.payload === "string" ? JSON.parse(record.payload) as Record<string, unknown> : record.payload as Record<string, unknown>;
    const status = record.status === "published" || record.status === "failed" ? record.status : "pending";
    return {
      id: String(record.id),
      draft: {
        eventType: String(record.event_type),
        owningSlice: String(record.owning_slice),
        eventGroup: String(record.event_group),
        topicKey: String(record.topic_key),
        payload,
        producerSource: String(record.producer_source)
      },
      status,
      createdAt: new Date(String(record.created_at)),
      ...(record.published_at === null || record.published_at === undefined ? {} : { publishedAt: new Date(String(record.published_at)) }),
      ...(record.failure_reason === null || record.failure_reason === undefined ? {} : { failureReason: String(record.failure_reason) })
    };
  });
}

function requireOneOutboxRow(rows: unknown): OutboxEventRecord {
  const record = mapOutboxRows(rows)[0];
  if (!record) {
    throw new OutboxEventContractError("OUTBOX_EVENT_NOT_FOUND", "Outbox event record was not found.");
  }
  return record;
}
