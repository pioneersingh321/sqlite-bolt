import { SyncAdapter } from './SyncAdapter';
export interface BackgroundSyncOptions {
    intervalMs?: number;
    enabled?: boolean;
}
export declare class BackgroundSync {
    private syncAdapter;
    private options;
    private timer?;
    private handlerRef?;
    private lastSync;
    constructor(syncAdapter: SyncAdapter, options?: BackgroundSyncOptions);
    start(): Promise<void>;
    stop(): void;
    private run;
}
