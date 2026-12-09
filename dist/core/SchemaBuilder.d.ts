import { Queryable } from '../types';
export declare class TableDefinition {
    private columns;
    private indexes;
    increments(name: string): this;
    string(name: string, length?: number): ColumnBuilder;
    text(name: string): ColumnBuilder;
    integer(name: string): ColumnBuilder;
    decimal(name: string, precision?: number, scale?: number): ColumnBuilder;
    boolean(name: string): ColumnBuilder;
    json(name: string): ColumnBuilder;
    enum(name: string, values: string[]): ColumnBuilder;
    timestamps(): this;
    softDeletes(): this;
    private addColumn;
    compileCreate(table: string): string;
}
export declare class ColumnBuilder {
    private name;
    private type;
    private defs;
    private _ref?;
    constructor(name: string, type: string);
    notNullable(): this;
    nullable(): this;
    default(value: any): this;
    unique(): this;
    primary(): this;
    check(expression: string): this;
    index(): this;
    references(column: string): ReferenceBuilder;
    setRef(ref: string): this;
    toString(): string;
}
export declare class ReferenceBuilder {
    private col;
    private refColumn;
    constructor(col: ColumnBuilder, refColumn: string);
    on(table: string): ColumnBuilder;
}
export declare class SchemaBuilder {
    private db;
    constructor(db: Queryable);
    createTable(name: string, callback: (table: TableDefinition) => void): Promise<void>;
    dropTable(name: string): Promise<void>;
    alterTable(name: string, callback: (table: TableAlter) => void): Promise<void>;
}
export declare class TableAlter {
    private table;
    private ops;
    constructor(table: string);
    addColumn(name: string, type: string): this;
    dropColumn(name: string): this;
    compile(): string[];
}
