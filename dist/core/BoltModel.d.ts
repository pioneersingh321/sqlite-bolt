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
    query(): QueryBuilder<T>;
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
