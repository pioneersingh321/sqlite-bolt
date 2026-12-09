import { Database } from './Database';
import { ChangeTracker } from './ChangeTracker';
import { NetworkStatus } from './NetworkStatus';
import { SyncConfig, SyncResult } from '../types';
export declare class SyncAdapter {
    private db;
    private config;
    private network;
    private tracker;
    constructor(db: Database, config: SyncConfig, network: NetworkStatus, tracker: ChangeTracker);
    init(): Promise<void>;
    /** Push local changes to the server, then mark them synced. */
    push(): Promise<SyncResult>;
    /** Pull server patches and apply to local DB. */
    pull(): Promise<SyncResult>;
    /** Push then pull in sequence. */
    sync(): Promise<SyncResult>;
    private buildPushPayload;
    private applyPatches;
    private hasLocalConflict;
    private resolveConflict;
    private applyPatch;
    private getMeta;
    private setMeta;
}
