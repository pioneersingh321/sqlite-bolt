"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.consoleHandler = exports.BoltLogger = void 0;
const now = () => typeof performance !== 'undefined' ? performance.now() : Date.now();
class BoltLogger {
    handlers = [];
    addHandler(handler) {
        this.handlers.push(handler);
    }
    removeHandler(handler) {
        const idx = this.handlers.indexOf(handler);
        if (idx !== -1)
            this.handlers.splice(idx, 1);
    }
    log(event) {
        for (const h of this.handlers)
            h(event);
    }
    time(type, sql, params, fn) {
        const start = now();
        try {
            return fn();
        }
        finally {
            const durationMs = now() - start;
            this.log({ type, sql, params, durationMs, timestamp: new Date() });
        }
    }
    async timeAsync(type, sql, params, fn) {
        const start = now();
        try {
            return await fn();
        }
        finally {
            const durationMs = now() - start;
            this.log({ type, sql, params, durationMs, timestamp: new Date() });
        }
    }
}
exports.BoltLogger = BoltLogger;
/** Default console handler: `[Bolt] 12.34ms QUERY: SELECT ...` */
const consoleHandler = (event) => {
    const params = event.params?.length
        ? ` | params: ${JSON.stringify(event.params)}`
        : '';
    console.log(`[Bolt] ${event.durationMs.toFixed(2)}ms ${event.type.toUpperCase()}: ${event.sql}${params}`);
};
exports.consoleHandler = consoleHandler;
