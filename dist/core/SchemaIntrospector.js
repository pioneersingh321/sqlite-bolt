"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SchemaIntrospector = void 0;
class SchemaIntrospector {
    db;
    constructor(db) {
        this.db = db;
    }
    /** List all user tables (excludes sqlite_internal tables). */
    async tables() {
        const rows = await this.db.query(`SELECT name, sql FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name`);
        return rows.map((r) => ({ name: r.name, sql: r.sql ?? undefined }));
    }
    /** List all views. */
    async views() {
        const rows = await this.db.query(`SELECT name, sql FROM sqlite_master WHERE type='view' AND name NOT LIKE 'sqlite_%' ORDER BY name`);
        return rows.map((r) => ({ name: r.name, sql: r.sql ?? undefined }));
    }
    /** Get column metadata for a table. */
    async columns(tableName) {
        const rows = await this.db.query(`PRAGMA table_info("${tableName}")`);
        return rows.map((r) => ({
            cid: r.cid,
            name: r.name,
            type: r.type,
            notnull: Boolean(r.notnull),
            defaultValue: r.dflt_value,
            primaryKey: Boolean(r.pk),
        }));
    }
    /** Get index metadata for a table. */
    async indexes(tableName) {
        const list = await this.db.query(`PRAGMA index_list("${tableName}")`);
        const result = [];
        for (const idx of list) {
            const cols = await this.indexColumns(idx.name);
            result.push({
                name: idx.name,
                unique: Boolean(idx.unique),
                origin: idx.origin,
                partial: Boolean(idx.partial),
                columns: cols,
            });
        }
        return result;
    }
    /** Get column details for a specific index. */
    async indexColumns(indexName) {
        // Try PRAGMA index_xinfo first (SQLite 3.16+), fallback to index_info
        try {
            const rows = await this.db.query(`PRAGMA index_xinfo("${indexName}")`);
            return rows
                .filter((r) => r.key === 1)
                .map((r) => ({
                seqno: r.seqno,
                cid: r.cid,
                name: r.name,
                desc: Boolean(r.desc),
                coll: r.coll,
            }));
        }
        catch {
            const rows = await this.db.query(`PRAGMA index_info("${indexName}")`);
            return rows.map((r) => ({
                seqno: r.seqno,
                cid: r.cid,
                name: r.name,
            }));
        }
    }
    /** Get foreign key metadata for a table. */
    async foreignKeys(tableName) {
        const rows = await this.db.query(`PRAGMA foreign_key_list("${tableName}")`);
        return rows.map((r) => ({
            id: r.id,
            seq: r.seq,
            table: r.table,
            from: r.from,
            to: r.to,
            onUpdate: r.on_update,
            onDelete: r.on_delete,
            match: r.match,
        }));
    }
    /** Get comprehensive schema info for a single table. */
    async table(tableName) {
        const [meta, columns, indexes, foreignKeys] = await Promise.all([
            this.db
                .query(`SELECT sql FROM sqlite_master WHERE type='table' AND name=?`, [tableName])
                .then((r) => r[0]),
            this.columns(tableName),
            this.indexes(tableName),
            this.foreignKeys(tableName),
        ]);
        return {
            name: tableName,
            sql: meta?.sql ?? undefined,
            columns,
            indexes,
            foreignKeys,
        };
    }
    /** Get schema info for all user tables. */
    async allTables() {
        const tables = await this.tables();
        return Promise.all(tables.map((t) => this.table(t.name)));
    }
}
exports.SchemaIntrospector = SchemaIntrospector;
