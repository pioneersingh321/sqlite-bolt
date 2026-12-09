import { Database } from './Database';
import { ChangeRecord } from '../types';
export interface WriteOp {
    op: 'insert' | 'update' | 'delete';
    table: string;
}
/** Parse INSERT/UPDATE/DELETE SQL to extract operation type and table name. */
export declare function parseWriteOperation(sql: string): WriteOp | null;
/** Simple djb2 hash of canonical JSON. */
export declare function checksum(data: Record<string, any>): string;
export declare class ChangeTracker {
    private db;
    private initialized;
    constructor(db: Database);
    init(): Promise<void>;
    /**
     * Auto-track a change from a raw SQL execution.
     * Call this immediately after a successful Database.execute().
     */
    trackExecute(sql: string, result: {
        changes: number;
        lastId?: number;
    }): Promise<void>;
    /** Explicitly track a change with full metadata. */
    track(op: 'insert' | 'update' | 'delete', table: string, rowId?: number | null, checksumValue?: string | null, payload?: Record<string, any> | null): Promise<void>;
    /** Get all unsynced changes, oldest first. */
    pending(): Promise<ChangeRecord[]>;
    /** Mark changes as synced by ID. */
    markSynced(ids: number[]): Promise<void>;
    /** Count unsynced changes. */
    countPending(): Promise<number>;
    /** Clear all synced changes older than a cutoff. */
    prune(cutoffMs?: number): Promise<void>;
}
