"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.WebDriver = void 0;
const Driver_1 = require("./Driver");
const errors_1 = require("../errors");
const IDB_STORE_DATA = 'data';
const IDB_STORE_TABLES = 'tables';
const IDB_KEY = 'sqlite';
async function idbOpen(dbName) {
    return new Promise((resolve, reject) => {
        const req = indexedDB.open(dbName, 1);
        req.onerror = () => reject(req.error);
        req.onsuccess = () => resolve(req.result);
        req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains(IDB_STORE_DATA)) {
                db.createObjectStore(IDB_STORE_DATA);
            }
            if (!db.objectStoreNames.contains(IDB_STORE_TABLES)) {
                db.createObjectStore(IDB_STORE_TABLES);
            }
        };
    });
}
async function idbGet(dbName) {
    const db = await idbOpen(dbName);
    return new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE_DATA, 'readonly');
        const store = tx.objectStore(IDB_STORE_DATA);
        const req = store.get(IDB_KEY);
        req.onsuccess = async () => {
            const val = req.result;
            if (val instanceof ArrayBuffer)
                resolve(new Uint8Array(val));
            else if (val instanceof Uint8Array)
                resolve(val);
            else {
                // Fallback migration check from legacy 'sqlite-bolt' database store
                try {
                    const legacyDbReq = indexedDB.open('sqlite-bolt', 1);
                    legacyDbReq.onsuccess = () => {
                        const lDb = legacyDbReq.result;
                        if (lDb.objectStoreNames.contains('databases')) {
                            const lTx = lDb.transaction('databases', 'readonly');
                            const lStore = lTx.objectStore('databases');
                            const lReq = lStore.get(dbName);
                            lReq.onsuccess = () => {
                                const lVal = lReq.result;
                                if (lVal instanceof ArrayBuffer)
                                    resolve(new Uint8Array(lVal));
                                else if (lVal instanceof Uint8Array)
                                    resolve(lVal);
                                else
                                    resolve(undefined);
                            };
                            lReq.onerror = () => resolve(undefined);
                        }
                        else {
                            resolve(undefined);
                        }
                    };
                    legacyDbReq.onerror = () => resolve(undefined);
                }
                catch {
                    resolve(undefined);
                }
            }
        };
        req.onerror = () => reject(req.error);
    });
}
async function idbSet(dbName, value, sqliteDbInstance) {
    const db = await idbOpen(dbName);
    return new Promise((resolve, reject) => {
        const tx = db.transaction([IDB_STORE_DATA, IDB_STORE_TABLES], 'readwrite');
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        const dataStore = tx.objectStore(IDB_STORE_DATA);
        dataStore.put(value, IDB_KEY);
        if (sqliteDbInstance) {
            try {
                const tablesStore = tx.objectStore(IDB_STORE_TABLES);
                const tblStmt = sqliteDbInstance.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'");
                while (tblStmt.step()) {
                    const row = tblStmt.getAsObject();
                    if (row.name) {
                        const tableName = String(row.name);
                        const rows = [];
                        const rStmt = sqliteDbInstance.prepare(`SELECT * FROM "${tableName}"`);
                        while (rStmt.step()) {
                            rows.push(rStmt.getAsObject());
                        }
                        rStmt.free();
                        tablesStore.put(rows, tableName);
                    }
                }
                tblStmt.free();
            }
            catch {
                // Ignore table inspection errors during store update
            }
        }
    });
}
async function idbDelete(dbName) {
    return new Promise((resolve) => {
        try {
            const req = indexedDB.deleteDatabase(dbName);
            req.onsuccess = () => resolve();
            req.onerror = () => resolve();
            req.onblocked = () => resolve();
        }
        catch {
            resolve();
        }
    });
}
class WebDriver extends Driver_1.Driver {
    SQL;
    db;
    config;
    _isOpen = false;
    _opfsAvailable = false;
    constructor(config) {
        super();
        this.config = config;
    }
    async open() {
        try {
            const { default: initSqlJs } = await Promise.resolve().then(() => __importStar(require('sql.js')));
            this.SQL = await initSqlJs({
                locateFile: (file) => {
                    const base = this.config.sqlJsWasmPath || this.config.dbLocation || '';
                    return base ? `${base.replace(/\/$/, '')}/${file}` : `/${file}`;
                }
            });
            this._opfsAvailable = typeof navigator !== 'undefined' && 'storage' in navigator && 'getDirectory' in navigator.storage;
            const saved = await this.load();
            this.db = new this.SQL.Database(saved);
            this._isOpen = true;
            if (this.config.debug) {
                console.log(`[Bolt] WebDriver opened ${this.config.dbName}`, saved ? `(${saved.byteLength} bytes)` : '(fresh)');
            }
        }
        catch (e) {
            const msg = e.message || String(e);
            if (msg.includes('wasm') || msg.includes('WebAssembly')) {
                throw new errors_1.ConnectionError(`Failed to load sql.js WASM for ${this.config.dbName}. ` +
                    `Copy sql-wasm.wasm from node_modules/sql.js/dist/ to your public directory and set ` +
                    `sqlJsWasmPath in BoltConfig. Original error: ${msg}`);
            }
            throw new errors_1.ConnectionError(`Failed to open ${this.config.dbName}: ${msg}`);
        }
    }
    async close() {
        if (this.db) {
            await this.save();
            this.db.close();
            this.db = undefined;
            this._isOpen = false;
        }
    }
    async deleteDatabase() {
        if (this.db) {
            try {
                this.db.close();
            }
            catch { }
            this.db = undefined;
            this._isOpen = false;
        }
        await idbDelete(this.config.dbName);
        if (this._opfsAvailable) {
            await this.deleteOPFS(this.config.dbName);
        }
        if (this.config.debug) {
            console.log(`[Bolt] WebDriver deleted database ${this.config.dbName}`);
        }
    }
    isOpen() {
        return this._isOpen && !!this.db;
    }
    async query(sql, params) {
        if (!this.db)
            throw new errors_1.ConnectionError('Database not open');
        try {
            const stmt = this.db.prepare(sql, params || []);
            const rows = [];
            while (stmt.step()) {
                rows.push(stmt.getAsObject());
            }
            stmt.free();
            return rows;
        }
        catch (e) {
            throw this.classifyError(e.message, sql, params);
        }
    }
    async execute(sql, params) {
        if (!this.db)
            throw new errors_1.ConnectionError('Database not open');
        try {
            this.db.run(sql, params || []);
            const changes = this.db.getRowsModified();
            let lastId;
            if (/^\s*INSERT\s+/i.test(sql)) {
                const stmt = this.db.prepare('SELECT last_insert_rowid() as id');
                stmt.step();
                lastId = Number(stmt.getAsObject().id);
                stmt.free();
            }
            await this.save();
            return { changes, lastId };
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
    /* ── Persistence ── */
    async save() {
        if (!this.db)
            return;
        try {
            const data = this.db.export();
            if (this._opfsAvailable) {
                try {
                    await this.saveOPFS(data);
                }
                catch (e) {
                    if (this.config.debug)
                        console.warn('[Bolt] OPFS save failed:', e);
                }
            }
            // Always write to IndexedDB so database is visible in DevTools -> Application -> IndexedDB
            await idbSet(this.config.dbName, data, this.db);
            if (this.config.debug) {
                console.log(`[Bolt] WebDriver saved ${this.config.dbName} (${data.byteLength} bytes)`);
            }
        }
        catch (e) {
            if (this.config.debug)
                console.error('[Bolt] WebDriver save failed:', e);
        }
    }
    async load() {
        try {
            const idbData = await idbGet(this.config.dbName);
            if (this._opfsAvailable) {
                const opfsData = await this.loadOPFS();
                // If IndexedDB was deleted (idbData is undefined), but OPFS file still exists,
                // it means the user deleted the database from DevTools Application console!
                // We must purge the orphaned OPFS file so the fresh schema can be created.
                if (!idbData && opfsData && opfsData.byteLength > 0) {
                    if (this.config.debug) {
                        console.log(`[Bolt] IndexedDB deleted from console for ${this.config.dbName}. Purging orphaned OPFS file.`);
                    }
                    await this.deleteOPFS(this.config.dbName);
                    return undefined;
                }
                if (opfsData && opfsData.byteLength > 0)
                    return opfsData;
            }
            return idbData;
        }
        catch {
            return await idbGet(this.config.dbName);
        }
    }
    /* OPFS */
    async saveOPFS(data) {
        const root = await navigator.storage.getDirectory();
        const fileHandle = await root.getFileHandle(this.config.dbName, { create: true });
        const writable = await fileHandle.createWritable();
        await writable.write(data);
        await writable.close();
    }
    async loadOPFS() {
        try {
            const root = await navigator.storage.getDirectory();
            const fileHandle = await root.getFileHandle(this.config.dbName);
            const file = await fileHandle.getFile();
            const buffer = await file.arrayBuffer();
            return new Uint8Array(buffer);
        }
        catch {
            return undefined;
        }
    }
    async deleteOPFS(dbName) {
        try {
            const root = await navigator.storage.getDirectory();
            await root.removeEntry(dbName);
        }
        catch {
            // Ignore if file doesn't exist
        }
    }
}
exports.WebDriver = WebDriver;
