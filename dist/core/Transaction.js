"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Transaction = void 0;
const Sanitizer_1 = require("./Sanitizer");
class Transaction {
    driver;
    constructor(driver) {
        this.driver = driver;
    }
    async begin() { await this.driver.beginTransaction(); }
    async commit() { await this.driver.commit(); }
    async rollback() { await this.driver.rollback(); }
    async query(sql, params) {
        return this.driver.query(sql, params ? (0, Sanitizer_1.normalizeParams)(params) : params);
    }
    async execute(sql, params) {
        return this.driver.execute(sql, params ? (0, Sanitizer_1.normalizeParams)(params) : params);
    }
}
exports.Transaction = Transaction;
