
import type { EntityField } from "../services/entityApi";

export function validateAllFieldValues(
  fields: EntityField[],
  values: Record<string, unknown>,
): string[] {
  const errors: string[] = [];

  for (const field of fields) {
    const rawValue = values[field.name];

    const value =
      typeof rawValue === "string" ? rawValue.trim() : rawValue;

    // Required validation
    if (
      field.required &&
      (value === undefined || value === null || value === "")
    ) {
      errors.push(`${field.name} is required.`);
      continue;
    }

    // Skip optional empty values
    if (value === undefined || value === null || value === "") {
      continue;
    }

    // STRING and TEXT validation
    if (field.type === "STRING" || field.type === "TEXT") {
      const stringValue = String(value);

      if (
        field.minLength !== null &&
        field.minLength !== undefined &&
        stringValue.length < field.minLength
      ) {
        errors.push(
          `${field.name} must contain at least ${field.minLength} characters.`,
        );
      }

      if (
        field.maxLength !== null &&
        field.maxLength !== undefined &&
        stringValue.length > field.maxLength
      ) {
        errors.push(
          `${field.name} cannot exceed ${field.maxLength} characters.`,
        );
      }
    }

    // INTEGER and DECIMAL validation
    if (field.type === "INTEGER" || field.type === "DECIMAL") {
      const numericValue = Number(value);

      if (!Number.isFinite(numericValue)) {
        errors.push(`${field.name} must be a valid number.`);
        continue;
      }

      if (
        field.type === "INTEGER" &&
        !Number.isInteger(numericValue)
      ) {
        errors.push(`${field.name} must be a whole number.`);
      }

      if (
        field.minValue !== null &&
        field.minValue !== undefined &&
        numericValue < field.minValue
      ) {
        errors.push(`${field.name} must be at least ${field.minValue}.`);
      }

      if (
        field.maxValue !== null &&
        field.maxValue !== undefined &&
        numericValue > field.maxValue
      ) {
        errors.push(`${field.name} cannot exceed ${field.maxValue}.`);
      }
    }

    // BOOLEAN validation
    if (field.type === "BOOLEAN") {
      const booleanValue =
        typeof value === "boolean"
          ? value
          : typeof value === "string"
            ? value.toLowerCase()
            : "";

      if (
        booleanValue !== true &&
        booleanValue !== "true" &&
        booleanValue !== false &&
        booleanValue !== "false"
      ) {
        errors.push(`${field.name} must be true or false.`);
      }
    }

    // DATE validation
    if (field.type === "DATE") {
      if (
        typeof value !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)
      ) {
        errors.push(`${field.name} must use YYYY-MM-DD format.`);
        continue;
      }

      const date = new Date(`${value}T00:00:00.000Z`);

      if (
        Number.isNaN(date.getTime()) ||
        date.toISOString().slice(0, 10) !== value
      ) {
        errors.push(`${field.name} must be a valid calendar date.`);
      }
    }

    // DATETIME validation
    if (field.type === "DATETIME") {
      if (
        typeof value !== "string" ||
        !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})?$/.test(value) ||
        Number.isNaN(new Date(value).getTime())
      ) {
        errors.push(
          `${field.name} must be a valid datetime, e.g. 2026-11-06T10:30.`,
        );
      }
    }
  }

  return errors;
}

// Preserve existing Create/Edit validation behavior
export function validateFieldValues(
  fields: EntityField[],
  values: Record<string, unknown>,
): string | null {
  return validateAllFieldValues(fields, values)[0] ?? null;
}
