export interface CSVOptions {
    delimiter?: string;
    hasHeader?: boolean;
}
/** Lightweight RFC-4180-ish CSV parser. No external deps. */
export declare function parseCSV(csv: string, options?: CSVOptions): string[][];
/** Convert parsed CSV rows to objects using the first row as headers. */
export declare function csvToObjects(csv: string, options?: CSVOptions): Record<string, string>[];
