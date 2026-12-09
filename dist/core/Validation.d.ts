import { ValidationRule } from '../types';
export declare const rule: {
    required: (msg?: string) => ValidationRule;
    minLength: (n: number, msg?: string) => ValidationRule;
    maxLength: (n: number, msg?: string) => ValidationRule;
    email: (msg?: string) => ValidationRule;
    unique: (table: string, column: string, msg?: string) => ValidationRule;
    inArray: (arr: any[], msg?: string) => ValidationRule;
    numeric: (msg?: string) => ValidationRule;
    integer: (msg?: string) => ValidationRule;
    regex: (pattern: RegExp, msg?: string) => ValidationRule;
    date: (msg?: string) => ValidationRule;
};
