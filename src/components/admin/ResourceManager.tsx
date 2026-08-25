"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Check, Loader2, Pencil, Plus, Search, Trash2, Upload, X } from "lucide-react";

import {
  Button,
  EmptyState,
  Field,
  Input,
  Select,
  StatusBadge,
  TD,
  TH,
  TableWrap,
  Textarea,
  cx,
} from "@/components/ui";
import { Modal, ConfirmDialog } from "@/components/Modal";
import { formatDate } from "@/lib/format";
import { ADMIN_CONFIGS } from "./configs";
import { snake, type FieldDef, type SelectContext } from "./types";

type Row = Record<string, unknown>;
type FormState = Record<string, string | boolean>;

/**
 * Generic admin CRUD screen.
 *
 * Table columns and form fields come from `ADMIN_CONFIGS`, and everything talks
 * to `/api/admin/[resource]`, so a new manageable entity needs a config entry
 * rather than another bespoke page.
 */
export function ResourceManager({
  resource,
  rows,
  context,
}: {
  resource: string;
  rows: Row[];
  context: SelectContext;
}) {
  const router = useRouter();
  const config = ADMIN_CONFIGS[resource]!;
  const fields = useMemo(() => config.fields(context), [config, context]);

  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Row | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<FormState>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<Row | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [fileName, setFileName] = useState<string>("");

  const open = creating || editing !== null;

  /* ------------------------------------------------------------- helpers -- */

  function blankForm(): FormState {
    const next: FormState = {};

    for (const field of fields) {
      if (field.type === "checkbox") {
        next[field.name] = field.name === "published";
        continue;
      }
      if (typeof field.defaultValue === "string") {
        next[field.name] = field.defaultValue;
        continue;
      }
      // A <select> renders its first option straight away, so the form state has
      // to start there too — otherwise the user submits a value they never chose
      // (and a required enum rejects the empty string).
      next[field.name] = field.type === "select" ? (field.options?.[0]?.value ?? "") : "";
    }
    return next;
  }

  /** Reads a database row into form values, honouring each field's type. */
  function rowToForm(row: Row): FormState {
    const next: FormState = {};

    for (const field of fields) {
      const column = field.column ?? snake(field.name);
      const value = row[column];

      if (field.type === "checkbox") {
        next[field.name] = value === 1 || value === true;
        continue;
      }
      if (field.type === "lines") {
        // Some listings hand back a parsed array (event DTOs), others the raw
        // JSON text straight from the column. Accept both — getting this wrong
        // silently blanks the field and the next save wipes the data.
        if (Array.isArray(value)) {
          next[field.name] = value.join("\n");
          continue;
        }
        try {
          const parsed: unknown = JSON.parse(String(value ?? "[]"));
          next[field.name] = Array.isArray(parsed) ? parsed.join("\n") : "";
        } catch {
          next[field.name] = "";
        }
        continue;
      }
      if (field.type === "date" || field.type === "datetime") {
        // <input type="date"> wants YYYY-MM-DD; datetime-local wants YYYY-MM-DDTHH:mm.
        const text = value ? String(value) : "";
        next[field.name] = field.type === "date" ? text.slice(0, 10) : text.slice(0, 16);
        continue;
      }
      next[field.name] = value === null || value === undefined ? "" : String(value);
    }
    return next;
  }

  /** Converts form values into the JSON body the API schema expects. */
  function formToPayload(state: FormState): Record<string, unknown> {
    const payload: Record<string, unknown> = {};

    for (const field of fields) {
      const value = state[field.name];

      if (field.type === "checkbox") {
        payload[field.name] = Boolean(value);
      } else if (field.type === "lines") {
        payload[field.name] = String(value ?? "")
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean);
      } else if (field.type === "number") {
        payload[field.name] = value === "" ? undefined : Number(value);
      } else if (field.type === "select" && value === "") {
        // An empty select means "not set" for optional relations.
        payload[field.name] = null;
      } else {
        payload[field.name] = value === "" ? null : value;
      }
    }

    // The attachment field carries two columns.
    if (fields.some((field) => field.type === "file")) {
      payload.fileName = state.fileName || null;
    }
    return payload;
  }

  function startCreate() {
    setForm(blankForm());
    setFileName("");
    setErrors({});
    setFormError(null);
    setCreating(true);
  }

  function startEdit(row: Row) {
    const next = rowToForm(row);
    setForm(next);
    setFileName(typeof row.file_name === "string" ? row.file_name : "");
    setErrors({});
    setFormError(null);
    setEditing(row);
  }

  function closeForm() {
    setCreating(false);
    setEditing(null);
    setErrors({});
    setFormError(null);
  }

  /* --------------------------------------------------------------- calls -- */

  async function save(formEvent: React.FormEvent) {
    formEvent.preventDefault();
    setSaving(true);
    setFormError(null);
    setErrors({});

    const payload = formToPayload({ ...form, fileName });
    const id = editing?.id;
    const url = editing ? `/api/admin/${resource}/${String(id)}` : `/api/admin/${resource}`;

    try {
      const response = await fetch(url, {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as {
        error?: string;
        fields?: Record<string, string>;
      };

      if (!response.ok) {
        setErrors(result.fields ?? {});
        setFormError(result.error ?? "Could not save.");
        return;
      }

      closeForm();
      router.refresh();
    } catch {
      setFormError("Could not reach the server.");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!deleting) return;
    setBusy(true);

    try {
      const response = await fetch(`/api/admin/${resource}/${String(deleting.id)}`, {
        method: "DELETE",
      });
      if (response.ok) {
        setDeleting(null);
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function uploadFile(file: File) {
    setUploading(true);
    setFormError(null);

    try {
      const body = new FormData();
      body.append("file", file);

      const response = await fetch("/api/admin/uploads", { method: "POST", body });
      const result = (await response.json()) as {
        fileUrl?: string;
        fileName?: string;
        error?: string;
      };

      if (!response.ok || !result.fileUrl) {
        setFormError(result.error ?? "Upload failed.");
        return;
      }

      setForm((current) => ({ ...current, fileUrl: result.fileUrl! }));
      setFileName(result.fileName ?? file.name);
    } catch {
      setFormError("Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  /* -------------------------------------------------------------- render -- */

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle || !config.searchKeys) return rows;

    return rows.filter((row) =>
      config.searchKeys!.some((key) => String(row[key] ?? "").toLowerCase().includes(needle)),
    );
  }, [rows, query, config.searchKeys]);

  function renderCell(row: Row, key: string, type?: string) {
    const value = row[key];

    if (type === "bool") {
      return value === 1 || value === true ? (
        <Check className="size-3.5 text-accent" aria-label="Yes" />
      ) : (
        <X className="size-3.5 text-ink-faint" aria-label="No" />
      );
    }
    if (type === "badge" && typeof value === "string") return <StatusBadge status={value} />;
    if (type === "date") return formatDate(value ? String(value) : null, "—");
    if (value === null || value === undefined || value === "") return <span className="text-ink-faint">—</span>;
    return String(value);
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        {config.searchKeys ? (
          <div className="relative flex-1 min-w-48 max-w-xs">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-ink-faint"
              aria-hidden="true"
            />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${config.title.toLowerCase()}…`}
              aria-label={`Search ${config.title}`}
              className="pl-9"
            />
          </div>
        ) : (
          <span />
        )}

        <Button onClick={startCreate} size="sm">
          <Plus className="size-3.5" aria-hidden="true" />
          New {config.singular}
        </Button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title={rows.length === 0 ? `No ${config.title.toLowerCase()} yet` : "Nothing matches that search"}
          description={
            rows.length === 0
              ? `Create the first ${config.singular} to get started.`
              : "Try a different search term."
          }
          action={
            rows.length === 0 ? (
              <Button onClick={startCreate} size="sm" variant="outline">
                <Plus className="size-3.5" aria-hidden="true" />
                New {config.singular}
              </Button>
            ) : null
          }
        />
      ) : (
        <TableWrap>
          <table className="w-full border-collapse">
            <caption className="sr-only">{config.title}</caption>
            <thead>
              <tr>
                {config.columns.map((column) => (
                  <TH key={column.key} scope="col">
                    {column.label}
                  </TH>
                ))}
                <TH scope="col" className="text-right">
                  Actions
                </TH>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => (
                <tr key={String(row.id)} className="hover:bg-elevated/60 transition-colors">
                  {config.columns.map((column) => (
                    <TD
                      key={column.key}
                      className={cx(
                        column.type === "number" && "font-mono tabular-nums",
                        column.clamp && "max-w-xs truncate",
                      )}
                    >
                      {renderCell(row, column.key, column.type)}
                    </TD>
                  ))}
                  <TD className="text-right whitespace-nowrap">
                    <div className="inline-flex gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => startEdit(row)}
                        aria-label={`Edit ${config.singular}`}
                      >
                        <Pencil className="size-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeleting(row)}
                        aria-label={`Delete ${config.singular}`}
                        className="hover:text-danger"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </TD>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      )}

      {/* ------------------------------------------------------ create/edit -- */}
      <Modal
        open={open}
        onClose={closeForm}
        size="lg"
        title={editing ? `Edit ${config.singular}` : `New ${config.singular}`}
        description={config.description}
        footer={
          <>
            <Button variant="subtle" onClick={closeForm} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="resource-form" disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                  Saving…
                </>
              ) : (
                "Save"
              )}
            </Button>
          </>
        }
      >
        <form id="resource-form" onSubmit={save} noValidate className="grid gap-4 sm:grid-cols-2">
          {fields.map((field) => (
            <FormField
              key={field.name}
              field={field}
              value={form[field.name]}
              error={errors[field.name]}
              fileName={fileName}
              uploading={uploading}
              onChange={(value) => setForm((current) => ({ ...current, [field.name]: value }))}
              onUpload={uploadFile}
              onClearFile={() => {
                setForm((current) => ({ ...current, fileUrl: "" }));
                setFileName("");
              }}
            />
          ))}

          {formError ? (
            <div
              role="alert"
              className="sm:col-span-2 flex items-start gap-2.5 border border-danger/40 bg-danger/5 rounded-[3px] p-3"
            >
              <AlertCircle className="size-3.5 text-danger shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-[0.8125rem] text-danger">{formError}</p>
            </div>
          ) : null}
        </form>
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        onCancel={() => setDeleting(null)}
        onConfirm={() => void remove()}
        busy={busy}
        title={`Delete this ${config.singular}?`}
        message="This cannot be undone. Any records that depend on it will be removed too."
      />
    </div>
  );
}

/* --------------------------------------------------------------- one field -- */

function FormField({
  field,
  value,
  error,
  fileName,
  uploading,
  onChange,
  onUpload,
  onClearFile,
}: {
  field: FieldDef;
  value: string | boolean | undefined;
  error?: string;
  fileName: string;
  uploading: boolean;
  onChange: (value: string | boolean) => void;
  onUpload: (file: File) => void;
  onClearFile: () => void;
}) {
  const id = `field-${field.name}`;
  const wide = field.wide ? "sm:col-span-2" : "";

  if (field.type === "checkbox") {
    return (
      <div className={cx("flex items-center gap-2.5", wide)}>
        <input
          id={id}
          type="checkbox"
          checked={Boolean(value)}
          onChange={(e) => onChange(e.target.checked)}
          className="size-4 accent-[var(--color-accent)] cursor-pointer"
        />
        <label htmlFor={id} className="text-sm text-ink-dim cursor-pointer select-none">
          {field.label}
        </label>
      </div>
    );
  }

  if (field.type === "file") {
    return (
      <Field label={field.label} htmlFor={id} error={error} className={wide}>
        <div className="flex flex-wrap items-center gap-3">
          <label
            htmlFor={id}
            className="inline-flex items-center gap-2 h-10 px-3 border border-line rounded-[3px] text-sm text-ink-dim hover:border-accent hover:text-accent transition-colors cursor-pointer"
          >
            {uploading ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Upload className="size-3.5" aria-hidden="true" />
            )}
            {uploading ? "Uploading…" : "Choose file"}
          </label>
          <input
            id={id}
            type="file"
            className="sr-only"
            accept=".pdf,.zip,.txt,.md,.csv,.png,.jpg,.jpeg"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onUpload(file);
            }}
          />

          {fileName ? (
            <span className="inline-flex items-center gap-2 font-mono text-[0.75rem] text-ink-dim">
              {fileName}
              <button
                type="button"
                onClick={onClearFile}
                aria-label="Remove attachment"
                className="text-ink-faint hover:text-danger transition-colors"
              >
                <X className="size-3" />
              </button>
            </span>
          ) : (
            <span className="font-mono text-[0.75rem] text-ink-faint">
              PDF, ZIP, TXT, MD, CSV or image · max 10 MB
            </span>
          )}
        </div>
      </Field>
    );
  }

  const common = {
    id,
    "aria-invalid": Boolean(error),
    "aria-describedby": error ? `${id}-error` : undefined,
    value: typeof value === "string" ? value : "",
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      onChange(e.target.value),
  };

  return (
    <Field
      label={field.label}
      htmlFor={id}
      error={error}
      hint={field.hint}
      required={field.required}
      className={wide}
    >
      {field.type === "textarea" || field.type === "lines" ? (
        <Textarea {...common} rows={field.type === "lines" ? 5 : 4} placeholder={field.placeholder} />
      ) : field.type === "select" ? (
        <Select {...common}>
          {(field.options ?? []).map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      ) : (
        <Input
          {...common}
          type={
            field.type === "number"
              ? "number"
              : field.type === "date"
                ? "date"
                : field.type === "datetime"
                  ? "datetime-local"
                  : "text"
          }
          placeholder={field.placeholder}
        />
      )}
    </Field>
  );
}
