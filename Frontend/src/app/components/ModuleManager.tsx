"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore, type FormEvent } from "react";
import Icon from "./Icon";
import {
  dateFields,
  fieldKey,
  generatedIdLabels,
  getFieldOptions,
  isRequired,
  moduleConfig,
  numberFields,
} from "./moduleConfig";
import { apiRequest, getUserSnapshot, subscribeSession, type SessionUser } from "../lib/api";

type RecordItem = Record<string, unknown> & { _id: string };
type ListResponse = { data: RecordItem[]; pagination: { page: number; limit: number; total: number; pages: number } };
type ItemResponse = { data: RecordItem };

const multilineFields = new Set([
  "address", "departmentDescription", "reasonForVisit", "notes", "allergies",
  "existingMedicalConditions", "treatmentPlan", "medicalHistory", "instructions",
  "attachments", "reportFile", "hospitalAddress", "contactInformation",
  "userManagement", "rolesPermissions", "notificationSettings", "systemSettings",
]);

function displayValue(value: unknown) {
  if (value === undefined || value === null || value === "") return "—";
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "object") return JSON.stringify(value);
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}T/.test(value)) {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) return date.toLocaleDateString();
  }
  return String(value);
}

function columnValue(section: string, label: string, record: RecordItem) {
  if (label === "Patient" && section === "patients") {
    return `${record.firstName || ""} ${record.lastName || ""}`.trim();
  }
  if (label === "Name" && section === "doctors") {
    return `Dr. ${record.firstName || ""} ${record.lastName || ""}`.trim();
  }
  return record[fieldKey(label)];
}

function initialFieldValue(value: unknown, key: string) {
  if (value === undefined || value === null) return "";
  if (dateFields.has(key)) {
    const date = new Date(String(value));
    if (Number.isNaN(date.getTime())) return "";
    if (key === "arrivalDateTime") return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    return date.toISOString().slice(0, 10);
  }
  if (Array.isArray(value)) return value.join(", ");
  return String(value);
}

