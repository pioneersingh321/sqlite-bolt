"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BoltEntity = void 0;
const Relation_1 = require("./Relation");
class BoltEntity {
    data;
    original;
    dirty = new Set();
    saver;
    pk = 'id';
    db;
    /** Computed property registry — override in subclass. */
    computed = {};
    constructor(data) {
        this.data = data;
        this.original = { ...data };
    }
    /** Attach a saver so `.save()` can persist changes. */
    attach(options) {
        this.pk = options.primaryKey ?? 'id';
        this.saver = options.save;
        this.db = options.db;
        return this;
    }
    // ── Property Access ──
    get(key) {
        return this.data[key];
    }
    set(key, value) {
        if (this.data[key] !== value) {
            this.dirty.add(String(key));
            this.data[key] = value;
        }
    }
    /** Read a computed property. */
    getComputed(key) {
        const fn = this.computed[key];
        return fn ? fn(this.data) : undefined;
    }
    // ── Dirty Tracking ──
    /** Check if any (or a specific) field has changed. */
    isDirty(field) {
        if (field !== undefined)
            return this.dirty.has(String(field));
        return this.dirty.size > 0;
    }
    /** Get only the changed fields. */
    getDirty() {
        const result = {};
        for (const key of this.dirty) {
            result[key] = this.data[key];
        }
        return result;
    }
    /** Get the original value of a field. */
    getOriginal(field) {
        return this.original[field];
    }
    /** Revert changed field(s) to original values. */
    revert(field) {
        if (field !== undefined) {
            const f = String(field);
            if (this.dirty.has(f)) {
                this.data[f] = this.original[f];
                this.dirty.delete(f);
            }
        }
        else {
            this.data = { ...this.original };
            this.dirty.clear();
        }
    }
    // ── Persistence ──
    /** Save dirty fields via the attached saver. */
    async save() {
        if (!this.saver) {
            throw new Error('Entity has no saver attached. Call attach() or use model.entity().');
        }
        if (!this.isDirty())
            return false;
        const id = this.data[this.pk];
        const dirty = this.getDirty();
        delete dirty[this.pk];
        const ok = await this.saver(id, dirty);
        if (ok) {
            this.original = { ...this.data };
            this.dirty.clear();
        }
        return ok;
    }
    // ── Lazy-loaded Relations ──
    belongsTo(table, foreignKey) {
        if (!this.db)
            throw new Error('Entity has no db attached. Call attach() with db or use model.entity().');
        const fkValue = this.data[foreignKey];
        return new Relation_1.Relation(this.db, table, foreignKey, fkValue, 'belongsTo');
    }
    hasMany(table, foreignKey) {
        if (!this.db)
            throw new Error('Entity has no db attached. Call attach() with db or use model.entity().');
        const pkValue = this.data[this.pk];
        return new Relation_1.Relation(this.db, table, foreignKey, pkValue, 'hasMany');
    }
    hasOne(table, foreignKey) {
        if (!this.db)
            throw new Error('Entity has no db attached. Call attach() with db or use model.entity().');
        const pkValue = this.data[this.pk];
        return new Relation_1.Relation(this.db, table, foreignKey, pkValue, 'hasOne');
    }
    toJSON() {
        return { ...this.data };
    }
}
exports.BoltEntity = BoltEntity;
