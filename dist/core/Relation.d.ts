import { Database } from './Database';
export declare class Relation<R extends Record<string, any>> implements PromiseLike<any> {
    private db;
    private relatedTable;
    private foreignKey;
    private parentKeyValue;
    private type;
    private builder;
    constructor(db: Database, relatedTable: string, foreignKey: string, parentKeyValue: any, type: 'belongsTo' | 'hasMany' | 'hasOne');
    /** Makes the Relation awaitable. belongsTo/hasOne → first(); hasMany → get(). */
    then<TResult1 = any, TResult2 = never>(onfulfilled?: ((value: any) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): Promise<TResult1 | TResult2>;
    where(field: string, value: any): this;
    where(field: string, operator: string, value: any): this;
    where(conditions: Record<string, any>): this;
    orderBy(field: string, direction?: 'ASC' | 'DESC'): this;
    limit(n: number): this;
    first(): Promise<R | null>;
    get(): Promise<R[]>;
    count(): Promise<number>;
}
