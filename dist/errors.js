"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ValidationFailedError = exports.DriverError = exports.IrreversibleMigrationError = exports.MigrationError = exports.CheckViolationError = exports.ForeignKeyError = exports.UniqueViolationError = exports.ConstraintError = exports.SyntaxError = exports.QueryError = exports.DatabaseLockedError = exports.ConnectionError = exports.BoltError = void 0;
class BoltError extends Error {
    code;
    constructor(message, code) {
        super(message);
        this.code = code;
        this.name = 'BoltError';
    }
}
exports.BoltError = BoltError;
class ConnectionError extends BoltError {
    constructor(message) {
        super(message, 'CONNECTION_ERROR');
        this.name = 'ConnectionError';
    }
}
exports.ConnectionError = ConnectionError;
class DatabaseLockedError extends ConnectionError {
    constructor(message = 'Database is locked') {
        super(message);
        this.code = 'DATABASE_LOCKED';
    }
}
exports.DatabaseLockedError = DatabaseLockedError;
class QueryError extends BoltError {
    sql;
    params;
    constructor(message, sql, params) {
        super(message, 'QUERY_ERROR');
        this.name = 'QueryError';
        this.sql = sql;
        this.params = params;
    }
}
exports.QueryError = QueryError;
class SyntaxError extends QueryError {
    constructor(message, sql, params) {
        super(message, sql, params);
        this.code = 'SYNTAX_ERROR';
    }
}
exports.SyntaxError = SyntaxError;
class ConstraintError extends BoltError {
    constructor(message) {
        super(message, 'CONSTRAINT_ERROR');
        this.name = 'ConstraintError';
    }
}
exports.ConstraintError = ConstraintError;
class UniqueViolationError extends ConstraintError {
    column;
    value;
    constructor(message, column, value) {
        super(message);
        this.code = 'UNIQUE_VIOLATION';
        this.column = column;
        this.value = value;
    }
}
exports.UniqueViolationError = UniqueViolationError;
class ForeignKeyError extends ConstraintError {
    constructor(message) {
        super(message);
        this.code = 'FOREIGN_KEY_ERROR';
    }
}
exports.ForeignKeyError = ForeignKeyError;
class CheckViolationError extends ConstraintError {
    constructor(message) {
        super(message);
        this.code = 'CHECK_VIOLATION';
    }
}
exports.CheckViolationError = CheckViolationError;
class MigrationError extends BoltError {
    constructor(message) {
        super(message, 'MIGRATION_ERROR');
        this.name = 'MigrationError';
    }
}
exports.MigrationError = MigrationError;
class IrreversibleMigrationError extends MigrationError {
    constructor(message = 'Migration cannot be reversed') {
        super(message);
        this.code = 'IRREVERSIBLE_MIGRATION';
    }
}
exports.IrreversibleMigrationError = IrreversibleMigrationError;
class DriverError extends BoltError {
    constructor(message) {
        super(message, 'DRIVER_ERROR');
        this.name = 'DriverError';
    }
}
exports.DriverError = DriverError;
class ValidationFailedError extends BoltError {
    errors;
    constructor(errors) {
        super('Validation failed', 'VALIDATION_ERROR');
        this.errors = errors;
    }
}
exports.ValidationFailedError = ValidationFailedError;