export default function ModuleManager({ section, createOnLoad = false }: { section: string; createOnLoad?: boolean }) {
  const config = moduleConfig[section];
  const [records, setRecords] = useState<RecordItem[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(createOnLoad);
  const [editing, setEditing] = useState<RecordItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const storedUser = useSyncExternalStore(subscribeSession, getUserSnapshot, () => null);
  const user = useMemo(() => {
    if (!storedUser) return null;
    try {
      return JSON.parse(storedUser) as SessionUser;
    } catch {
      return null;
    }
  }, [storedUser]);
  const canCreate = user?.permissions?.[section]?.create !== false;
  const canUpdate = user?.permissions?.[section]?.update !== false;
  const canDelete = user?.permissions?.[section]?.delete !== false;

  const loadRecords = useCallback(async (query: string) => {
    if (!moduleConfig[section]) return;
    setLoading(true);
    setError("");
    try {
      const suffix = query ? `?search=${encodeURIComponent(query)}` : "";
      const result = await apiRequest<ListResponse>(`/${section}${suffix}`);
      setRecords(result.data);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load records");
    } finally {
      setLoading(false);
    }
  }, [section]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadRecords(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [loadRecords, search]);

  useEffect(() => {
    if (!createOnLoad || section !== "appointments") return;
    const url = new URL(window.location.href);
    url.searchParams.delete("new");
    window.history.replaceState({}, "", `${url.pathname}${url.search}`);
  }, [createOnLoad, section]);

  const formFields = useMemo(() => {
    if (!config) return [];
    return config.fields
      .filter((label) => label !== generatedIdLabels[section])
      .map((label) => ({ label, key: fieldKey(label), options: getFieldOptions(section, fieldKey(label)) }));
  }, [config, section]);

  function openCreateForm() {
    setEditing(null);
    setFormError("");
    setModalOpen(true);
  }

  function openEditForm(record: RecordItem) {
    setEditing(record);
    setFormError("");
    setModalOpen(true);
  }

  async function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!config) return;
    setSaving(true);
    setFormError("");

    const formData = new FormData(event.currentTarget);
    const payload: Record<string, string | number> = {};
    for (const field of formFields) {
      const rawValue = String(formData.get(field.key) || "").trim();
      if (!rawValue) continue;
      if (numberFields.has(field.key)) {
        const numberValue = Number(rawValue);
        if (!Number.isFinite(numberValue)) {
          setFormError(`${field.label} must be a valid number`);
          setSaving(false);
          return;
        }
        payload[field.key] = numberValue;
      } else {
        payload[field.key] = rawValue;
      }
    }

    try {
      const path = editing ? `/${section}/${editing._id}` : `/${section}`;
      await apiRequest<ItemResponse>(path, {
        method: editing ? "PATCH" : "POST",
        body: JSON.stringify(payload),
      });
      setModalOpen(false);
      setEditing(null);
      await loadRecords(search.trim());
    } catch (saveError) {
      setFormError(saveError instanceof Error ? saveError.message : "Could not save this record");
    } finally {
      setSaving(false);
    }
  }

  async function deleteRecord(record: RecordItem) {
    if (!window.confirm("Delete this record? This cannot be undone.")) return;
    try {
      await apiRequest<void>(`/${section}/${record._id}`, { method: "DELETE" });
      await loadRecords(search.trim());
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Could not delete this record");
    }
  }

  if (!config) {
    return <div className="simple-page"><div className="info-card">This section is not available.</div></div>;
  }

  return (
    <div className="simple-page">
      <div className="simple-heading">
        <div><h1>{config.title}</h1><p>{config.subtitle}</p></div>
        {canCreate && <button className="primary-button" onClick={openCreateForm}><Icon name="plus" size={18} /> Add {config.title.replace(/s$/, "")}</button>}
      </div>

      <section className="module-card">
        <div className="module-toolbar">
          <strong>{config.title} List <span className="record-count">{records.length}</span></strong>
          <input value={search} onChange={(event) => setSearch(event.target.value)} aria-label={`Search ${config.title}`} placeholder={`Search ${config.title.toLowerCase()}...`} />
        </div>
        {error && <div className="module-error" role="alert">{error}<button onClick={() => void loadRecords(search.trim())}>Retry</button></div>}
        <div className="table-wrap">
          <table>
            <thead><tr>{config.columns.map((column) => <th key={column}>{column}</th>)}<th>Actions</th></tr></thead>
            <tbody>
              {loading ? (
                <tr><td className="table-empty" colSpan={config.columns.length + 1}>Loading {config.title.toLowerCase()}...</td></tr>
              ) : records.length === 0 ? (
                <tr><td className="table-empty" colSpan={config.columns.length + 1}>{error ? "Records could not be loaded." : `No ${config.title.toLowerCase()} found. Add one to get started.`}</td></tr>
              ) : records.map((record) => (
                <tr key={record._id}>
                  {config.columns.map((column, index) => {
                    const value = displayValue(columnValue(section, column, record));
                    return <td key={column}>{index === 0 ? <strong>{value}</strong> : value}</td>;
                  })}
                  <td><div className="row-actions">
                    {canUpdate && <button className="text-button" onClick={() => openEditForm(record)}>Edit</button>}
                    {canDelete && <button className="text-button danger" onClick={() => void deleteRecord(record)}>Delete</button>}
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {modalOpen && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setModalOpen(false); }}>
          <section className="form-modal" role="dialog" aria-modal="true" aria-labelledby="record-form-title">
            <div className="modal-heading">
              <div><h2 id="record-form-title">{editing ? `Edit ${config.title.replace(/s$/, "")}` : `Add ${config.title.replace(/s$/, "")}`}</h2><p>Enter the information below.</p></div>
              <button className="modal-close" onClick={() => setModalOpen(false)} aria-label="Close form">×</button>
            </div>
            <form onSubmit={submitForm}>
              <div className="field-grid">
                {formFields.map((field) => {
                  const required = isRequired(section, field.key);
                  const value = initialFieldValue(editing?.[field.key], field.key);
                  const inputType = dateFields.has(field.key) ? (field.key === "arrivalDateTime" ? "datetime-local" : "date")
                    : numberFields.has(field.key) ? "number"
                    : field.key.toLowerCase().includes("email") ? "email"
                    : field.key.toLowerCase().includes("picture") || field.key.toLowerCase().includes("image") || field.key === "hospitalLogo" ? "url"
                    : "text";
                  return (
                    <label key={field.key}>
                      {field.label}{required && <span className="required-mark"> *</span>}
                      {field.options.length > 0 ? (
                        <select name={field.key} defaultValue={value} required={required}>
                          <option value="">Select {field.label.toLowerCase()}</option>
                          {field.options.map((option) => <option key={option} value={option}>{option}</option>)}
                        </select>
                      ) : multilineFields.has(field.key) ? (
                        <textarea name={field.key} defaultValue={value} required={required} placeholder={`Enter ${field.label.toLowerCase()}`} />
                      ) : (
                        <input name={field.key} type={inputType} min={inputType === "number" ? 0 : undefined} step={inputType === "number" ? "any" : undefined} defaultValue={value} required={required} placeholder={`Enter ${field.label.toLowerCase()}`} />
                      )}
                    </label>
                  );
                })}
              </div>
              {formError && <p className="form-error" role="alert">{formError}</p>}
              <div className="modal-actions">
                <button type="button" className="secondary-button" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="primary-button" disabled={saving}>{saving ? "Saving..." : editing ? "Save Changes" : "Add Record"}</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
