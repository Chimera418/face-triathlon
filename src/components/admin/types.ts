/** Shared shapes for the generic admin CRUD screens. */

export type FieldType =
  | "text"
  | "textarea"
  | "number"
  | "select"
  | "checkbox"
  | "date"
  | "datetime"
  | "lines"
  | "file";

export interface FieldDef {
  /** Matches the zod schema key sent to the API. */
  name: string;
  label: string;
  type: FieldType;
  /** Database column to read when editing. Defaults to snake_case of `name`. */
  column?: string;
  options?: Array<{ value: string; label: string }>;
  required?: boolean;
  hint?: string;
  placeholder?: string;
  /** Render across both grid columns. */
  wide?: boolean;
  defaultValue?: string | boolean;
}

export interface ColumnDef {
  key: string;
  label: string;
  type?: "text" | "badge" | "bool" | "date" | "number";
  /** Truncate long text cells. */
  clamp?: boolean;
}

export interface AdminConfig {
  title: string;
  singular: string;
  description?: string;
  columns: ColumnDef[];
  /** Selects need live options (events, teams), so fields are built per render. */
  fields: (context: SelectContext) => FieldDef[];
  searchKeys?: string[];
}

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectContext {
  events: SelectOption[];
  teams: SelectOption[];
}

/** `partNumber` -> `part_number`, matching the database column naming. */
export function snake(name: string): string {
  return name.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}
