"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CapacitorDriver = void 0;
const Driver_1 = require("./Driver");
const errors_1 = require("../errors");
// Peer dependency: @capacitor-community/sqlite
const sqlite_1 = require("@capacitor-community/sqlite");
class CapacitorDriver extends Driver_1.Driver {
    sqlite;
    db;
    config;
    _isOpen = false;
    constructor(config) {
        super();
        this.config = config;
        this.sqlite = new sqlite_1.SQLiteConnection(sqlite_1.CapacitorSQLite);
    }
    async open() {
        try {
            // initWebStore is only required for web platform (jeep-sqlite/IndexedDB).
            // Native iOS/Android do not implement this method.
            try {
                await this.sqlite.initWebStore();
            }
            catch (e) {
                if (!e.message?.includes('not implemented'))
                    throw e;
            }
            this.db = await this.sqlite.createConnection(this.config.dbName, this.config.encrypted || false, this.config.encrypted ? 'secret' : 'no-encryption', this.config.version || 1, false);
            await this.db.open();
            this._isOpen = true;
        }
        catch (e) {
            if (e.message?.includes('jeep-sqlite')) {
                throw new errors_1.ConnectionError(`Web platform requires jeep-sqlite. ` +
                    `Install it (npm install jeep-sqlite) and add <jeep-sqlite></jeep-sqlite> to your DOM. ` +
                    `Original error: ${e.message}`);
            }
            throw new errors_1.ConnectionError(`Failed to open ${this.config.dbName}: ${e.message}`);
        }
    }
    async close() {
        if (this.db) {
            await this.db.close();
            await this.sqlite.closeConnection(this.config.dbName, false);
            this._isOpen = false;
            this.db = undefined;
        }
    }
    isOpen() {
        return this._isOpen && !!this.db;
    }
    async query(sql, params) {
        if (!this.db)
            throw new errors_1.ConnectionError('Database not open');
        try {
            const result = await this.db.query(sql, params || []);
            return (result.values || []);
        }
        catch (e) {
            throw this.classifyError(e.message, sql, params);
        }
    }
    async execute(sql, params) {
        if (!this.db)
            throw new errors_1.ConnectionError('Database not open');
        try {
            const result = await this.db.run(sql, params || [], false);
            return {
                changes: result.changes?.changes || 0,
                lastId: result.changes?.lastId
            };
        }
        catch (e) {
            throw this.classifyError(e.message, sql, params);
        }
    }
    classifyError(message, sql, params) {
        const m = message.toLowerCase();
        if (m.includes('database is locked') || m.includes('busy')) {
            return new errors_1.DatabaseLockedError(message);
        }
        return new errors_1.QueryError(message, sql, params);
    }
    async beginTransaction() {
        await this.execute('BEGIN TRANSACTION');
    }
    async commit() {
        await this.execute('COMMIT');
    }
    async rollback() {
        await this.execute('ROLLBACK');
    }
}
exports.CapacitorDriver = CapacitorDriver;
