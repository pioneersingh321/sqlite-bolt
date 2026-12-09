import { Queryable, Migration } from '../types';
export declare class MigrationEngine {
    private db;
    private migrations;
    constructor(db: Queryable, migrations: Migration[]);
    run(targetVersion: number): Promise<void>;
    private ensureTable;
}
