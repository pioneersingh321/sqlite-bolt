import { ValidationError } from './types';
export declare class BoltError extends Error {
    code?: string | undefined;
    constructor(message: string, code?: string | undefined);
}
export declare class ConnectionError extends BoltError {
    constructor(message: string);
}
export declare class DatabaseLockedError extends ConnectionError {
    constructor(message?: string);
}
export declare class QueryError extends BoltError {
    sql?: string;
    params?: any[];
    constructor(message: string, sql?: string, params?: any[]);
}
export declare class SyntaxError extends QueryError {
    constructor(message: string, sql?: string, params?: any[]);
}
export declare class ConstraintError extends BoltError {
    constructor(message: string);
}
export declare class UniqueViolationError extends ConstraintError {
    column?: string;
    value?: any;
    constructor(message: string, column?: string, value?: any);
}
export declare class ForeignKeyError extends ConstraintError {
    constructor(message: string);
}
export declare class CheckViolationError extends ConstraintError {
    constructor(message: string);
}
export declare class MigrationError extends BoltError {
    constructor(message: string);
}
export declare class IrreversibleMigrationError extends MigrationError {
    constructor(message?: string);
}
export declare class DriverError extends BoltError {
    constructor(message: string);
}
export declare class ValidationFailedError extends BoltError {
    errors: ValidationError[];
    constructor(errors: ValidationError[]);
}
