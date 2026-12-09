"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BoltEvent = void 0;
class BoltEvent {
    static listeners = new Map();
    /** Subscribe to an event. Returns an unsubscribe function. */
    static on(event, handler) {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, new Set());
        }
        this.listeners.get(event).add(handler);
        return () => this.off(event, handler);
    }
    /** Subscribe once — auto-removes after first fire. */
    static once(event, handler) {
        const wrapped = (payload) => {
            this.off(event, wrapped);
            return handler(payload);
        };
        return this.on(event, wrapped);
    }
    /** Unsubscribe a handler. */
    static off(event, handler) {
        this.listeners.get(event)?.delete(handler);
    }
    /** Emit an event to all subscribers. Handlers run in parallel-ish (sequential await). */
    static async emit(event, payload) {
        const handlers = this.listeners.get(event);
        if (!handlers)
            return;
        for (const handler of handlers) {
            try {
                await Promise.resolve(handler(payload));
            }
            catch (e) {
                console.error(`[BoltEvent] Error in handler for ${event}:`, e);
            }
        }
    }
    /** Count active listeners for an event. */
    static listenersCount(event) {
        return this.listeners.get(event)?.size ?? 0;
    }
    /** Remove all listeners (useful in tests). */
    static clear() {
        this.listeners.clear();
    }
}
exports.BoltEvent = BoltEvent;
