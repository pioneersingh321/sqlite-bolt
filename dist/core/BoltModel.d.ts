import { Database } from './Database';
import { QueryBuilder } from './QueryBuilder';
import { BoltEntity } from './BoltEntity';
import { Relation } from './Relation';
import { ValidationRuleSet, PaginatedResult, ValidationError } from '../types';
import { rule } from './Validation';
export { rule };
export type QueryScope<T> = (qb: QueryBuilder<T>) => QueryBuilder<T>;
export declare abstract class BoltModel<T extends Record<string, any>> {
    protected abstract table: string;
    protected dbGroup: string;
    protected primaryKey: string;
    protected allowedFields: string[];
    protected returnType: 'array' | 'object' | 'entity';
    protected softDelete: boolean;
    protected deletedField: string;
    protected timestamps: boolean;
    protected createdField: string;
    protected updatedField: string;
    protected validationRules: ValidationRuleSet<T>;
    protected skipValidation: boolean;
    /** Toggle all callbacks on/off. */
    protected allowCallbacks: boolean;
    /** CI4-style callback arrays. Each entry is a function or the name of a method on this class. */
    protected beforeInsertCallbacks: Array<((data: Partial<T>) => Promise<Partial<T>>) | string>;
    protected afterInsertCallbacks: Array<((data: T, id: T[keyof T]) => Promise<void>) | string>;
    protected beforeUpdateCallbacks: Array<((data: Partial<T>, id?: T[keyof T]) => Promise<Partial<T>>) | string>;
    protected afterUpdateCallbacks: Array<((data: Partial<T>, affected: number) => Promise<void>) | string>;
    protected beforeFindCallbacks: Array<((builder: QueryBuilder<T>) => Promise<void> | void) | string>;
    protected afterFindCallbacks: Array<((result: T | T[] | null) => Promise<void> | void) | string>;
    protected beforeDeleteCallbacks: Array<((id: T[keyof T]) => Promise<boolean>) | string>;
    protected afterDeleteCallbacks: Array<((id: T[keyof T], purge: boolean) => Promise<void>) | string>;
    /** Named query scopes reusable across model queries. */
    protected scopes: Record<string, QueryScope<T>>;
    /** Global scopes auto-applied to every query. */
    protected globalScopes: Record<string, QueryScope<T>>;
    /** Eager-load relation definitions: `{ user: { type: 'belongsTo', table: 'users', foreignKey: 'user_id' } }` */
    protected relations: Record<string, {
        type: 'belongsTo' | 'hasMany' | 'hasOne';
        table: string;
        foreignKey: string;
    }>;
    private _errors;
    private _withDeleted;
    private _onlyDeleted;
    private _ignoredScopes;
    private _eagerLoad;
    private _pendingQuery;
    /** Hydrated row data used by relation methods for lazy loading. */
    protected _data?: T;
    protected get db(): Database;
    /** Attach a row to this model instance for lazy-loaded relations. */
    hydrate(data: T): this;
    belongsTo<R extends Record<string, any>>(table: string, foreignKey: keyof T, row?: T): Relation<R>;
    hasMany<R extends Record<string, any>>(table: string, foreignKey: string, row?: T): Relation<R>;
    hasOne<R extends Record<string, any>>(table: string, foreignKey: string, row?: T): Relation<R>;
    /** Wrap a raw row in a BoltEntity with dirty tracking and save capability. */
    entity(data: T): BoltEntity<T>;
    /** Find a row and return it as a hydrated BoltEntity. */
    findEntity(id: T[keyof T]): Promise<BoltEntity<T> | null>;
    /** Find all rows and return them as BoltEntity instances. */
    findAllEntities(where?: Partial<T> | Record<string, any>): Promise<BoltEntity<T>[]>;
    find(id: T[keyof T]): Promise<T | null>;
    findAll(where?: Partial<T> | Record<string, any>): Promise<T[]>;
    first(where?: Partial<T> | Record<string, any>): Promise<T | null>;
    /** Execute the current model query and return all matching rows. */
    get(): Promise<T[]>;
    insert(data: Omit<T, 'id' | 'created_at' | 'updated_at'>): Promise<T[keyof T] | false>;
    insertBatch(data: Partial<T>[], batchSize?: number): Promise<number>;
    update(id: T[keyof T], data: Partial<T>): Promise<boolean>;
    updateWhere(where: Record<string, any>, data: Partial<T>): Promise<number>;
    save(data: Partial<T>): Promise<T[keyof T] | boolean>;
    delete(id: T[keyof T], purge?: boolean): Promise<boolean>;
    deleteWhere(where: Record<string, any>, purge?: boolean): Promise<number>;
    /**
     * Apply a reusable query scope.
     * Pass a function: `model.scope((qb) => qb.where('status', 'active')).get()`
     * Or a registered name: `model.scope('active').get()`
     */
    scope(scopeOrName: QueryScope<T> | string): QueryBuilder<T>;
    /** Ignore a global scope for the next query. */
    withoutScope(name: string): this;
    /** Ignore all global scopes for the next query. */
    withoutScopes(): this;
    /** Eager load relations for the next query (batch fetch to avoid N+1). */
    with(...relations: string[]): this;
    select(...fields: string[]): this;
    selectMax(field: string, alias?: string): this;
    selectMin(field: string, alias?: string): this;
    selectAvg(field: string, alias?: string): this;
    selectSum(field: string, alias?: string): this;
    distinct(): this;
    join(table: string, on: string, type?: string): this;
    leftJoin(table: string, on: string): this;
    rightJoin(table: string, on: string): this;
    innerJoin(table: string, on: string): this;
    where(field: string, value: any): this;
    where(field: string, operator: string, value: any): this;
    where(conditions: Partial<T> | Record<string, any>): this;
    orWhere(field: string, value: any): this;
    orWhere(field: string, operator: string, value: any): this;
    whereIn(field: string, values: any[]): this;
    whereNotIn(field: string, values: any[]): this;
    whereLike(field: string, pattern: string): this;
    orLike(field: string, pattern: string): this;
    whereNotLike(field: string, pattern: string): this;
    whereNull(field: string): this;
    whereNotNull(field: string): this;
    whereBetween(field: string, range: [any, any]): this;
    whereNotBetween(field: string, range: [any, any]): this;
    whereRaw(sql: string, bindings?: any[]): this;
    whereInSubquery(field: string, callback: (qb: QueryBuilder<any>) => void): this;
    whereNotInSubquery(field: string, callback: (qb: QueryBuilder<any>) => void): this;
    whereExists(callback: (qb: QueryBuilder<any>) => void): this;
    whereNotExists(callback: (qb: QueryBuilder<any>) => void): this;
    groupStart(): this;
    orGroupStart(): this;
    groupEnd(): this;
    groupBy(...fields: string[]): this;
    having(field: string, value: any): this;
    having(field: string, operator: string, value: any): this;
    having(conditions: Partial<T> | Record<string, any>): this;
    orHaving(field: string, value: any): this;
    orHaving(field: string, operator: string, value: any): this;
    havingGroupStart(): this;
    orHavingGroupStart(): this;
    havingGroupEnd(): this;
    orderBy(field: string, direction?: 'ASC' | 'DESC'): this;
    orderByRaw(sql: string): this;
    limit(n: number): this;
    offset(n: number): this;
    page(page: number, perPage: number): this;
    query(): QueryBuilder<T>;
    /** Return a builder with all queued model conditions applied. */
    builder(): QueryBuilder<T>;
    /** Clear all queued model query operations. */
    resetQuery(): this;
    /**
     * Fluent calls never mutate the shared model instance. Each call returns a
     * lightweight clone (prototype-linked to this model) that carries its own
     * queued operations, so concurrent chains cannot leak into each other.
     */
    private queueQuery;
    private applyPendingQuery;
    /** Builder for write paths: base scopes plus any queued conditions. */
    private writeQuery;
    private runQuery;
    withDeleted(): this;
    onlyDeleted(): this;
    chunk(size: number, callback: (rows: T[]) => Promise<void> | void): Promise<void>;
    paginate(page?: number, perPage?: number): Promise<PaginatedResult<T>>;
    countAll(): Promise<number>;
    countAllResults(where?: Record<string, any>): Promise<number>;
    errors(): ValidationError[];
    /**
     * Validate `data` against `validationRules`.
     * CI4-style contract: returns `true` when valid, `false` otherwise.
     * On failure, collected errors are available via `errors()`; nothing is thrown.
     * Use `validateOrFail()` if you prefer an exception-based flow.
     */
    validate(data: Partial<T>): Promise<boolean>;
    /** Validate `data`; throws `ValidationFailedError` with `errors()` when invalid. */
    validateOrFail(data: Partial<T>): Promise<true>;
    protected beforeInsert(data: Partial<T>): Promise<Partial<T>>;
    protected afterInsert(data: T, id: T[keyof T]): Promise<void>;
    protected beforeUpdate(data: Partial<T>, id?: T[keyof T]): Promise<Partial<T>>;
    protected afterUpdate(data: Partial<T>, affected: number): Promise<void>;
    protected beforeDelete(id: T[keyof T]): Promise<boolean>;
    protected afterDelete(id: T[keyof T], purge: boolean): Promise<void>;
    protected beforeSync(data: Partial<T>, direction: 'push' | 'pull'): Promise<Partial<T>>;
    protected afterSync(data: Partial<T>, direction: 'push' | 'pull'): Promise<void>;
    protected onConflict(local: Partial<T>, remote: Partial<T>): Promise<Partial<T>>;
    protected emitEvent(event: string, data: any): Promise<void>;
    private runCallbacks;
    private filterAllowed;
    private stampInsert;
    private stampUpdate;
    private resetModifiers;
    private resetIgnoredScopes;
    /** Batch-fetch related rows and attach them to the primary result set. */
    private eagerLoadRelations;
}
