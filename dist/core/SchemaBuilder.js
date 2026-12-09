"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TableAlter = exports.SchemaBuilder = exports.ReferenceBuilder = exports.ColumnBuilder = exports.TableDefinition = void 0;
class TableDefinition {
    columns = [];
    indexes = [];
    increments(name) {
        this.columns.push(`"${name}" INTEGER PRIMARY KEY AUTOINCREMENT`);
        return this;
    }
    string(name, length = 255) {
        return this.addColumn(name, `VARCHAR(${length})`);
    }
    text(name) {
        return this.addColumn(name, `TEXT`);
    }
    integer(name) {
        return this.addColumn(name, `INTEGER`);
    }
    decimal(name, precision = 10, scale = 2) {
        return this.addColumn(name, `DECIMAL(${precision}, ${scale})`);
    }
    boolean(name) {
        return this.addColumn(name, `INTEGER`); // SQLite boolean as 0/1
    }
    json(name) {
        return this.addColumn(name, `TEXT`); // Store JSON as text
    }
    enum(name, values) {
        return this.addColumn(name, `TEXT`).check(`"${name}" IN (${values.map(v => `'${v}'`).join(', ')})`);
    }
    timestamps() {
        this.columns.push(`"created_at" TEXT`);
        this.columns.push(`"updated_at" TEXT`);
        return this;
    }
    softDeletes() {
        this.columns.push(`"deleted_at" TEXT`);
        return this;
    }
    addColumn(name, type) {
        const builder = new ColumnBuilder(name, type);
        this.columns.push(builder);
        return builder;
    }
    compileCreate(table) {
        return `CREATE TABLE IF NOT EXISTS "${table}" (${this.columns.join(', ')})`;
    }
}
exports.TableDefinition = TableDefinition;
class ColumnBuilder {
    name;
    type;
    defs = [];
    _ref;
    constructor(name, type) {
        this.name = name;
        this.type = type;
    }
    notNullable() { this.defs.push('NOT NULL'); return this; }
    nullable() { this.defs.push('NULL'); return this; }
    default(value) { this.defs.push(`DEFAULT ${typeof value === 'string' ? `'${value}'` : value}`); return this; }
    unique() { this.defs.push('UNIQUE'); return this; }
    primary() { this.defs.push('PRIMARY KEY'); return this; }
    check(expression) { this.defs.push(`CHECK(${expression})`); return this; }
    index() { /* deferred to v1.1 */ return this; }
    references(column) {
        return new ReferenceBuilder(this, column);
    }
    setRef(ref) {
        this._ref = ref;
        return this;
    }
    toString() {
        let base = `"${this.name}" ${this.type} ${this.defs.join(' ')}`.trim();
        if (this._ref)
            base += ` ${this._ref}`;
        return base;
    }
}
exports.ColumnBuilder = ColumnBuilder;
class ReferenceBuilder {
    col;
    refColumn;
    constructor(col, refColumn) {
        this.col = col;
        this.refColumn = refColumn;
    }
    on(table) {
        this.col.setRef(`REFERENCES "${table}"("${this.refColumn}")`);
        return this.col;
    }
}
exports.ReferenceBuilder = ReferenceBuilder;
class SchemaBuilder {
    db;
    constructor(db) {
        this.db = db;
    }
    async createTable(name, callback) {
        const def = new TableDefinition();
        callback(def);
        await this.db.execute(def.compileCreate(name));
    }
    async dropTable(name) {
        await this.db.execute(`DROP TABLE IF EXISTS "${name}"`);
    }
    async alterTable(name, callback) {
        const def = new TableAlter(name);
        callback(def);
        for (const sql of def.compile()) {
            await this.db.execute(sql);
        }
    }
}
exports.SchemaBuilder = SchemaBuilder;
class TableAlter {
    table;
    ops = [];
    constructor(table) {
        this.table = table;
    }
    addColumn(name, type) {
        this.ops.push(`ALTER TABLE "${this.table}" ADD COLUMN "${name}" ${type}`);
        return this;
    }
    dropColumn(name) {
        // SQLite limited; use table recreate for full alter in production
        this.ops.push(`ALTER TABLE "${this.table}" DROP COLUMN "${name}"`);
        return this;
    }
    compile() { return this.ops; }
}
exports.TableAlter = TableAlter;
