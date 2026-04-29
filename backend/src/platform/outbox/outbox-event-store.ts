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
