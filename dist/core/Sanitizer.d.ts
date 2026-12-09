/**
 * Validate an identifier (table name, column name, alias) before it is
 * double-quoted into SQL. Rejects characters that could break out of the
 * quoted identifier and inject additional statements.
 */
export declare function sanitizeIdentifier(name: string): string;
/**
 * Normalize a single bound value so it is safe for SQLite parameter binding.
 * - boolean → 0 / 1
 * - Date → ISO-8601 string
 * - undefined → null
 * - NaN / Infinity → null
 * - plain objects / arrays → JSON string (shallow heuristic)
 */
export declare function normalizeValue(value: any): any;
/** Normalize an array of bound parameters. */
export declare function normalizeParams(params: any[]): any[];
