export interface LogEvent {
    type: 'query' | 'execute' | 'migration' | 'transaction';
    sql: string;
    params?: any[];
    durationMs: number;
    timestamp: Date;
}
export type LogHandler = (event: LogEvent) => void;
export declare class BoltLogger {
    private handlers;
    addHandler(handler: LogHandler): void;
    removeHandler(handler: LogHandler): void;
    log(event: LogEvent): void;
    time<T>(type: LogEvent['type'], sql: string, params: any[] | undefined, fn: () => T): T;
    timeAsync<T>(type: LogEvent['type'], sql: string, params: any[] | undefined, fn: () => Promise<T>): Promise<T>;
}
/** Default console handler: `[Bolt] 12.34ms QUERY: SELECT ...` */
export declare const consoleHandler: LogHandler;
