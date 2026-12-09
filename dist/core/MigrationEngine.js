"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MigrationEngine = void 0;
const SchemaBuilder_1 = require("./SchemaBuilder");
const errors_1 = require("../errors");
class MigrationEngine {
    db;
    migrations;
    constructor(db, migrations) {
        this.db = db;
        this.migrations = migrations;
    }
    async run(targetVersion) {
        await this.ensureTable();
        const rows = await this.db.query('SELECT MAX(version) as version FROM _bolt_migrations');
        const current = rows[0]?.version || 0;
        if (current >= targetVersion)
            return;
        const pending = this.migrations
            .filter(m => m.version > current && m.version <= targetVersion)
            .sort((a, b) => a.version - b.version);
        for (const m of pending) {
            try {
                await m.up(new SchemaBuilder_1.SchemaBuilder(this.db), this.db);
                await this.db.execute('INSERT INTO _bolt_migrations (version, name, executed_at) VALUES (?, ?, ?)', [m.version, m.name || `migration_${m.version}`, new Date().toISOString()]);
            }
            catch (e) {
                throw new errors_1.MigrationError(`Migration ${m.version} failed: ${e.message}`);
            }
        }
    }
    async ensureTable() {
        await this.db.execute(`
      CREATE TABLE IF NOT EXISTS _bolt_migrations (
        version INTEGER PRIMARY KEY,
        name TEXT,
        executed_at TEXT
      )
    `);
    }
}
exports.MigrationEngine = MigrationEngine;
