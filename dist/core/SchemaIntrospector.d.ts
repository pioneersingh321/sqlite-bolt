import { Queryable } from '../types';
import { TableInfo, ColumnInfo, IndexInfo, IndexColumnInfo, ForeignKeyInfo, TableSchema } from '../types/Introspection';
export declare class SchemaIntrospector {
    private db;
    constructor(db: Queryable);
    /** List all user tables (excludes sqlite_internal tables). */
    tables(): Promise<TableInfo[]>;
    /** List all views. */
    views(): Promise<TableInfo[]>;
    /** Get column metadata for a table. */
    columns(tableName: string): Promise<ColumnInfo[]>;
    /** Get index metadata for a table. */
    indexes(tableName: string): Promise<IndexInfo[]>;
    /** Get column details for a specific index. */
    indexColumns(indexName: string): Promise<IndexColumnInfo[]>;
    /** Get foreign key metadata for a table. */
    foreignKeys(tableName: string): Promise<ForeignKeyInfo[]>;
    /** Get comprehensive schema info for a single table. */
    table(tableName: string): Promise<TableSchema>;
    /** Get schema info for all user tables. */
    allTables(): Promise<TableSchema[]>;
}
