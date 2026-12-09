import { Driver } from './Driver';
import { BoltConfig, ExecuteResult } from '../types';
export declare class CapacitorDriver extends Driver {
    private sqlite;
    private db?;
    private config;
    private _isOpen;
    constructor(config: BoltConfig);
    open(): Promise<void>;
    close(): Promise<void>;
    isOpen(): boolean;
    query<T>(sql: string, params?: any[]): Promise<T[]>;
    execute(sql: string, params?: any[]): Promise<ExecuteResult>;
    private classifyError;
    beginTransaction(): Promise<void>;
    commit(): Promise<void>;
    rollback(): Promise<void>;
}
