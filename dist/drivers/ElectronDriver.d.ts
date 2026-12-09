import { Driver } from './Driver';
import { BoltConfig, ExecuteResult } from '../types';
export declare class ElectronDriver extends Driver {
    private config;
    constructor(config: BoltConfig);
    open(): Promise<void>;
    close(): Promise<void>;
    isOpen(): boolean;
    query<T>(): Promise<T[]>;
    execute(): Promise<ExecuteResult>;
    beginTransaction(): Promise<void>;
    commit(): Promise<void>;
    rollback(): Promise<void>;
}
