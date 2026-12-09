export type EventHandler<T = any> = (payload: T) => void | Promise<void>;
export interface EventPayload<T = any> {
    event: string;
    table: string;
    data: T;
    timestamp: number;
}
export declare class BoltEvent {
    private static listeners;
    /** Subscribe to an event. Returns an unsubscribe function. */
    static on<T>(event: string, handler: EventHandler<EventPayload<T>>): () => void;
    /** Subscribe once — auto-removes after first fire. */
    static once<T>(event: string, handler: EventHandler<EventPayload<T>>): () => void;
    /** Unsubscribe a handler. */
    static off<T>(event: string, handler: EventHandler<EventPayload<T>>): void;
    /** Emit an event to all subscribers. Handlers run in parallel-ish (sequential await). */
    static emit<T>(event: string, payload: EventPayload<T>): Promise<void>;
    /** Count active listeners for an event. */
    static listenersCount(event: string): number;
    /** Remove all listeners (useful in tests). */
    static clear(): void;
}
