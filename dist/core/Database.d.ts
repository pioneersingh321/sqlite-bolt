import { Driver } from '../drivers/Driver';
import { BoltConfig, Queryable, ExecuteResult, QueryPlanRow, SyncResult } from '../types';
import { QueryBuilder } from './QueryBuilder';
import { Transaction } from './Transaction';
import { SchemaIntrospector } from './SchemaIntrospector';
import { NetworkStatus } from './NetworkStatus';
import { BoltQueue } from './BoltQueue';
export declare class Database implements Queryable {
    private driver;
    private config;
    private _open;
    readonly introspect: SchemaIntrospector;
    readonly network: NetworkStatus;
    private tracker?;
    private _queue?;
    private _syncAdapter?;
    private _backgroundSync?;
    private unbindNetwork?;
    private logger?;
    constructor(driver: Driver, config: BoltConfig);
    open(): Promise<void>;
    isOpen(): boolean;
    close(): Promise<void>;
    /** Delete and clear underlying database storage (if supported by driver). */
    deleteDatabase(): Promise<void>;
    /** Force-persist database state (no-op for drivers that don't support it). */
    persist(): Promise<void>;
    table<T = Record<string, any>>(name: string): QueryBuilder<T>;
    ping(): Promise<{
        ok: true;
        latencyMs: number;
    }>;
    isHealthy(): Promise<boolean>;
    query<T>(sql: string, params?: any[]): Promise<T[]>;
    explain(sql: string, params?: any[]): Promise<QueryPlanRow[]>;
    execute(sql: string, params?: any[]): Promise<ExecuteResult>;
    transaction<T>(fn: (trx: Transaction) => Promise<T>): Promise<T>;
    migrate(): Promise<void>;
    /** Explicitly track a change (used by BoltModel for enriched row_id tracking). */
    trackChange(op: 'insert' | 'update' | 'delete', table: string, rowId?: number | null, checksum?: string | null, payload?: Record<string, any> | null): Promise<void>;
    /** Get current sync status. */
    syncStatus(): Promise<{
        pending: number;
        lastSync: Date | null;
        conflicts: number;
        online: boolean;
    }>;
    /** Trigger a manual sync (push + pull). */
    sync(): Promise<SyncResult>;
    /** Access the offline queue (only available when sync is enabled). */
    getQueue(): BoltQueue | undefined;
    /** Bulk insert rows from a JSON array into a table. */
    seedFromJSON(data: Record<string, any>[], table: string): Promise<number>;
    /** Parse CSV and insert rows into a table. */
    seedFromCSV(csv: string, table: string, options?: import('./CSVParser').CSVOptions): Promise<number>;
    /** Export selected tables (or all user tables) to JSON. */
    exportToJSON(tables?: string[]): Promise<Record<string, any[]>>;
    /** Import tables from a JSON dump. */
    importFromJSON(data: Record<string, any[]>, options?: {
        clearBeforeImport?: boolean;
        skipErrors?: boolean;
    }): Promise<{
        inserted: number;
        errors: string[];
    }>;
    private withRetry;
}
