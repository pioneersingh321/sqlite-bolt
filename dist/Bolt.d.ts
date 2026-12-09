import { Database } from './core/Database';
import { QueryBuilder } from './core/QueryBuilder';
import { BoltModel } from './core/BoltModel';
import { BoltEntity } from './core/BoltEntity';
import { BoltPlugin } from './core/BoltPlugin';
import { BoltConfig, ExecuteResult } from './types';
export { Database, QueryBuilder, BoltModel, BoltEntity };
export { rule } from './core/Validation';
export * from './types';
export * from './errors';
export declare class Bolt {
    private static connections;
    private static defaultGroup;
    private static plugins;
    static create(config: BoltConfig): Promise<Database>;
    static addConnection(name: string, db: Database): void;
    /** Register a plugin. Installs it immediately on all existing connections. */
    static use(plugin: BoltPlugin): void;
    /** Get a registered plugin by name. */
    static plugin<T extends BoltPlugin>(name: string): T | undefined;
    static setDefaultGroup(name: string): void;
    static connection(name?: string): Database;
    static db(): Database;
    static table<T = Record<string, any>>(name: string): QueryBuilder<T>;
    static query<T = Record<string, any>>(sql: string, params?: any[]): Promise<T[]>;
    static execute(sql: string, params?: any[]): Promise<ExecuteResult>;
    /** Delete and clear storage for a database connection or config. */
    static deleteDatabase(configOrName: BoltConfig | string): Promise<void>;
}
