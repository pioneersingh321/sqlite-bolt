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
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Bolt = exports.rule = exports.BoltEntity = exports.BoltModel = exports.QueryBuilder = exports.Database = void 0;
const Database_1 = require("./core/Database");
Object.defineProperty(exports, "Database", { enumerable: true, get: function () { return Database_1.Database; } });
const QueryBuilder_1 = require("./core/QueryBuilder");
Object.defineProperty(exports, "QueryBuilder", { enumerable: true, get: function () { return QueryBuilder_1.QueryBuilder; } });
const BoltModel_1 = require("./core/BoltModel");
Object.defineProperty(exports, "BoltModel", { enumerable: true, get: function () { return BoltModel_1.BoltModel; } });
const BoltEntity_1 = require("./core/BoltEntity");
Object.defineProperty(exports, "BoltEntity", { enumerable: true, get: function () { return BoltEntity_1.BoltEntity; } });
const errors_1 = require("./errors");
const CapacitorDriver_1 = require("./drivers/CapacitorDriver");
const WebDriver_1 = require("./drivers/WebDriver");
const ElectronDriver_1 = require("./drivers/ElectronDriver");
var Validation_1 = require("./core/Validation");
Object.defineProperty(exports, "rule", { enumerable: true, get: function () { return Validation_1.rule; } });
__exportStar(require("./types"), exports);
__exportStar(require("./errors"), exports);
class Bolt {
    static connections = new Map();
    static defaultGroup = 'default';
    static plugins = new Map();
    static async create(config) {
        let driver;
        switch (config.driver) {
            case 'capacitor':
                driver = new CapacitorDriver_1.CapacitorDriver(config);
                break;
            case 'web':
                driver = new WebDriver_1.WebDriver(config);
                break;
            case 'electron':
                driver = new ElectronDriver_1.ElectronDriver(config);
                break;
            default:
                throw new errors_1.ConnectionError(`Unsupported driver: ${config.driver}`);
        }
        const db = new Database_1.Database(driver, config);
        await db.open();
        if (config.migrations && config.migrations.length > 0) {
            await db.migrate();
        }
        return db;
    }
    static addConnection(name, db) {
        this.connections.set(name, db);
    }
    /** Register a plugin. Installs it immediately on all existing connections. */
    static use(plugin) {
        this.plugins.set(plugin.name, plugin);
        for (const db of this.connections.values()) {
            plugin.install({ bolt: this, db });
        }
    }
    /** Get a registered plugin by name. */
    static plugin(name) {
        return this.plugins.get(name);
    }
    static setDefaultGroup(name) {
        this.defaultGroup = name;
    }
    static connection(name) {
        const group = name || this.defaultGroup;
        const db = this.connections.get(group);
        if (!db) {
            throw new errors_1.ConnectionError(`No database connection registered for group [${group}]. ` +
                `Call Bolt.addConnection('${group}', db) after Bolt.create().`);
        }
        if (!db.isOpen()) {
            throw new errors_1.ConnectionError(`Connection [${group}] is closed.`);
        }
        return db;
    }
    static db() {
        return this.connection();
    }
    static table(name) {
        return this.connection().table(name);
    }
    static async query(sql, params) {
        return this.connection().query(sql, params);
    }
    static async execute(sql, params) {
        return this.connection().execute(sql, params);
    }
    /** Delete and clear storage for a database connection or config. */
    static async deleteDatabase(configOrName) {
        if (typeof configOrName === 'string') {
            const db = this.connections.get(configOrName);
            if (db) {
                await db.deleteDatabase();
                this.connections.delete(configOrName);
            }
            return;
        }
        const config = configOrName;
        for (const [key, db] of this.connections.entries()) {
            if (db.config?.dbName === config.dbName) {
                await db.deleteDatabase();
                this.connections.delete(key);
                return;
            }
        }
        let driver;
        switch (config.driver) {
            case 'web':
                driver = new WebDriver_1.WebDriver(config);
                break;
            case 'capacitor':
                driver = new CapacitorDriver_1.CapacitorDriver(config);
                break;
            case 'electron':
                driver = new ElectronDriver_1.ElectronDriver(config);
                break;
        }
        if (driver && driver.deleteDatabase) {
            await driver.deleteDatabase();
        }
    }
}
exports.Bolt = Bolt;
