export type NetworkListener = (online: boolean) => void;
export declare class NetworkStatus {
    private _online;
    private listeners;
    constructor();
    isOnline(): boolean;
    onChange(fn: NetworkListener): () => void;
    private setOnline;
}
