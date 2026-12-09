import { Relation } from './Relation';
import { Queryable } from '../types';
export type EntitySaver<T> = (id: any, data: Partial<T>) => Promise<boolean>;
export interface EntityAttachOptions<T> {
    primaryKey?: string;
    save: EntitySaver<T>;
    db?: Queryable;
}
export declare class BoltEntity<T extends Record<string, any>> {
    protected data: T;
    private original;
    private dirty;
    private saver?;
    private pk;
    private db?;
    /** Computed property registry — override in subclass. */
    protected computed: Record<string, (data: T) => any>;
    constructor(data: T);
    /** Attach a saver so `.save()` can persist changes. */
    attach(options: EntityAttachOptions<T>): this;
    get<K extends keyof T>(key: K): T[K];
    set<K extends keyof T>(key: K, value: T[K]): void;
    /** Read a computed property. */
    getComputed(key: string): any;
    /** Check if any (or a specific) field has changed. */
    isDirty(field?: keyof T | string): boolean;
    /** Get only the changed fields. */
    getDirty(): Partial<T>;
    /** Get the original value of a field. */
    getOriginal<K extends keyof T>(field: K): T[K];
    /** Revert changed field(s) to original values. */
    revert(field?: keyof T | string): void;
    /** Save dirty fields via the attached saver. */
    save(): Promise<boolean>;
    belongsTo<R extends Record<string, any>>(table: string, foreignKey: keyof T): Relation<R>;
    hasMany<R extends Record<string, any>>(table: string, foreignKey: string): Relation<R>;
    hasOne<R extends Record<string, any>>(table: string, foreignKey: string): Relation<R>;
    toJSON(): T;
}
