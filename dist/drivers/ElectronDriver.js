"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ElectronDriver = void 0;
const Driver_1 = require("./Driver");
const errors_1 = require("../errors");
// STUB: v1.3 — better-sqlite3 deferred
class ElectronDriver extends Driver_1.Driver {
    config;
    constructor(config) {
        super();
        this.config = config;
    }
    async open() {
        throw new errors_1.ConnectionError('Electron driver is stubbed. Target: v1.3');
    }
    async close() { }
    isOpen() { return false; }
    async query() { return []; }
    async execute() { return { changes: 0 }; }
    async beginTransaction() { }
    async commit() { }
    async rollback() { }
}
exports.ElectronDriver = ElectronDriver;
