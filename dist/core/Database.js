"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Database = void 0;
const QueryBuilder_1 = require("./QueryBuilder");
const Transaction_1 = require("./Transaction");
const MigrationEngine_1 = require("./MigrationEngine");
const SchemaIntrospector_1 = require("./SchemaIntrospector");
const ChangeTracker_1 = require("./ChangeTracker");
const CSVParser_1 = require("./CSVParser");
const NetworkStatus_1 = require("./NetworkStatus");
const BoltQueue_1 = require("./BoltQueue");
const SyncAdapter_1 = require("./SyncAdapter");
const BackgroundSync_1 = require("./BackgroundSync");
const Sanitizer_1 = require("./Sanitizer");
const errors_1 = require("../errors");
const Logger_1 = require("./Logger");
const BoltEvent_1 = require("./BoltEvent");
const SYSTEM_TABLES = new Set(['_bolt_changes', '_bolt_queue', '_bolt_sync_meta']);
class Database {
    driver;
    config;
    _open = false;
    introspect;
    network;
    tracker;
    _queue;
    _syncAdapter;
    _backgroundSync;
    unbindNetwork;
    logger;
    constructor(driver, config) {
        this.driver = driver;
        this.config = config;
        this.introspect = new SchemaIntrospector_1.SchemaIntrospector(this);
        this.network = new NetworkStatus_1.NetworkStatus();
        if (config.debug) {
            this.logger = new Logger_1.BoltLogger();
            this.logger.addHandler(Logger_1.consoleHandler);
        }
    }
    async open() {
        await this.driver.open();
        this._open = true;
        if (this.config.sync?.enabled) {
            this.tracker = new ChangeTracker_1.ChangeTracker(this);
            this._queue = new BoltQueue_1.BoltQueue(this);
            await this.tracker.init();
            await this._queue.init();
            this._syncAdapter = new SyncAdapter_1.SyncAdapter(this, this.config.sync, this.network, this.tracker);
            await this._syncAdapter.init();
            if (this.config.sync.autoSync) {
                this.unbindNetwork = this.network.onChange((online) => {
                    if (online)
                        this._syncAdapter?.sync().catch(() => { });
                });
            }
            if (this.config.sync.syncInterval) {
                this._backgroundSync = new BackgroundSync_1.BackgroundSync(this._syncAdapter, {
                    intervalMs: this.config.sync.syncInterval,
                    enabled: true,
                });
                this._backgroundSync.start().catch(() => { });
            }
        }
    }
    isOpen() {
        return this._open && this.driver.isOpen();
    }
    async close() {
        this.unbindNetwork?.();
        this._backgroundSync?.stop();
        await this.driver.close();
        this._open = false;
    }
    /** Delete and clear underlying database storage (if supported by driver). */
    async deleteDatabase() {
        await this.close();
        if (this.driver.deleteDatabase) {
            await this.driver.deleteDatabase();
        }
    }
    /** Force-persist database state (no-op for drivers that don't support it). */
    async persist() {
        if (this.driver.persist) {
            await this.driver.persist();
        }
    }
    table(name) {
        return new QueryBuilder_1.QueryBuilder(this, name);
    }
    async ping() {
        const start = Date.now();
        await this.query('SELECT 1');
        return { ok: true, latencyMs: Date.now() - start };
    }
    async isHealthy() {
        try {
            await this.ping();
            return true;
        }
        catch {
            return false;
        }
    }
    async query(sql, params) {
        const normalized = params ? (0, Sanitizer_1.normalizeParams)(params) : params;
        await BoltEvent_1.BoltEvent.emit('db.beforeQuery', { event: 'db.beforeQuery', table: '', data: { sql, params: normalized }, timestamp: Date.now() });
        const result = await this.withRetry(() => this.logger
            ? this.logger.timeAsync('query', sql, normalized, () => this.driver.query(sql, normalized))
            : this.driver.query(sql, normalized));
        await BoltEvent_1.BoltEvent.emit('db.afterQuery', { event: 'db.afterQuery', table: '', data: { sql, params: normalized, result }, timestamp: Date.now() });
        return result;
    }
    async explain(sql, params) {
        return this.query(`EXPLAIN QUERY PLAN ${sql}`, params);
    }
    async execute(sql, params) {
        const normalized = params ? (0, Sanitizer_1.normalizeParams)(params) : params;
        await BoltEvent_1.BoltEvent.emit('db.beforeExecute', { event: 'db.beforeExecute', table: '', data: { sql, params: normalized }, timestamp: Date.now() });
        const result = await this.withRetry(() => this.logger
            ? this.logger.timeAsync('execute', sql, normalized, () => this.driver.execute(sql, normalized))
            : this.driver.execute(sql, normalized));
        await BoltEvent_1.BoltEvent.emit('db.afterExecute', { event: 'db.afterExecute', table: '', data: { sql, params: normalized, result }, timestamp: Date.now() });
        if (this.tracker && this.config.sync?.enabled) {
            const writeInfo = (0, ChangeTracker_1.parseWriteOperation)(sql);
            if (writeInfo && !SYSTEM_TABLES.has(writeInfo.table)) {
                await this.tracker.trackExecute(sql, result);
            }
        }
        return result;
    }
    async transaction(fn) {
        const trx = new Transaction_1.Transaction(this.driver);
        await trx.begin();
        try {
            const result = await fn(trx);
            await trx.commit();
            return result;
        }
        catch (e) {
            await trx.rollback();
            throw e;
        }
    }
    async migrate() {
        if (this.config.migrations && this.config.migrations.length > 0) {
            const engine = new MigrationEngine_1.MigrationEngine(this, this.config.migrations);
            await engine.run(this.config.version || 1);
            await this.persist();
        }
    }
    /** Explicitly track a change (used by BoltModel for enriched row_id tracking). */
    async trackChange(op, table, rowId, checksum, payload) {
        if (this.tracker && !SYSTEM_TABLES.has(table)) {
            await this.tracker.track(op, table, rowId, checksum, payload);
        }
    }
    /** Get current sync status. */
    async syncStatus() {
        const pending = this.tracker ? await this.tracker.countPending() : 0;
        const lastSyncRaw = this._syncAdapter
            ? await this._syncAdapter.getMeta('lastSync')
            : null;
        const lastSync = lastSyncRaw ? new Date(Number(lastSyncRaw)) : null;
        return { pending, lastSync, conflicts: 0, online: this.network.isOnline() };
    }
    /** Trigger a manual sync (push + pull). */
    async sync() {
        if (!this._syncAdapter) {
            return { pushed: 0, pulled: 0, conflicts: 0, errors: ['Sync not enabled'] };
        }
        return this._syncAdapter.sync();
    }
    /** Access the offline queue (only available when sync is enabled). */
    getQueue() {
        return this._queue;
    }
    // ── Data Seeding ──
    /** Bulk insert rows from a JSON array into a table. */
    async seedFromJSON(data, table) {
        if (data.length === 0)
            return 0;
        const fields = Object.keys(data[0]);
        const placeholders = fields.map(() => '?').join(', ');
        const columns = fields.map((f) => `"${f}"`).join(', ');
        const sql = `INSERT INTO "${table}" (${columns}) VALUES (${placeholders})`;
        let total = 0;
        for (const row of data) {
            const values = fields.map((f) => row[f]);
            const result = await this.execute(sql, values);
            total += result.changes;
        }
        return total;
    }
    /** Parse CSV and insert rows into a table. */
    async seedFromCSV(csv, table, options) {
        const rows = (0, CSVParser_1.csvToObjects)(csv, options);
        return this.seedFromJSON(rows, table);
    }
    // ── Export / Import ──
    /** Export selected tables (or all user tables) to JSON. */
    async exportToJSON(tables) {
        const targets = tables?.length
            ? tables
            : (await this.introspect.tables()).map((t) => t.name).filter((n) => !n.startsWith('_bolt_'));
        const result = {};
        for (const table of targets) {
            result[table] = await this.query(`SELECT * FROM "${table}"`);
        }
        return result;
    }
    /** Import tables from a JSON dump. */
    async importFromJSON(data, options = {}) {
        let inserted = 0;
        const errors = [];
        for (const [table, rows] of Object.entries(data)) {
            if (options.clearBeforeImport) {
                try {
                    await this.execute(`DELETE FROM "${table}"`);
                }
                catch (e) {
                    errors.push(`Failed to clear ${table}: ${e.message}`);
                    if (!options.skipErrors)
                        throw new Error(errors[errors.length - 1]);
                    continue;
                }
            }
            for (const row of rows) {
                try {
                    const fields = Object.keys(row);
                    const placeholders = fields.map(() => '?').join(', ');
                    const columns = fields.map((f) => `"${f}"`).join(', ');
                    const sql = `INSERT INTO "${table}" (${columns}) VALUES (${placeholders})`;
                    const result = await this.execute(sql, Object.values(row));
                    inserted += result.changes;
                }
                catch (e) {
                    errors.push(`Import failed for ${table}: ${e.message}`);
                    if (!options.skipErrors)
                        throw new Error(errors[errors.length - 1]);
                }
            }
        }
        return { inserted, errors };
    }
    async withRetry(fn) {
        const cfg = this.config.retry;
        const maxRetries = cfg?.maxRetries ?? 3;
        const delayMs = cfg?.delayMs ?? 100;
        const backoff = cfg?.backoff ?? 'exponential';
        let lastError;
        for (let attempt = 0; attempt <= maxRetries; attempt++) {
            try {
                return await fn();
            }
            catch (e) {
                if (e instanceof errors_1.DatabaseLockedError && attempt < maxRetries) {
                    const wait = backoff === 'exponential' ? delayMs * Math.pow(2, attempt) : delayMs * (attempt + 1);
                    await new Promise((r) => setTimeout(r, wait));
                    lastError = e;
                    continue;
                }
                throw e;
            }
        }
        throw lastError;
    }
}
exports.Database = Database;
