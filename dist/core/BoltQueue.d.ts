import { Database } from './Database';
import { QueueRecord } from '../types';
export interface QueuePayload {
    changedFields?: Record<string, any>;
    fullRow?: Record<string, any>;
}
export declare class BoltQueue {
    private db;
    private initialized;
    constructor(db: Database);
    init(): Promise<void>;
    /** Enqueue a mutation. Deduplicates by (table, row_id) — replaces previous pending op for same row. */
    enqueue(table: string, op: 'insert' | 'update' | 'delete', payload: QueuePayload, rowId?: number | null, checksum?: string | null): Promise<void>;
    /** Get all pending queue items, oldest first. */
    pending(): Promise<QueueRecord[]>;
    /** Remove processed items by ID. */
    remove(ids: number[]): Promise<void>;
    /** Increment attempt counter for retryable items. */
    incrementAttempts(ids: number[]): Promise<void>;
    /** Count pending items. */
    count(): Promise<number>;
    /** Clear the entire queue. */
    clear(): Promise<void>;
}
