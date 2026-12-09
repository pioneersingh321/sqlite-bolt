"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.rule = void 0;
exports.rule = {
    required: (msg) => ({
        name: 'required',
        message: msg,
        test: (v) => v !== undefined && v !== null && v !== ''
    }),
    minLength: (n, msg) => ({
        name: 'minLength',
        message: msg,
        test: (v) => String(v).length >= n
    }),
    maxLength: (n, msg) => ({
        name: 'maxLength',
        message: msg,
        test: (v) => String(v).length <= n
    }),
    email: (msg) => ({
        name: 'email',
        message: msg,
        test: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v))
    }),
    unique: (table, column, msg) => ({
        name: 'unique',
        message: msg,
        test: async (v, db) => {
            if (!db)
                return true;
            const row = await db.query(`SELECT 1 FROM "${table}" WHERE "${column}" = ? LIMIT 1`, [v]);
            return row.length === 0;
        }
    }),
    inArray: (arr, msg) => ({
        name: 'inArray',
        message: msg,
        test: (v) => arr.includes(v)
    }),
    numeric: (msg) => ({
        name: 'numeric',
        message: msg,
        test: (v) => !isNaN(Number(v))
    }),
    integer: (msg) => ({
        name: 'integer',
        message: msg,
        test: (v) => Number.isInteger(Number(v))
    }),
    regex: (pattern, msg) => ({
        name: 'regex',
        message: msg,
        test: (v) => pattern.test(String(v))
    }),
    date: (msg) => ({
        name: 'date',
        message: msg,
        test: (v) => !isNaN(Date.parse(String(v)))
    })
};
