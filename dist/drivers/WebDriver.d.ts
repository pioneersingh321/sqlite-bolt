import { Driver } from './Driver';
import { BoltConfig, ExecuteResult } from '../types';
export declare class WebDriver extends Driver {
    private SQL?;
    private db?;
    private config;
    private _isOpen;
    private _opfsAvailable;
    constructor(config: BoltConfig);
    open(): Promise<void>;
    close(): Promise<void>;
    deleteDatabase(): Promise<void>;
    isOpen(): boolean;
    query<T>(sql: string, params?: any[]): Promise<T[]>;
    execute(sql: string, params?: any[]): Promise<ExecuteResult>;
    private classifyError;
    beginTransaction(): Promise<void>;
    commit(): Promise<void>;
    rollback(): Promise<void>;
    private save;
    private load;
    private saveOPFS;
    private loadOPFS;
    private deleteOPFS;
}
