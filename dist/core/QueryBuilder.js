"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.QueryBuilder = void 0;
const errors_1 = require("../errors");
const Sanitizer_1 = require("./Sanitizer");
class QueryBuilder {
    db;
    _table;
    _select = [];
    _where = [];
    _join = [];
    _orderBy = [];
    _groupBy = [];
    _having = [];
    _limit;
    _offset;
    _distinct = false;
    _set = {};
    _mapper;
    constructor(db, _table) {
        this.db = db;
        this._table = _table;
        this._table = (0, Sanitizer_1.sanitizeIdentifier)(this._table);
    }
    // ── Selection ──
    select(...fields) {
        this._select.push(...fields);
        return this;
    }
    selectMax(field, alias) {
        this._select.push(`MAX("${(0, Sanitizer_1.sanitizeIdentifier)(field)}")${alias ? ` AS "${(0, Sanitizer_1.sanitizeIdentifier)(alias)}"` : ''}`);
        return this;
    }
    selectMin(field, alias) {
        this._select.push(`MIN("${(0, Sanitizer_1.sanitizeIdentifier)(field)}")${alias ? ` AS "${(0, Sanitizer_1.sanitizeIdentifier)(alias)}"` : ''}`);
        return this;
    }
    selectAvg(field, alias) {
        this._select.push(`AVG("${(0, Sanitizer_1.sanitizeIdentifier)(field)}")${alias ? ` AS "${(0, Sanitizer_1.sanitizeIdentifier)(alias)}"` : ''}`);
        return this;
    }
    selectSum(field, alias) {
        this._select.push(`SUM("${(0, Sanitizer_1.sanitizeIdentifier)(field)}")${alias ? ` AS "${(0, Sanitizer_1.sanitizeIdentifier)(alias)}"` : ''}`);
        return this;
    }
    distinct() {
        this._distinct = true;
        return this;
    }
    /** Post-process each result row through a mapper function. */
    map(fn) {
        const cloned = this.clone();
        cloned._mapper = fn;
        return cloned;
    }
    /** Apply a reusable scope function directly to the query builder. */
    scope(fn) {
        fn(this);
        return this;
    }
    // ── From ──
    from(table) {
        this._table = (0, Sanitizer_1.sanitizeIdentifier)(table);
        return this;
    }
    table(table) {
        return this.from(table);
    }
    // ── Joins ──
    join(table, on, type = 'INNER') {
        this._join.push({ table, on, type });
        return this;
    }
    leftJoin(table, on) { return this.join(table, on, 'LEFT'); }
    rightJoin(table, on) { return this.join(table, on, 'RIGHT'); }
    innerJoin(table, on) { return this.join(table, on, 'INNER'); }
    where(...args) {
        if (args.length === 1 && typeof args[0] === 'object') {
            for (const [k, v] of Object.entries(args[0])) {
                this._where.push({ type: 'and', field: k, operator: '=', value: v });
            }
        }
        else if (args.length === 2) {
            this._where.push({ type: 'and', field: args[0], operator: '=', value: args[1] });
        }
        else if (args.length === 3) {
            this._where.push({ type: 'and', field: args[0], operator: args[1], value: args[2] });
        }
        return this;
    }
    orWhere(...args) {
        if (args.length === 2) {
            this._where.push({ type: 'or', field: args[0], operator: '=', value: args[1] });
        }
        else if (args.length === 3) {
            this._where.push({ type: 'or', field: args[0], operator: args[1], value: args[2] });
        }
        return this;
    }
    whereIn(field, values) {
        this._where.push({ type: 'and', field, operator: 'IN', value: values });
        return this;
    }
    whereNotIn(field, values) {
        this._where.push({ type: 'and', field, operator: 'NOT IN', value: values });
        return this;
    }
    whereLike(field, pattern) {
        this._where.push({ type: 'and', field, operator: 'LIKE', value: pattern });
        return this;
    }
    orLike(field, pattern) {
        this._where.push({ type: 'or', field, operator: 'LIKE', value: pattern });
        return this;
    }
    whereNotLike(field, pattern) {
        this._where.push({ type: 'and', field, operator: 'NOT LIKE', value: pattern });
        return this;
    }
    whereNull(field) {
        this._where.push({ type: 'and', field, operator: 'IS NULL' });
        return this;
    }
    whereNotNull(field) {
        this._where.push({ type: 'and', field, operator: 'IS NOT NULL' });
        return this;
    }
    whereBetween(field, range) {
        this._where.push({ type: 'and', field, operator: 'BETWEEN', value: range });
        return this;
    }
    whereNotBetween(field, range) {
        this._where.push({ type: 'and', field, operator: 'NOT BETWEEN', value: range });
        return this;
    }
    whereRaw(sql, bindings) {
        this._where.push({ type: 'and', field: sql, operator: 'RAW', raw: true, rawBindings: bindings });
        return this;
    }
    whereInSubquery(field, callback) {
        const { sql, params } = this.buildSubquery(callback);
        this._where.push({ type: 'and', field, operator: 'IN SUBQUERY', subquery: sql, subqueryParams: params });
        return this;
    }
    whereNotInSubquery(field, callback) {
        const { sql, params } = this.buildSubquery(callback);
        this._where.push({ type: 'and', field, operator: 'NOT IN SUBQUERY', subquery: sql, subqueryParams: params });
        return this;
    }
    whereExists(callback) {
        const { sql, params } = this.buildSubquery(callback);
        this._where.push({ type: 'and', field: '', operator: 'EXISTS', subquery: sql, subqueryParams: params });
        return this;
    }
    whereNotExists(callback) {
        const { sql, params } = this.buildSubquery(callback);
        this._where.push({ type: 'and', field: '', operator: 'NOT EXISTS', subquery: sql, subqueryParams: params });
        return this;
    }
    // ── Group / Having / Order ──
    groupBy(...fields) {
        this._groupBy.push(...fields.map(f => `"${(0, Sanitizer_1.sanitizeIdentifier)(f)}"`));
        return this;
    }
    having(...args) {
        if (args.length === 2) {
            this._having.push({ type: 'and', field: args[0], operator: '=', value: args[1] });
        }
        else if (args.length === 3) {
            this._having.push({ type: 'and', field: args[0], operator: args[1], value: args[2] });
        }
        return this;
    }
    orHaving(field, value) {
        this._having.push({ type: 'or', field, operator: '=', value });
        return this;
    }
    orderBy(field, direction = 'ASC') {
        this._orderBy.push(`"${(0, Sanitizer_1.sanitizeIdentifier)(field)}" ${direction}`);
        return this;
    }
    orderByRaw(sql) {
        this._orderBy.push(sql);
        return this;
    }
    // ── Pagination ──
    limit(n) {
        this._limit = n;
        return this;
    }
    offset(n) {
        this._offset = n;
        return this;
    }
    page(page, perPage) {
        this._limit = perPage;
        this._offset = (page - 1) * perPage;
        return this;
    }
    // ── Insert / Update / Delete setters ──
    insert(data) {
        const { sql, params } = this.compileInsert(data);
        return this.db.execute(sql, params).then(r => r.lastId ?? r.changes);
    }
    async insertBatch(data, batchSize = 100) {
        if (data.length === 0)
            return 0;
        let total = 0;
        for (let i = 0; i < data.length; i += batchSize) {
            const chunk = data.slice(i, i + batchSize);
            const { sql, params } = this.compileInsertBatch(chunk);
            await this.runInTransaction(async () => {
                const result = await this.db.execute(sql, params);
                total += result.changes;
            });
        }
        return total;
    }
    async updateBatch(data, whereField, batchSize = 100) {
        const safeWhere = (0, Sanitizer_1.sanitizeIdentifier)(whereField);
        if (data.length === 0)
            return 0;
        let total = 0;
        for (let i = 0; i < data.length; i += batchSize) {
            const chunk = data.slice(i, i + batchSize);
            await this.runInTransaction(async () => {
                for (const row of chunk) {
                    const whereValue = row[safeWhere];
                    const payload = { ...row };
                    delete payload[safeWhere];
                    const fields = Object.keys(payload).map(Sanitizer_1.sanitizeIdentifier);
                    const values = Object.values(payload);
                    const setClause = fields.map(f => `"${f}" = ?`).join(', ');
                    const sql = `UPDATE "${this._table}" SET ${setClause} WHERE "${safeWhere}" = ?`;
                    const result = await this.db.execute(sql, [...values, whereValue]);
                    total += result.changes;
                }
            });
        }
        return total;
    }
    set(...args) {
        if (args.length === 2) {
            this._set[args[0]] = args[1];
        }
        else if (args.length === 1 && typeof args[0] === 'object') {
            Object.assign(this._set, args[0]);
        }
        return this;
    }
    update(where) {
        if (where)
            this.where(where);
        const { sql, params } = this.compileUpdate();
        return this.db.execute(sql, params).then(r => r.changes);
    }
    delete(where) {
        if (where)
            this.where(where);
        const { sql, params } = this.compileDelete();
        return this.db.execute(sql, params).then(r => r.changes);
    }
    replace(data) {
        const fields = Object.keys(data).map(Sanitizer_1.sanitizeIdentifier);
        const values = Object.values(data);
        const sql = `REPLACE INTO "${this._table}" (${fields.map(f => `"${f}"`).join(', ')}) VALUES (${fields.map(() => '?').join(', ')})`;
        return this.db.execute(sql, values).then(r => r.changes);
    }
    upsert(data, uniqueField) {
        const safeUnique = (0, Sanitizer_1.sanitizeIdentifier)(uniqueField);
        const fields = Object.keys(data).map(Sanitizer_1.sanitizeIdentifier);
        const values = Object.values(data);
        const updates = fields.filter(f => f !== safeUnique).map(f => `"${f}" = excluded."${f}"`).join(', ');
        const sql = `INSERT INTO "${this._table}" (${fields.map(f => `"${f}"`).join(', ')}) VALUES (${fields.map(() => '?').join(', ')}) ON CONFLICT("${safeUnique}") DO UPDATE SET ${updates}`;
        return this.db.execute(sql, values).then(r => r.changes);
    }
    // ── Execution ──
    explain() {
        const { sql, params } = this.compileSelect();
        return this.db.query(`EXPLAIN QUERY PLAN ${sql}`, params);
    }
    get() {
        const { sql, params } = this.compileSelect();
        return this.db.query(sql, params).then(rows => this._mapper ? rows.map(this._mapper) : rows);
    }
    getWhere(where) {
        return this.where(where).get();
    }
    first() {
        this._limit = 1;
        return this.get().then(rows => rows[0] ?? null);
    }
    countAllResults() {
        const cloned = this.clone();
        cloned._select = ['COUNT(*) as count'];
        return cloned.first().then(row => row?.count ?? 0);
    }
    // ── Debug ──
    getCompiledSelect() {
        return this.compileSelect().sql;
    }
    getCompiledInsert(data) {
        return this.compileInsert(data).sql;
    }
    getCompiledUpdate() {
        return this.compileUpdate().sql;
    }
    getCompiledDelete() {
        return this.compileDelete().sql;
    }
    reset() {
        this._select = [];
        this._where = [];
        this._join = [];
        this._orderBy = [];
        this._groupBy = [];
        this._having = [];
        this._limit = undefined;
        this._offset = undefined;
        this._distinct = false;
        this._set = {};
        this._mapper = undefined;
        return this;
    }
    clone() {
        const cloned = new QueryBuilder(this.db, this._table);
        cloned._select = [...this._select];
        cloned._where = [...this._where];
        cloned._join = [...this._join];
        cloned._orderBy = [...this._orderBy];
        cloned._groupBy = [...this._groupBy];
        cloned._having = [...this._having];
        cloned._limit = this._limit;
        cloned._offset = this._offset;
        cloned._distinct = this._distinct;
        cloned._set = { ...this._set };
        cloned._mapper = this._mapper;
        return cloned;
    }
    async runInTransaction(fn) {
        await this.db.execute('BEGIN TRANSACTION');
        try {
            const result = await fn();
            await this.db.execute('COMMIT');
            return result;
        }
        catch (e) {
            await this.db.execute('ROLLBACK');
            throw e;
        }
    }
    compileInsertBatch(data) {
        const fields = Object.keys(data[0]).map(Sanitizer_1.sanitizeIdentifier);
        const placeholders = data
            .map(() => `(${fields.map(() => '?').join(', ')})`)
            .join(', ');
        const params = data.flatMap(row => fields.map(f => row[f]));
        const sql = `INSERT INTO "${this._table}" (${fields.map(f => `"${f}"`).join(', ')}) VALUES ${placeholders}`;
        return { sql, params };
    }
    // ── Compilers ──
    compileSelect() {
        const distinct = this._distinct ? 'DISTINCT ' : '';
        const fields = this._select.length > 0 ? this._select.join(', ') : '*';
        const joins = this._join.map(j => `${j.type} JOIN "${j.table}" ON ${j.on}`).join(' ');
        const where = this.compileClauses(this._where);
        const groupBy = this._groupBy.length > 0 ? `GROUP BY ${this._groupBy.join(', ')}` : '';
        const having = this.compileClauses(this._having, true);
        const orderBy = this._orderBy.length > 0 ? `ORDER BY ${this._orderBy.join(', ')}` : '';
        const limit = this._limit !== undefined ? `LIMIT ${this._limit}` : '';
        const offset = this._offset !== undefined ? `OFFSET ${this._offset}` : '';
        const sql = [
            `SELECT ${distinct}${fields}`,
            `FROM "${this._table}"`,
            joins,
            where.sql,
            groupBy,
            having.sql,
            orderBy,
            limit,
            offset
        ].filter(Boolean).join(' ');
        return { sql, params: [...where.params, ...having.params] };
    }
    compileInsert(data) {
        const fields = Object.keys(data).map(Sanitizer_1.sanitizeIdentifier);
        const values = Object.values(data);
        const sql = `INSERT INTO "${this._table}" (${fields.map(f => `"${f}"`).join(', ')}) VALUES (${fields.map(() => '?').join(', ')})`;
        return { sql, params: values };
    }
    compileUpdate() {
        const setFields = Object.keys(this._set).map(Sanitizer_1.sanitizeIdentifier);
        if (setFields.length === 0)
            throw new errors_1.QueryError('No data to update. Use set() first.');
        const setClause = setFields.map(f => `"${f}" = ?`).join(', ');
        const setParams = Object.values(this._set);
        const where = this.compileClauses(this._where);
        const sql = [`UPDATE "${this._table}" SET ${setClause}`, where.sql].filter(Boolean).join(' ');
        return { sql, params: [...setParams, ...where.params] };
    }
    compileDelete() {
        const where = this.compileClauses(this._where);
        const sql = [`DELETE FROM "${this._table}"`, where.sql].filter(Boolean).join(' ');
        return { sql, params: where.params };
    }
    buildSubquery(callback) {
        const qb = new QueryBuilder(this.db, '');
        callback(qb);
        return qb.compileSelect();
    }
    compileClauses(clauses, isHaving = false) {
        if (clauses.length === 0)
            return { sql: '', params: [] };
        const parts = [];
        const params = [];
        for (const c of clauses) {
            const prefix = c.type === 'or' ? 'OR' : 'AND';
            if (c.raw) {
                parts.push(`${prefix} (${c.field})`);
                if (c.rawBindings)
                    params.push(...c.rawBindings);
            }
            else if (c.operator === 'IN' || c.operator === 'NOT IN') {
                const ph = c.value.map(() => '?').join(', ');
                parts.push(`${prefix} "${(0, Sanitizer_1.sanitizeIdentifier)(c.field)}" ${c.operator} (${ph})`);
                params.push(...c.value);
            }
            else if (c.operator === 'BETWEEN' || c.operator === 'NOT BETWEEN') {
                parts.push(`${prefix} "${(0, Sanitizer_1.sanitizeIdentifier)(c.field)}" ${c.operator} ? AND ?`);
                params.push(c.value[0], c.value[1]);
            }
            else if (c.operator === 'IS NULL' || c.operator === 'IS NOT NULL') {
                parts.push(`${prefix} "${(0, Sanitizer_1.sanitizeIdentifier)(c.field)}" ${c.operator}`);
            }
            else if (c.operator === 'IN SUBQUERY' || c.operator === 'NOT IN SUBQUERY') {
                parts.push(`${prefix} "${(0, Sanitizer_1.sanitizeIdentifier)(c.field)}" ${c.operator === 'IN SUBQUERY' ? 'IN' : 'NOT IN'} (${c.subquery})`);
                if (c.subqueryParams)
                    params.push(...c.subqueryParams);
            }
            else if (c.operator === 'EXISTS' || c.operator === 'NOT EXISTS') {
                parts.push(`${prefix} ${c.operator} (${c.subquery})`);
                if (c.subqueryParams)
                    params.push(...c.subqueryParams);
            }
            else {
                parts.push(`${prefix} "${(0, Sanitizer_1.sanitizeIdentifier)(c.field)}" ${c.operator} ?`);
                params.push(c.value);
            }
        }
        let sql = parts.join(' ');
        if (sql.startsWith('AND '))
            sql = sql.slice(4);
        if (sql.startsWith('OR '))
            sql = sql.slice(3);
        return { sql: `${isHaving ? 'HAVING' : 'WHERE'} ${sql}`, params };
    }
}
exports.QueryBuilder = QueryBuilder;
