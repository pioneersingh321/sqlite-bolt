"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BoltModel = exports.rule = void 0;
const BoltEntity_1 = require("./BoltEntity");
const Relation_1 = require("./Relation");
const BoltEvent_1 = require("./BoltEvent");
const errors_1 = require("../errors");
const Validation_1 = require("./Validation");
Object.defineProperty(exports, "rule", { enumerable: true, get: function () { return Validation_1.rule; } });
const Bolt_1 = require("../Bolt");
const ChangeTracker_1 = require("./ChangeTracker");
class BoltModel {
    dbGroup = 'default';
    primaryKey = 'id';
    allowedFields = [];
    returnType = 'array';
    softDelete = false;
    deletedField = 'deleted_at';
    timestamps = true;
    createdField = 'created_at';
    updatedField = 'updated_at';
    validationRules = {};
    skipValidation = false;
    /** Toggle all callbacks on/off. */
    allowCallbacks = true;
    /** CI4-style callback arrays. Each entry is a function or the name of a method on this class. */
    beforeInsertCallbacks = [];
    afterInsertCallbacks = [];
    beforeUpdateCallbacks = [];
    afterUpdateCallbacks = [];
    beforeFindCallbacks = [];
    afterFindCallbacks = [];
    beforeDeleteCallbacks = [];
    afterDeleteCallbacks = [];
    /** Named query scopes reusable across model queries. */
    scopes = {};
    /** Global scopes auto-applied to every query. */
    globalScopes = {};
    /** Eager-load relation definitions: `{ user: { type: 'belongsTo', table: 'users', foreignKey: 'user_id' } }` */
    relations = {};
    _errors = [];
    _withDeleted = false;
    _onlyDeleted = false;
    _ignoredScopes = new Set();
    _eagerLoad = [];
    _pendingQuery = [];
    /** Hydrated row data used by relation methods for lazy loading. */
    _data;
    // Lazy DB resolution via static registry
    get db() {
        return Bolt_1.Bolt.connection(this.dbGroup);
    }
    /** Attach a row to this model instance for lazy-loaded relations. */
    hydrate(data) {
        this._data = data;
        return this;
    }
    // ── Relations ──
    belongsTo(table, foreignKey, row) {
        const parentRow = row ?? this._data;
        const fkValue = parentRow?.[foreignKey];
        return new Relation_1.Relation(this.db, table, foreignKey, fkValue, 'belongsTo');
    }
    hasMany(table, foreignKey, row) {
        const parentRow = row ?? this._data;
        const pkValue = parentRow?.[this.primaryKey];
        return new Relation_1.Relation(this.db, table, foreignKey, pkValue, 'hasMany');
    }
    hasOne(table, foreignKey, row) {
        const parentRow = row ?? this._data;
        const pkValue = parentRow?.[this.primaryKey];
        return new Relation_1.Relation(this.db, table, foreignKey, pkValue, 'hasOne');
    }
    /** Wrap a raw row in a BoltEntity with dirty tracking and save capability. */
    entity(data) {
        return new BoltEntity_1.BoltEntity(data).attach({
            primaryKey: this.primaryKey,
            save: (id, d) => this.update(id, d),
            db: this.db,
        });
    }
    /** Find a row and return it as a hydrated BoltEntity. */
    async findEntity(id) {
        const row = await this.find(id);
        return row ? this.entity(row) : null;
    }
    /** Find all rows and return them as BoltEntity instances. */
    async findAllEntities(where) {
        const rows = await this.findAll(where);
        return rows.map((r) => this.entity(r));
    }
    // ── Core CRUD ──
    async find(id) {
        return this.runQuery(async (builder) => {
            builder.where(this.primaryKey, id);
            await this.runCallbacks('beforeFind', builder);
            const row = await builder.first();
            if (row)
                await this.eagerLoadRelations([row]);
            await this.runCallbacks('afterFind', row);
            return row;
        });
    }
    async findAll(where) {
        return this.runQuery(async (builder) => {
            if (where)
                builder.where(where);
            await this.runCallbacks('beforeFind', builder);
            const rows = await builder.get();
            await this.eagerLoadRelations(rows);
            await this.runCallbacks('afterFind', rows);
            return rows;
        });
    }
    async first(where) {
        return this.runQuery(async (builder) => {
            if (where)
                builder.where(where);
            await this.runCallbacks('beforeFind', builder);
            const row = await builder.first();
            if (row)
                await this.eagerLoadRelations([row]);
            await this.runCallbacks('afterFind', row);
            return row;
        });
    }
    /** Execute the current model query and return all matching rows. */
    get() {
        return this.findAll();
    }
    async insert(data) {
        let payload = { ...data };
        payload = this.filterAllowed(payload);
        payload = await this.runCallbacks('beforeInsert', payload);
        payload = await this.beforeInsert(payload);
        if (!(await this.validate(payload)))
            return false;
        payload = this.stampInsert(payload);
        this.resetQuery(); // queued conditions are meaningless for inserts
        const id = await this.query().insert(payload);
        await this.db.trackChange('insert', this.table, id, (0, ChangeTracker_1.checksum)(payload));
        const inserted = await this.find(id);
        if (inserted) {
            await this.afterInsert(inserted, id);
            await this.runCallbacks('afterInsert', inserted, id);
            await this.emitEvent(`${this.table}.created`, inserted);
        }
        return id;
    }
    async insertBatch(data, batchSize = 100) {
        const payload = data.map(row => {
            let item = this.filterAllowed({ ...row });
            item = this.stampInsert(item);
            return item;
        });
        this.resetQuery();
        return this.query().insertBatch(payload, batchSize);
    }
    async update(id, data) {
        let payload = this.filterAllowed(data);
        payload = await this.runCallbacks('beforeUpdate', payload, id);
        payload = await this.beforeUpdate(payload, id);
        if (!(await this.validate(payload)))
            return false;
        payload = this.stampUpdate(payload);
        const affected = await this.writeQuery()
            .where(this.primaryKey, id)
            .set(payload)
            .update();
        await this.db.trackChange('update', this.table, id, (0, ChangeTracker_1.checksum)(payload));
        await this.afterUpdate(payload, affected);
        await this.runCallbacks('afterUpdate', payload, affected);
        if (affected > 0) {
            const updated = await this.find(id);
            if (updated)
                await this.emitEvent(`${this.table}.updated`, updated);
        }
        return affected > 0;
    }
    async updateWhere(where, data) {
        let payload = this.filterAllowed(data);
        payload = await this.beforeUpdate(payload);
        if (!(await this.validate(payload)))
            return 0;
        payload = this.stampUpdate(payload);
        return this.writeQuery().where(where).set(payload).update();
    }
    async save(data) {
        const pk = this.primaryKey;
        if (data[pk]) {
            const id = data[pk];
            const updateData = { ...data };
            delete updateData[pk];
            return this.update(id, updateData);
        }
        return this.insert(data);
    }
    async delete(id, purge = false) {
        const cbOk = await this.runCallbacks('beforeDelete', id);
        if (cbOk === false)
            return false;
        const ok = await this.beforeDelete(id);
        if (!ok)
            return false;
        if (this.softDelete && !purge) {
            const affected = await this.writeQuery()
                .where(this.primaryKey, id)
                .set({ [this.deletedField]: new Date().toISOString() })
                .update();
            await this.db.trackChange('update', this.table, id);
            await this.afterDelete(id, false);
            await this.runCallbacks('afterDelete', id, false);
            if (affected > 0) {
                const row = await this.find(id);
                if (row)
                    await this.emitEvent(`${this.table}.updated`, row);
            }
            return affected > 0;
        }
        else {
            const affected = await this.writeQuery().where(this.primaryKey, id).delete();
            await this.db.trackChange('delete', this.table, id);
            await this.afterDelete(id, true);
            await this.runCallbacks('afterDelete', id, true);
            if (affected > 0) {
                await this.emitEvent(`${this.table}.deleted`, { [this.primaryKey]: id });
            }
            return affected > 0;
        }
    }
    async deleteWhere(where, purge = false) {
        if (this.softDelete && !purge) {
            return this.writeQuery().where(where).set({ [this.deletedField]: new Date().toISOString() }).update();
        }
        return this.writeQuery().where(where).delete();
    }
    // ── Query Scopes ──
    /**
     * Apply a reusable query scope.
     * Pass a function: `model.scope((qb) => qb.where('status', 'active')).get()`
     * Or a registered name: `model.scope('active').get()`
     */
    scope(scopeOrName) {
        const qb = this.builder();
        if (typeof scopeOrName === 'string') {
            const fn = this.scopes[scopeOrName];
            if (!fn)
                throw new Error(`Scope [${scopeOrName}] not defined on ${this.table}`);
            return fn(qb);
        }
        return scopeOrName(qb);
    }
    /** Ignore a global scope for the next query. */
    withoutScope(name) {
        this._ignoredScopes.add(name);
        return this;
    }
    /** Ignore all global scopes for the next query. */
    withoutScopes() {
        this._ignoredScopes.add('*');
        return this;
    }
    /** Eager load relations for the next query (batch fetch to avoid N+1). */
    with(...relations) {
        this._eagerLoad.push(...relations);
        return this;
    }
    // ── Fluent Query API ──
    select(...fields) {
        return this.queueQuery(qb => qb.select(...fields));
    }
    selectMax(field, alias) {
        return this.queueQuery(qb => qb.selectMax(field, alias));
    }
    selectMin(field, alias) {
        return this.queueQuery(qb => qb.selectMin(field, alias));
    }
    selectAvg(field, alias) {
        return this.queueQuery(qb => qb.selectAvg(field, alias));
    }
    selectSum(field, alias) {
        return this.queueQuery(qb => qb.selectSum(field, alias));
    }
    distinct() {
        return this.queueQuery(qb => qb.distinct());
    }
    join(table, on, type = 'INNER') {
        return this.queueQuery(qb => qb.join(table, on, type));
    }
    leftJoin(table, on) {
        return this.queueQuery(qb => qb.leftJoin(table, on));
    }
    rightJoin(table, on) {
        return this.queueQuery(qb => qb.rightJoin(table, on));
    }
    innerJoin(table, on) {
        return this.queueQuery(qb => qb.innerJoin(table, on));
    }
    where(...args) {
        return this.queueQuery(qb => qb.where(...args));
    }
    orWhere(...args) {
        return this.queueQuery(qb => qb.orWhere(...args));
    }
    whereIn(field, values) {
        return this.queueQuery(qb => qb.whereIn(field, values));
    }
    whereNotIn(field, values) {
        return this.queueQuery(qb => qb.whereNotIn(field, values));
    }
    whereLike(field, pattern) {
        return this.queueQuery(qb => qb.whereLike(field, pattern));
    }
    orLike(field, pattern) {
        return this.queueQuery(qb => qb.orLike(field, pattern));
    }
    whereNotLike(field, pattern) {
        return this.queueQuery(qb => qb.whereNotLike(field, pattern));
    }
    whereNull(field) {
        return this.queueQuery(qb => qb.whereNull(field));
    }
    whereNotNull(field) {
        return this.queueQuery(qb => qb.whereNotNull(field));
    }
    whereBetween(field, range) {
        return this.queueQuery(qb => qb.whereBetween(field, range));
    }
    whereNotBetween(field, range) {
        return this.queueQuery(qb => qb.whereNotBetween(field, range));
    }
    whereRaw(sql, bindings) {
        return this.queueQuery(qb => qb.whereRaw(sql, bindings));
    }
    whereInSubquery(field, callback) {
        return this.queueQuery(qb => qb.whereInSubquery(field, callback));
    }
    whereNotInSubquery(field, callback) {
        return this.queueQuery(qb => qb.whereNotInSubquery(field, callback));
    }
    whereExists(callback) {
        return this.queueQuery(qb => qb.whereExists(callback));
    }
    whereNotExists(callback) {
        return this.queueQuery(qb => qb.whereNotExists(callback));
    }
    groupStart() {
        return this.queueQuery(qb => qb.groupStart());
    }
    orGroupStart() {
        return this.queueQuery(qb => qb.orGroupStart());
    }
    groupEnd() {
        return this.queueQuery(qb => qb.groupEnd());
    }
    groupBy(...fields) {
        return this.queueQuery(qb => qb.groupBy(...fields));
    }
    having(...args) {
        return this.queueQuery(qb => qb.having(...args));
    }
    orHaving(...args) {
        return this.queueQuery(qb => qb.orHaving(...args));
    }
    havingGroupStart() {
        return this.queueQuery(qb => qb.havingGroupStart());
    }
    orHavingGroupStart() {
        return this.queueQuery(qb => qb.orHavingGroupStart());
    }
    havingGroupEnd() {
        return this.queueQuery(qb => qb.havingGroupEnd());
    }
    orderBy(field, direction = 'ASC') {
        return this.queueQuery(qb => qb.orderBy(field, direction));
    }
    orderByRaw(sql) {
        return this.queueQuery(qb => qb.orderByRaw(sql));
    }
    limit(n) {
        return this.queueQuery(qb => qb.limit(n));
    }
    offset(n) {
        return this.queueQuery(qb => qb.offset(n));
    }
    page(page, perPage) {
        return this.queueQuery(qb => qb.page(page, perPage));
    }
    // ── Builder Access ──
    query() {
        const builder = this.db.table(this.table);
        // Apply global scopes
        const skipAll = this._ignoredScopes.has('*');
        if (!skipAll) {
            for (const [name, scope] of Object.entries(this.globalScopes)) {
                if (!this._ignoredScopes.has(name)) {
                    scope(builder);
                }
            }
        }
        // Legacy soft-delete logic (kept for backward compatibility)
        if (this.softDelete && !this._withDeleted && !this._onlyDeleted) {
            builder.whereNull(this.deletedField);
        }
        if (this.softDelete && this._onlyDeleted) {
            builder.whereNotNull(this.deletedField);
        }
        this.resetIgnoredScopes();
        this.resetModifiers();
        return builder;
    }
    /** Return a builder with all queued model conditions applied. */
    builder() {
        try {
            return this.applyPendingQuery(this.query());
        }
        finally {
            this.resetQuery();
        }
    }
    /** Clear all queued model query operations. */
    resetQuery() {
        this._pendingQuery = [];
        return this;
    }
    /**
     * Fluent calls never mutate the shared model instance. Each call returns a
     * lightweight clone (prototype-linked to this model) that carries its own
     * queued operations, so concurrent chains cannot leak into each other.
     */
    queueQuery(operation) {
        const chain = Object.create(this);
        chain._pendingQuery = [...this._pendingQuery, operation];
        chain._ignoredScopes = new Set(this._ignoredScopes);
        chain._eagerLoad = [...this._eagerLoad];
        return chain;
    }
    applyPendingQuery(builder) {
        if (this._pendingQuery.length === 0)
            return builder;
        // Group user conditions so orWhere/orLike cannot bypass scopes or soft-delete.
        return builder.guardWhere(qb => {
            for (const operation of this._pendingQuery)
                operation(qb);
        });
    }
    /** Builder for write paths: base scopes plus any queued conditions. */
    writeQuery() {
        try {
            return this.applyPendingQuery(this.query());
        }
        finally {
            this.resetQuery();
        }
    }
    async runQuery(callback) {
        try {
            const builder = this.applyPendingQuery(this.query());
            return await callback(builder);
        }
        finally {
            this.resetQuery();
        }
    }
    // ── Result Modifiers ──
    withDeleted() {
        this._withDeleted = true;
        return this;
    }
    onlyDeleted() {
        this._onlyDeleted = true;
        return this;
    }
    // ── Batch & Pagination ──
    async chunk(size, callback) {
        await this.runQuery(async (base) => {
            let offset = 0;
            while (true) {
                const rows = await base.clone().limit(size).offset(offset).get();
                if (rows.length === 0)
                    break;
                await callback(rows);
                offset += size;
            }
        });
    }
    async paginate(page = 1, perPage = 20) {
        return this.runQuery(async (base) => {
            const total = await base.clone().countAllResults();
            const data = await base.clone().page(page, perPage).get();
            return {
                data,
                pagination: {
                    page,
                    perPage,
                    total,
                    lastPage: Math.ceil(total / perPage)
                }
            };
        });
    }
    // ── Aggregation ──
    async countAll() {
        return this.countAllResults();
    }
    async countAllResults(where) {
        return this.runQuery(async (builder) => {
            if (where)
                builder.where(where);
            return builder.countAllResults();
        });
    }
    // ── Validation ──
    errors() {
        return this._errors;
    }
    /**
     * Validate `data` against `validationRules`.
     * CI4-style contract: returns `true` when valid, `false` otherwise.
     * On failure, collected errors are available via `errors()`; nothing is thrown.
     * Use `validateOrFail()` if you prefer an exception-based flow.
     */
    async validate(data) {
        if (this.skipValidation)
            return true;
        this._errors = [];
        for (const [field, rules] of Object.entries(this.validationRules)) {
            const value = data[field];
            for (const rule of rules || []) {
                const ok = await Promise.resolve(rule.test(value, this.db));
                if (!ok) {
                    this._errors.push({
                        field,
                        rule: rule.name,
                        message: rule.message || `${String(field)} failed ${rule.name}`
                    });
                }
            }
        }
        return this._errors.length === 0;
    }
    /** Validate `data`; throws `ValidationFailedError` with `errors()` when invalid. */
    async validateOrFail(data) {
        if (await this.validate(data))
            return true;
        throw new errors_1.ValidationFailedError(this._errors);
    }
    // ── Callbacks ──
    // ── Callbacks ──
    async beforeInsert(data) { return data; }
    async afterInsert(data, id) { }
    async beforeUpdate(data, id) { return data; }
    async afterUpdate(data, affected) { }
    async beforeDelete(id) { return true; }
    async afterDelete(id, purge) { }
    // ── Sync Hooks ──
    async beforeSync(data, direction) { return data; }
    async afterSync(data, direction) { }
    async onConflict(local, remote) { return local; }
    // ── Event Helpers ──
    async emitEvent(event, data) {
        await BoltEvent_1.BoltEvent.emit(event, {
            event,
            table: this.table,
            data,
            timestamp: Date.now(),
        });
    }
    // ── Callback Runner ──
    async runCallbacks(event, ...args) {
        if (!this.allowCallbacks)
            return event === 'beforeDelete' ? true : args[0];
        const callbacks = this[`${event}Callbacks`];
        let result = args[0];
        for (const cb of callbacks) {
            const fn = typeof cb === 'string' ? this[cb].bind(this) : cb;
            if (typeof fn !== 'function')
                continue;
            const r = await Promise.resolve(fn(...args));
            if (event === 'beforeInsert' || event === 'beforeUpdate') {
                if (r !== undefined)
                    result = r;
            }
            else if (event === 'beforeDelete') {
                if (r === false)
                    return false;
            }
        }
        return result;
    }
    // ── Helpers ──
    filterAllowed(data) {
        if (!this.allowedFields || this.allowedFields.length === 0)
            return data;
        const filtered = {};
        for (const key of this.allowedFields) {
            if (key in data) {
                filtered[key] = data[key];
            }
        }
        return filtered;
    }
    stampInsert(data) {
        if (!this.timestamps)
            return data;
        const now = new Date().toISOString();
        return { ...data, [this.createdField]: now, [this.updatedField]: now };
    }
    stampUpdate(data) {
        if (!this.timestamps)
            return data;
        const now = new Date().toISOString();
        return { ...data, [this.updatedField]: now };
    }
    resetModifiers() {
        this._withDeleted = false;
        this._onlyDeleted = false;
    }
    resetIgnoredScopes() {
        this._ignoredScopes.clear();
    }
    /** Batch-fetch related rows and attach them to the primary result set. */
    async eagerLoadRelations(rows) {
        if (rows.length === 0 || this._eagerLoad.length === 0) {
            this._eagerLoad = [];
            return;
        }
        for (const name of this._eagerLoad) {
            const def = this.relations[name];
            if (!def)
                continue;
            if (def.type === 'belongsTo') {
                const ids = [...new Set(rows.map((r) => r[def.foreignKey]).filter(Boolean))];
                if (ids.length === 0)
                    continue;
                const placeholders = ids.map(() => '?').join(',');
                const related = await this.db.query(`SELECT * FROM "${def.table}" WHERE "id" IN (${placeholders})`, ids);
                const map = new Map(related.map((r) => [r.id, r]));
                for (const row of rows) {
                    row[name] = map.get(row[def.foreignKey]) ?? null;
                }
            }
            else if (def.type === 'hasMany') {
                const ids = [...new Set(rows.map((r) => r[this.primaryKey]).filter(Boolean))];
                if (ids.length === 0)
                    continue;
                const placeholders = ids.map(() => '?').join(',');
                const related = await this.db.query(`SELECT * FROM "${def.table}" WHERE "${def.foreignKey}" IN (${placeholders})`, ids);
                const map = new Map();
                for (const r of related) {
                    const key = r[def.foreignKey];
                    if (!map.has(key))
                        map.set(key, []);
                    map.get(key).push(r);
                }
                for (const row of rows) {
                    row[name] = map.get(row[this.primaryKey]) ?? [];
                }
            }
            else if (def.type === 'hasOne') {
                const ids = [...new Set(rows.map((r) => r[this.primaryKey]).filter(Boolean))];
                if (ids.length === 0)
                    continue;
                const placeholders = ids.map(() => '?').join(',');
                const related = await this.db.query(`SELECT * FROM "${def.table}" WHERE "${def.foreignKey}" IN (${placeholders})`, ids);
                const map = new Map(related.map((r) => [r[def.foreignKey], r]));
                for (const row of rows) {
                    row[name] = map.get(row[this.primaryKey]) ?? null;
                }
            }
        }
        this._eagerLoad = [];
    }
}
exports.BoltModel = BoltModel;
