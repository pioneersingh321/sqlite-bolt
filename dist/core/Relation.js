"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Relation = void 0;
class Relation {
    db;
    relatedTable;
    foreignKey;
    parentKeyValue;
    type;
    builder;
    constructor(db, relatedTable, foreignKey, parentKeyValue, type) {
        this.db = db;
        this.relatedTable = relatedTable;
        this.foreignKey = foreignKey;
        this.parentKeyValue = parentKeyValue;
        this.type = type;
        this.builder = db.table(relatedTable);
        if (type === 'belongsTo') {
            this.builder.where('id', parentKeyValue);
        }
        else {
            this.builder.where(foreignKey, parentKeyValue);
        }
        if (type === 'hasOne') {
            this.builder.limit(1);
        }
    }
    /** Makes the Relation awaitable. belongsTo/hasOne → first(); hasMany → get(). */
    then(onfulfilled, onrejected) {
        const promise = this.type === 'hasMany' ? this.get() : this.first();
        return promise.then(onfulfilled, onrejected);
    }
    where(...args) {
        this.builder.where(...args);
        return this;
    }
    orderBy(field, direction = 'ASC') {
        this.builder.orderBy(field, direction);
        return this;
    }
    limit(n) {
        this.builder.limit(n);
        return this;
    }
    // ── Execution ──
    async first() {
        return this.builder.first();
    }
    async get() {
        return this.builder.get();
    }
    async count() {
        return this.builder.countAllResults();
    }
}
exports.Relation = Relation;
