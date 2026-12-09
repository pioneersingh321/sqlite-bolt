import { Driver } from '../drivers/Driver';
import { Queryable, ExecuteResult } from '../types';
export declare class Transaction implements Queryable {
    private driver;
    constructor(driver: Driver);
    begin(): Promise<void>;
    commit(): Promise<void>;
    rollback(): Promise<void>;
    query<T>(sql: string, params?: any[]): Promise<T[]>;
    execute(sql: string, params?: any[]): Promise<ExecuteResult>;
}
