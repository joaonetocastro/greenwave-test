import { z } from 'zod';

export function validateIsBoolean(value: unknown, error: Error): asserts value is boolean {
  if (typeof value !== 'boolean') throw error;
}

export function validateIsString(value: unknown, error: Error): asserts value is string {
  if (typeof value !== 'string') throw error;
}

export function validateMatchesRegex(value: string, regex: RegExp, error: Error): void {
  if (!new RegExp(regex.source, regex.flags).test(value)) throw error;
}

export function validateNotUndefined<T>(value: T, error: Error): asserts value is Exclude<T, undefined> {
  if (value === undefined) throw error;
}

export function validateNotNull<T>(value: T, error: Error): asserts value is Exclude<T, null> {
  if (value === null) throw error;
}

export function validateIsUUID(value: unknown, error: Error): asserts value is string {
  if (!z.string().uuid().safeParse(value).success) throw error;
}

export function validateIsObject(
  value: unknown,
  requiredFields: readonly string[],
  allowedFields: readonly string[],
  error: Error,
): asserts value is Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) throw error;
  const object = value as Record<string, unknown>;
  if (requiredFields.some((field) => !Object.hasOwn(object, field)) ||
      Object.keys(object).some((field) => !allowedFields.includes(field))) throw error;
}

export function validateStringLength(value: string, min: number, max: number, error: Error): void {
  if (value.length < min || value.length > max) throw error;
}

export function validateIsDate(value: unknown, error: Error): asserts value is Date {
  if (!z.date().safeParse(value).success) throw error;
}

export function validateIsDateGreaterThan(value: Date, date: Date, error: Error): void {
  if (!z.date().refine((candidate) => candidate.getTime() > date.getTime()).safeParse(value).success) throw error;
}
