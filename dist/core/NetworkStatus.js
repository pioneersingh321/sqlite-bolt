"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NetworkStatus = void 0;
class NetworkStatus {
    _online = true;
    listeners = new Set();
    constructor() {
        if (typeof navigator !== 'undefined') {
            this._online = navigator.onLine;
        }
        if (typeof window !== 'undefined') {
            window.addEventListener('online', () => this.setOnline(true));
            window.addEventListener('offline', () => this.setOnline(false));
        }
    }
    isOnline() {
        return this._online;
    }
    onChange(fn) {
        this.listeners.add(fn);
        return () => this.listeners.delete(fn);
    }
    setOnline(value) {
        if (this._online === value)
            return;
        this._online = value;
        for (const fn of this.listeners) {
            try {
                fn(value);
            }
            catch {
                // ignore listener errors
            }
        }
    }
}
exports.NetworkStatus = NetworkStatus;
