"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import Icon from "./Icon";
import { apiRequest, getUserSnapshot, subscribeSession, type SessionUser } from "../lib/api";

type ClinicalRecord = Record<string, unknown> & { _id: string };
type ListResponse = { data: ClinicalRecord[]; pagination?: { pages: number } };
type RelatedPerson = {
  _id: string;
  patientId?: string;
  doctorId?: string;
  firstName: string;
  lastName: string;
};
type MedicationDraft = { medicineName: string; dosage: string; duration: string };
type InvoiceItemDraft = { serviceName: string; quantity: number; price: number };
type ItemResponse = { data: ClinicalRecord };
type ClinicalSection = "medical-records" | "laboratory" | "billing";

const sectionInfo: Record<ClinicalSection, { title: string; subtitle: string; columns: string[]; idField: string }> = {
  "medical-records": {
    title: "Medical Records",
    subtitle: "Patient visits, diagnoses, prescriptions and clinical notes",
    columns: ["Record ID", "Patient Name", "Doctor Name", "Visit Date", "Diagnosis"],
    idField: "recordId",
  },
  laboratory: {
    title: "Laboratory",
    subtitle: "Manage lab tests, results and patient reports",
    columns: ["Test ID", "Patient Name", "Test Name", "Category", "Test Date", "Status"],
    idField: "testId",
  },
  billing: {
    title: "Billing",
    subtitle: "Create invoices and track patient payments",
    columns: ["Invoice ID", "Patient Name", "Patient ID", "Total", "Paid", "Remaining", "Status"],
    idField: "invoiceId",
  },
};

const emptyMedication = (): MedicationDraft => ({ medicineName: "", dosage: "", duration: "" });
const emptyInvoiceItem = (): InvoiceItemDraft => ({ serviceName: "", quantity: 1, price: 0 });

function text(value: unknown) {
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) return value.map((item) => typeof item === "string" ? item : JSON.stringify(item)).join("\n");
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function displayDate(value: unknown) {
  if (!value) return "—";
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString();
}

function numericValue(value: unknown) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function roundMoney(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function personName(person: RelatedPerson) {
  return `${person.firstName || ""} ${person.lastName || ""}`.trim();
}

function Field({ label, wide = false, children }: { label: string; wide?: boolean; children: ReactNode }) {
  return <label className={`clinical-field ${wide ? "clinical-field-wide" : ""}`}><span>{label}</span>{children}</label>;
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;",
  })[character] || character);
}

async function loadLookupRecords(path: string) {
  const firstPage = await apiRequest<ListResponse>(`${path}&page=1`);
  const pageCount = Math.max(1, firstPage.pagination?.pages || 1);
  if (pageCount === 1) return firstPage.data;
  const additionalPages = await Promise.all(
    Array.from({ length: pageCount - 1 }, (_, index) =>
      apiRequest<ListResponse>(`${path}&page=${index + 2}`),
    ),
  );
  return firstPage.data.concat(...additionalPages.map((page) => page.data));
}

export default function ClinicalWorkflowManager({ section }: { section: ClinicalSection }) {
  const info = sectionInfo[section];
  const [records, setRecords] = useState<ClinicalRecord[]>([]);
  const [patients, setPatients] = useState<RelatedPerson[]>([]);
  const [doctors, setDoctors] = useState<RelatedPerson[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [loadedOptionsFor, setLoadedOptionsFor] = useState<ClinicalSection | null>(null);
  const [optionsErrorState, setOptionsErrorState] = useState<{ section: ClinicalSection; message: string } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ClinicalRecord | null>(null);
  const [viewing, setViewing] = useState<ClinicalRecord | null>(null);
  const [viewingLoadingId, setViewingLoadingId] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [medications, setMedications] = useState<MedicationDraft[]>([emptyMedication()]);
  const [invoiceItems, setInvoiceItems] = useState<InvoiceItemDraft[]>([emptyInvoiceItem()]);
  const [discount, setDiscount] = useState("0");
  const [paidAmount, setPaidAmount] = useState("0");
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [reportFile, setReportFile] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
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
  const canRead = user?.permissions?.[section]?.read !== false;
  const canUpdate = user?.permissions?.[section]?.update !== false;
  const canDelete = user?.permissions?.[section]?.delete !== false;
  const editingPatientId = text(editing?.patientId);
  const editingDoctorId = text(editing?.doctorId);
  const editingPatientMissing = Boolean(editingPatientId && !patients.some((patient) => patient.patientId === editingPatientId));
  const editingDoctorMissing = Boolean(editingDoctorId && !doctors.some((doctor) => doctor.doctorId === editingDoctorId));
  const subtotal = roundMoney(invoiceItems.reduce((sum, item) => sum + Math.max(0, item.quantity) * Math.max(0, item.price), 0));
  const discountValue = roundMoney(Math.max(0, numericValue(discount)));
  const paidValue = roundMoney(Math.max(0, numericValue(paidAmount)));
  const remaining = roundMoney(subtotal - discountValue - paidValue);
  const calculatedStatus = remaining < 0 || discountValue > subtotal
    ? "Check amounts"
    : remaining === 0 ? "Paid" : paidValue > 0 ? "Partial" : "Unpaid";
  const optionsLoading = loadedOptionsFor !== section;
  const optionsError = optionsErrorState?.section === section ? optionsErrorState.message : "";

  const loadRecords = useCallback(async (query: string) => {
    setLoading(true);
    setError("");
    try {
      const suffix = query ? `&search=${encodeURIComponent(query)}` : "";
      const response = await apiRequest<ListResponse>(`/${section}?limit=100${suffix}`);
      setRecords(response.data);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : `Could not load ${info.title.toLowerCase()}`);
    } finally {
      setLoading(false);
    }
  }, [info.title, section]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadRecords(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [loadRecords, search]);

  useEffect(() => {
    let active = true;
    const requests: Promise<ClinicalRecord[]>[] = [
      loadLookupRecords("/patients?lookup=true&limit=100"),
    ];
    if (section !== "billing") requests.push(loadLookupRecords("/doctors?status=Active&lookup=true&limit=100"));
    Promise.all(requests)
      .then(([patientRecords, doctorRecords]) => {
        if (!active) return;
        setPatients(patientRecords as RelatedPerson[]);
        setDoctors((doctorRecords || []) as RelatedPerson[]);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setPatients([]);
          setDoctors([]);
          setOptionsErrorState({
            section,
            message: loadError instanceof Error ? loadError.message : "Could not load patient and doctor lists",
          });
        }
      })
      .finally(() => {
        if (active) setLoadedOptionsFor(section);
      });
    return () => { active = false; };
  }, [section]);

  function openCreateForm() {
    setEditing(null);
    setFormError("");
    setUploadError("");
    setMedications([emptyMedication()]);
    setInvoiceItems([emptyInvoiceItem()]);
    setDiscount("0");
    setPaidAmount("0");
    setPaymentMethod("Cash");
    setReportFile("");
    setModalOpen(true);
  }

  async function openEditForm(record: ClinicalRecord) {
    let fullRecord = record;
    if (section === "laboratory") {
      setViewingLoadingId(record._id);
      try {
        const response = await apiRequest<{ data: ClinicalRecord }>(`/${section}/${record._id}`);
        fullRecord = response.data;
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : "Could not load this laboratory report");
        return;
      } finally {
        setViewingLoadingId("");
      }
    }
    const matchingDoctor = doctors.find((doctor) => personName(doctor) === text(fullRecord.doctorName));
    setEditing({
      ...fullRecord,
      doctorId: fullRecord.doctorId || matchingDoctor?.doctorId || "",
    });
    setFormError("");
    setUploadError("");
    if (section === "medical-records") {
      const existing = Array.isArray(fullRecord.prescriptions) ? fullRecord.prescriptions as MedicationDraft[] : [];
      setMedications(existing.length ? existing.map((item) => ({
        medicineName: text(item.medicineName),
        dosage: text(item.dosage),
        duration: text(item.duration),
      })) : [emptyMedication()]);
    }
    if (section === "billing") {
      const existing = Array.isArray(fullRecord.items) ? fullRecord.items as InvoiceItemDraft[] : [];
      const legacyTotal = numericValue(fullRecord.totalAmount) + numericValue(fullRecord.discount);
      setInvoiceItems(existing.length ? existing.map((item) => ({
        serviceName: text(item.serviceName),
        quantity: numericValue(item.quantity) || 1,
        price: numericValue(item.price),
      })) : legacyTotal > 0 ? [{ serviceName: "Existing invoice items", quantity: 1, price: legacyTotal }] : [emptyInvoiceItem()]);
      setDiscount(text(fullRecord.discount || 0));
      setPaidAmount(text(fullRecord.paidAmount || 0));
      const currentMethod = text(fullRecord.paymentMethod);
      setPaymentMethod(["Cash", "Card", "Online"].includes(currentMethod) ? currentMethod : "Cash");
    }
    if (section === "laboratory") setReportFile(text(fullRecord.reportFile));
    setModalOpen(true);
  }

  function selectedPatient(patientId: string) {
    return patients.find((patient) => patient.patientId === patientId);
  }

  function selectedDoctor(doctorId: string) {
    return doctors.find((doctor) => doctor.doctorId === doctorId);
  }

  async function handleReportUpload(file?: File) {
    if (!file) return;
    setUploadError("");
    if (file.type !== "application/pdf" || !file.name.toLowerCase().endsWith(".pdf")) {
      setUploadError("Choose a PDF report file.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError("PDF must be 5 MB or smaller.");
      return;
    }
    setUploading(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Could not read the PDF file"));
        reader.onerror = () => reject(new Error("Could not read the PDF file"));
        reader.readAsDataURL(file);
      });
      setReportFile(dataUrl);
    } catch (fileError) {
      setUploadError(fileError instanceof Error ? fileError.message : "Could not read the PDF file");
    } finally {
      setUploading(false);
    }
  }

  function fieldValue(formData: FormData, key: string) {
    return String(formData.get(key) || "").trim();
  }

  async function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setFormError("");
    const formData = new FormData(event.currentTarget);
    const patientId = fieldValue(formData, "patientId");
    const patient = selectedPatient(patientId);
    if (!patient) {
      setFormError("Select a patient from the patient list.");
      setSaving(false);
      return;
    }

    let payload: Record<string, unknown>;
    if (section === "medical-records") {
      const doctorId = fieldValue(formData, "doctorId");
      const doctor = selectedDoctor(doctorId);
      if (!doctor) {
        setFormError("Select a doctor from the doctor list.");
        setSaving(false);
        return;
      }
      const prescriptions = medications
        .map((item) => ({ medicineName: item.medicineName.trim(), dosage: item.dosage.trim(), duration: item.duration.trim() }))
        .filter((item) => item.medicineName || item.dosage || item.duration);
      if (prescriptions.some((item) => !item.medicineName || !item.dosage || !item.duration)) {
        setFormError("Complete the medicine name, dose and duration for each prescription.");
        setSaving(false);
        return;
      }
      const attachments = fieldValue(formData, "attachments")
        .split(/\r?\n/)
        .map((item) => item.trim())
        .filter(Boolean);
      payload = {
        patientId,
        patientName: personName(patient),
        doctorId,
        doctorName: personName(doctor),
        visitDate: fieldValue(formData, "visitDate"),
        symptoms: fieldValue(formData, "symptoms"),
        diagnosis: fieldValue(formData, "diagnosis"),
        prescriptions,
        treatmentPlan: fieldValue(formData, "treatmentPlan"),
        bloodPressure: fieldValue(formData, "bloodPressure"),
        temperature: fieldValue(formData, "temperature") ? Number(fieldValue(formData, "temperature")) : undefined,
        heartRate: fieldValue(formData, "heartRate") ? Number(fieldValue(formData, "heartRate")) : undefined,
        weight: fieldValue(formData, "weight") ? Number(fieldValue(formData, "weight")) : undefined,
        followUpDate: fieldValue(formData, "followUpDate") || undefined,
        attachments,
      };
    } else if (section === "laboratory") {
      const doctorId = fieldValue(formData, "doctorId");
      const doctor = selectedDoctor(doctorId);
      if (!doctor) {
        setFormError("Select the referring doctor from the doctor list.");
        setSaving(false);
        return;
      }
      payload = {
        patientId,
        patientName: personName(patient),
        doctorId,
        doctorName: personName(doctor),
        testName: fieldValue(formData, "testName"),
        testCategory: fieldValue(formData, "testCategory"),
        testDate: fieldValue(formData, "testDate") || undefined,
        sampleType: fieldValue(formData, "sampleType"),
        price: fieldValue(formData, "price") ? Number(fieldValue(formData, "price")) : 0,
        testStatus: fieldValue(formData, "testStatus"),
        result: fieldValue(formData, "result"),
        normalRange: fieldValue(formData, "normalRange"),
        reportFile,
        remarks: fieldValue(formData, "remarks"),
      };
    } else {
      const items = invoiceItems
        .map((item) => ({ serviceName: item.serviceName.trim(), quantity: Number(item.quantity), price: Number(item.price) }))
        .filter((item) => item.serviceName || item.quantity || item.price);
      if (!items.length || items.some((item) => !item.serviceName || !Number.isFinite(item.quantity) || item.quantity <= 0 || !Number.isFinite(item.price) || item.price < 0)) {
        setFormError("Each invoice item needs a service name, positive quantity and non-negative price.");
        setSaving(false);
        return;
      }
      const discountNumber = roundMoney(Number(fieldValue(formData, "discount") || 0));
      const paidNumber = roundMoney(Number(fieldValue(formData, "paidAmount") || 0));
      const totalAmount = roundMoney(items.reduce((sum, item) => sum + item.quantity * item.price, 0));
      const discountedTotal = roundMoney(totalAmount - discountNumber);
      if (!Number.isFinite(discountNumber) || discountNumber < 0 || discountNumber > totalAmount) {
        setFormError("Discount must be between zero and the total amount.");
        setSaving(false);
        return;
      }
      if (!Number.isFinite(paidNumber) || paidNumber < 0 || paidNumber > discountedTotal) {
        setFormError("Paid amount cannot exceed the remaining invoice balance.");
        setSaving(false);
        return;
      }
      payload = {
        patientId,
        patientName: personName(patient),
        invoiceDate: fieldValue(formData, "invoiceDate"),
        items,
        totalAmount,
        discount: discountNumber,
        paidAmount: paidNumber,
        remainingBalance: roundMoney(discountedTotal - paidNumber),
        paymentMethod: fieldValue(formData, "paymentMethod"),
        paymentStatus: roundMoney(discountedTotal - paidNumber) === 0 ? "Paid" : paidNumber > 0 ? "Partial" : "Unpaid",
      };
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

  async function deleteRecord(record: ClinicalRecord) {
    if (!window.confirm("Delete this record? This cannot be undone.")) return;
    try {
      await apiRequest<void>(`/${section}/${record._id}`, { method: "DELETE" });
      await loadRecords(search.trim());
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Could not delete this record");
    }
  }

  async function openView(record: ClinicalRecord) {
    if (section !== "laboratory") {
      setViewing(record);
      return;
    }
    setViewingLoadingId(record._id);
    setError("");
    try {
      const response = await apiRequest<{ data: ClinicalRecord }>(`/${section}/${record._id}`);
      setViewing(response.data);
    } catch (viewError) {
      setError(viewError instanceof Error ? viewError.message : "Could not load this laboratory report");
    } finally {
      setViewingLoadingId("");
    }
  }

  function viewFields(record: ClinicalRecord): [string, unknown][] {
    if (section === "medical-records") {
      return [
        ["Record ID", record.recordId], ["Patient", record.patientName], ["Doctor", record.doctorName],
        ["Visit Date", displayDate(record.visitDate)], ["Symptoms / Chief Complaint", record.symptoms],
        ["Diagnosis", record.diagnosis], ["Treatment / Notes", record.treatmentPlan],
        ["Blood Pressure", record.bloodPressure], ["Temperature", record.temperature],
        ["Pulse", record.heartRate], ["Weight", record.weight], ["Follow-up Date", displayDate(record.followUpDate)],
        ["Attachments", record.attachments],
      ];
    }
    if (section === "laboratory") {
      return [
        ["Test ID", record.testId], ["Patient", record.patientName], ["Referred By", record.doctorName],
        ["Test Name", record.testName], ["Category", record.testCategory], ["Test Date", displayDate(record.testDate)],
        ["Sample Type", record.sampleType], ["Price", record.price], ["Status", record.testStatus],
        ["Result / Report Value", record.result], ["Normal Range", record.normalRange], ["Remarks", record.remarks],
      ];
    }
    return [
      ["Invoice ID", record.invoiceId], ["Patient", record.patientName], ["Patient ID", record.patientId],
      ["Invoice Date", displayDate(record.invoiceDate)], ["Total Amount", record.totalAmount],
      ["Discount", record.discount], ["Paid Amount", record.paidAmount],
      ["Remaining Balance", record.remainingBalance], ["Payment Method", record.paymentMethod],
      ["Payment Status", record.paymentStatus],
    ];
  }

  function printRecord(record: ClinicalRecord) {
    const rows = viewFields(record)
      .filter(([, value]) => value !== undefined && value !== null && value !== "")
      .map(([label, value]) => `<tr><th>${escapeHtml(String(label))}</th><td>${escapeHtml(text(value))}</td></tr>`)
      .join("");
    const lines = section === "billing" && Array.isArray(record.items)
      ? `<h2>Invoice Items</h2><table><thead><tr><th>Service</th><th>Qty</th><th>Price</th><th>Amount</th></tr></thead><tbody>${(record.items as InvoiceItemDraft[]).map((item) => `<tr><td>${escapeHtml(text(item.serviceName))}</td><td>${escapeHtml(text(item.quantity))}</td><td>${escapeHtml(text(item.price))}</td><td>${escapeHtml(text(numericValue(item.quantity) * numericValue(item.price)))}</td></tr>`).join("")}</tbody></table>`
      : section === "medical-records" && Array.isArray(record.prescriptions)
        ? `<h2>Prescriptions</h2><table><thead><tr><th>Medicine</th><th>Dose</th><th>Duration</th></tr></thead><tbody>${(record.prescriptions as MedicationDraft[]).map((item) => `<tr><td>${escapeHtml(text(item.medicineName))}</td><td>${escapeHtml(text(item.dosage))}</td><td>${escapeHtml(text(item.duration))}</td></tr>`).join("")}</tbody></table>`
        : "";
    const printWindow = window.open("", "_blank", "width=850,height=700");
    if (!printWindow) {
      setError("Allow pop-ups to print this record.");
      return;
    }
    printWindow.opener = null;
    printWindow.document.write(`<!doctype html><html><head><title>${escapeHtml(info.title)}</title><style>body{font:14px Arial,sans-serif;color:#222;margin:36px}h1{font-size:22px}h2{font-size:16px;margin:26px 0 8px}table{width:100%;border-collapse:collapse;margin:12px 0 22px}th,td{text-align:left;padding:9px;border:1px solid #dfe3e9;vertical-align:top}th{width:30%;background:#f5f6f9}thead th{width:auto}@media print{body{margin:18mm}}</style></head><body><h1>${escapeHtml(info.title)}</h1><table>${rows}</table>${lines}</body></html>`);
    printWindow.document.close();
    printWindow.focus();
    window.setTimeout(() => printWindow.print(), 250);
  }

  function columnValue(record: ClinicalRecord, column: string) {
    if (column === "Record ID") return text(record.recordId);
    if (column === "Test ID") return text(record.testId);
    if (column === "Invoice ID") return text(record.invoiceId);
    if (column === "Patient Name") return text(record.patientName);
    if (column === "Doctor Name") return text(record.doctorName);
    if (column === "Patient ID") return text(record.patientId);
    if (column === "Visit Date" || column === "Test Date") return displayDate(section === "medical-records" ? record.visitDate : record.testDate);
    if (column === "Diagnosis") return text(record.diagnosis);
    if (column === "Test Name") return text(record.testName);
    if (column === "Category") return text(record.testCategory);
    if (column === "Status") return text(record.testStatus);
    if (column === "Total") return numericValue(record.totalAmount).toLocaleString();
    if (column === "Paid") return numericValue(record.paidAmount).toLocaleString();
    if (column === "Remaining") return numericValue(record.remainingBalance).toLocaleString();
    return "—";
  }

  function invoiceItemChange(index: number, key: keyof InvoiceItemDraft, value: string) {
    setInvoiceItems((current) => current.map((item, itemIndex) => itemIndex === index
      ? { ...item, [key]: key === "serviceName" ? value : Number(value) || 0 }
      : item));
  }

  function medicationChange(index: number, key: keyof MedicationDraft, value: string) {
    setMedications((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, [key]: value } : item));
  }

  if (!canRead) {
    return <div className="simple-page"><div className="info-card">You do not have permission to view this section.</div></div>;
  }

  return (
    <div className="simple-page">
      <div className="simple-heading">
        <div><h1>{info.title}</h1><p>{info.subtitle}</p></div>
        {canCreate && <button className="primary-button" onClick={openCreateForm}><Icon name="plus" size={18} /> Add {section === "medical-records" ? "Medical Record" : section === "laboratory" ? "Lab Test" : "Invoice"}</button>}
      </div>

      {optionsError && <div className="module-error" role="alert">{optionsError}<button onClick={() => window.location.reload()}>Retry</button></div>}
      {error && <div className="module-error" role="alert">{error}<button onClick={() => void loadRecords(search.trim())}>Retry</button></div>}

      <section className="module-card">
        <div className="module-toolbar">
          <strong>{info.title} List <span className="record-count">{records.length}</span></strong>
          <input value={search} onChange={(event) => setSearch(event.target.value)} aria-label={`Search ${info.title}`} placeholder={`Search ${info.title.toLowerCase()}...`} />
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr>{info.columns.map((column) => <th key={column}>{column}</th>)}<th>Actions</th></tr></thead>
            <tbody>
              {loading ? (
                <tr><td className="table-empty" colSpan={info.columns.length + 1}>Loading {info.title.toLowerCase()}...</td></tr>
              ) : records.length === 0 ? (
                <tr><td className="table-empty" colSpan={info.columns.length + 1}>No {info.title.toLowerCase()} found.</td></tr>
              ) : records.map((record) => (
                <tr key={record._id}>
                  {info.columns.map((column, index) => {
                    const value = columnValue(record, column);
                    const isStatus = column === "Status";
                    return <td key={column}>{isStatus
                      ? <span className={`clinical-status ${value.toLowerCase().replace(/\s+/g, "-")}`}>{value || "—"}</span>
                      : index === 0 ? <strong>{value || "—"}</strong> : value || "—"}</td>;
                  })}
                  <td><div className="row-actions clinical-actions">
                    <button className="text-button" onClick={() => void openView(record)} disabled={viewingLoadingId === record._id}>{viewingLoadingId === record._id ? "Loading..." : section === "laboratory" ? "View Report" : "View"}</button>
                    {canUpdate && <button className="text-button" onClick={() => void openEditForm(record)} disabled={viewingLoadingId === record._id}>{viewingLoadingId === record._id ? "Loading..." : "Edit"}</button>}
                    {section !== "laboratory" && <button className="text-button" onClick={() => printRecord(record)}>{section === "billing" ? "Print Invoice" : "Print"}</button>}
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
          <section className="form-modal clinical-modal" role="dialog" aria-modal="true" aria-labelledby="clinical-form-title">
            <div className="modal-heading">
              <div><h2 id="clinical-form-title">{editing ? `Edit ${section === "medical-records" ? "Medical Record" : section === "laboratory" ? "Lab Test" : "Invoice"}` : `Add ${section === "medical-records" ? "Medical Record" : section === "laboratory" ? "Lab Test" : "Invoice"}`}</h2><p>Enter the details below.</p></div>
              <button className="modal-close" onClick={() => setModalOpen(false)} aria-label="Close form">×</button>
            </div>
            {optionsLoading ? <p className="clinical-loading">Loading patient and doctor lists...</p> : (
              <form onSubmit={submitForm}>
                {section === "medical-records" && (
                  <div className="clinical-form-grid">
                    <Field label="Patient *">
                      <select name="patientId" defaultValue={text(editing?.patientId)} required>
                        <option value="">Select patient</option>
                        {editingPatientMissing && <option value={editingPatientId}>{text(editing?.patientName)} — {editingPatientId} (not in current list)</option>}
                        {patients.map((patient) => <option key={patient._id} value={patient.patientId}>{personName(patient)} — {patient.patientId}</option>)}
                      </select>
                    </Field>
                    <Field label="Doctor *">
                      <select name="doctorId" defaultValue={text(editing?.doctorId)} required>
                        <option value="">Select doctor</option>
                        {editingDoctorMissing && <option value={editingDoctorId}>{text(editing?.doctorName)} (not active)</option>}
                        {doctors.map((doctor) => <option key={doctor._id} value={doctor.doctorId}>{personName(doctor)}</option>)}
                      </select>
                    </Field>
                    <Field label="Visit Date *"><input name="visitDate" type="date" defaultValue={text(editing?.visitDate).slice(0, 10)} required /></Field>
                    <Field label="Follow-up Date"><input name="followUpDate" type="date" defaultValue={text(editing?.followUpDate).slice(0, 10)} /></Field>
                    <Field label="Symptoms / Chief Complaint" wide><textarea name="symptoms" rows={3} defaultValue={text(editing?.symptoms)} /></Field>
                    <Field label="Diagnosis" wide><textarea name="diagnosis" rows={2} defaultValue={text(editing?.diagnosis)} /></Field>
                    <div className="clinical-nested-section">
                      <div className="clinical-nested-heading"><div><strong>Prescription</strong><small>Add one or more medicines</small></div><button type="button" className="secondary-button" onClick={() => setMedications((current) => [...current, emptyMedication()])}>Add medicine</button></div>
                      {medications.map((item, index) => (
                        <div className="clinical-nested-row" key={`medication-${index}`}>
                          <Field label="Medicine Name"><input value={item.medicineName} onChange={(event) => medicationChange(index, "medicineName", event.target.value)} placeholder="Medicine name" /></Field>
                          <Field label="Dose"><input value={item.dosage} onChange={(event) => medicationChange(index, "dosage", event.target.value)} placeholder="e.g. 500 mg" /></Field>
                          <Field label="Duration"><input value={item.duration} onChange={(event) => medicationChange(index, "duration", event.target.value)} placeholder="e.g. 7 days" /></Field>
                          {medications.length > 1 && <button type="button" className="text-button danger clinical-remove" onClick={() => setMedications((current) => current.filter((_, itemIndex) => itemIndex !== index))}>Remove</button>}
                        </div>
                      ))}
                    </div>
                    <Field label="Treatment / Notes" wide><textarea name="treatmentPlan" rows={3} defaultValue={text(editing?.treatmentPlan)} /></Field>
                    <Field label="Blood Pressure"><input name="bloodPressure" defaultValue={text(editing?.bloodPressure)} placeholder="e.g. 120/80 mmHg" /></Field>
                    <Field label="Temperature (°C)"><input name="temperature" type="number" min="0" step="any" defaultValue={text(editing?.temperature)} /></Field>
                    <Field label="Pulse (bpm)"><input name="heartRate" type="number" min="0" step="1" defaultValue={text(editing?.heartRate)} /></Field>
                    <Field label="Weight (kg)"><input name="weight" type="number" min="0" step="any" defaultValue={text(editing?.weight)} /></Field>
                    <Field label="Attachments (optional)" wide><textarea name="attachments" rows={2} defaultValue={text(editing?.attachments)} placeholder="Add one attachment URL or note per line" /></Field>
                  </div>
                )}

                {section === "laboratory" && (
                  <div className="clinical-form-grid">
                    <Field label="Patient *">
                      <select name="patientId" defaultValue={text(editing?.patientId)} required>
                        <option value="">Select patient</option>
                        {editingPatientMissing && <option value={editingPatientId}>{text(editing?.patientName)} — {editingPatientId} (not in current list)</option>}
                        {patients.map((patient) => <option key={patient._id} value={patient.patientId}>{personName(patient)} — {patient.patientId}</option>)}
                      </select>
                    </Field>
                    <Field label="Referred By (Doctor) *">
                      <select name="doctorId" defaultValue={text(editing?.doctorId)} required>
                        <option value="">Select doctor</option>
                        {editingDoctorMissing && <option value={editingDoctorId}>{text(editing?.doctorName)} (not active)</option>}
                        {doctors.map((doctor) => <option key={doctor._id} value={doctor.doctorId}>{personName(doctor)}</option>)}
                      </select>
                    </Field>
                    <Field label="Test Name *">
                      <input name="testName" list="lab-test-names" defaultValue={text(editing?.testName)} required />
                      <datalist id="lab-test-names"><option value="CBC" /><option value="Blood Sugar" /><option value="X-Ray" /><option value="Lipid Profile" /><option value="Urine Test" /><option value="Thyroid Test" /></datalist>
                    </Field>
                    <Field label="Test Category *">
                      <select name="testCategory" defaultValue={text(editing?.testCategory)} required>
                        <option value="">Select category</option><option>Blood</option><option>Urine</option><option>Radiology</option><option>Other</option>
                        {Boolean(editing?.testCategory) && !["Blood", "Urine", "Radiology", "Other"].includes(text(editing?.testCategory)) && <option value={text(editing?.testCategory)}>{text(editing?.testCategory)} (existing)</option>}
                      </select>
                    </Field>
                    <Field label="Test Date *"><input name="testDate" type="date" defaultValue={text(editing?.testDate).slice(0, 10)} required /></Field>
                    <Field label="Sample Type"><input name="sampleType" defaultValue={text(editing?.sampleType)} placeholder="e.g. Blood, Urine" /></Field>
                    <Field label="Price"><input name="price" type="number" min="0" step="any" defaultValue={text(editing?.price ?? 0)} /></Field>
                    <Field label="Status *">
                      <select name="testStatus" defaultValue={text(editing?.testStatus || "Pending")} required>
                        <option>Pending</option><option>In Progress</option><option>Completed</option>
                        {editing?.testStatus === "Cancelled" && <option>Cancelled</option>}
                      </select>
                    </Field>
                    <Field label="Result / Report Value" wide><textarea name="result" rows={2} defaultValue={text(editing?.result)} /></Field>
                    <Field label="Normal Range"><input name="normalRange" defaultValue={text(editing?.normalRange)} /></Field>
                    <div className="clinical-field clinical-field-wide">
                      <label htmlFor="lab-report-file">Report File (PDF)</label>
                      <input id="lab-report-file" type="file" accept="application/pdf,.pdf" onChange={(event) => {
                        const file = event.target.files?.[0];
                        event.target.value = "";
                        void handleReportUpload(file);
                      }} />
                      {uploading && <small className="clinical-hint">Reading PDF...</small>}
                      {reportFile && <span className="clinical-file-status">PDF attached <button type="button" className="text-button danger" onClick={() => setReportFile("")}>Remove</button></span>}
                      {uploadError && <small className="form-error">{uploadError}</small>}
                      <small className="clinical-hint">PDF only, maximum 5 MB.</small>
                    </div>
                    <Field label="Remarks" wide><textarea name="remarks" rows={2} defaultValue={text(editing?.remarks)} /></Field>
                  </div>
                )}

                {section === "billing" && (
                  <div className="clinical-form-grid">
                    <Field label="Patient *">
                      <select name="patientId" defaultValue={text(editing?.patientId)} required>
                        <option value="">Select patient</option>
                        {editingPatientMissing && <option value={editingPatientId}>{text(editing?.patientName)} — {editingPatientId} (not in current list)</option>}
                        {patients.map((patient) => <option key={patient._id} value={patient.patientId}>{personName(patient)} — {patient.patientId}</option>)}
                      </select>
                    </Field>
                    <Field label="Invoice Date *"><input name="invoiceDate" type="date" defaultValue={text(editing?.invoiceDate).slice(0, 10) || new Date().toISOString().slice(0, 10)} required /></Field>
                    <div className="clinical-nested-section">
                      <div className="clinical-nested-heading"><div><strong>Invoice Items</strong><small>Doctor fee, lab test, medicine, room or other service</small></div><button type="button" className="secondary-button" onClick={() => setInvoiceItems((current) => [...current, emptyInvoiceItem()])}>Add item</button></div>
                      <datalist id="billing-service-names"><option value="Doctor fee" /><option value="Lab test" /><option value="Medicine" /><option value="Room charges" /></datalist>
                      {invoiceItems.map((item, index) => (
                        <div className="clinical-nested-row invoice-item-row" key={`invoice-item-${index}`}>
                          <Field label="Service Name"><input list="billing-service-names" value={item.serviceName} onChange={(event) => invoiceItemChange(index, "serviceName", event.target.value)} placeholder="Service name" /></Field>
                          <Field label="Quantity"><input type="number" min="0.01" step="any" value={item.quantity || ""} onChange={(event) => invoiceItemChange(index, "quantity", event.target.value)} /></Field>
                          <Field label="Price"><input type="number" min="0" step="any" value={item.price || ""} onChange={(event) => invoiceItemChange(index, "price", event.target.value)} /></Field>
                          {invoiceItems.length > 1 && <button type="button" className="text-button danger clinical-remove" onClick={() => setInvoiceItems((current) => current.filter((_, itemIndex) => itemIndex !== index))}>Remove</button>}
                        </div>
                      ))}
                    </div>
                    <div className="clinical-invoice-summary">
                      <div><span>Total Amount</span><strong>{subtotal.toLocaleString()}</strong></div>
                      <Field label="Discount"><input name="discount" type="number" min="0" step="any" value={discount} onChange={(event) => setDiscount(event.target.value)} /></Field>
                      <Field label="Paid Amount"><input name="paidAmount" type="number" min="0" step="any" value={paidAmount} onChange={(event) => setPaidAmount(event.target.value)} /></Field>
                      <div><span>Remaining Balance</span><strong>{remaining.toLocaleString()}</strong></div>
                    </div>
                    <Field label="Payment Method *">
                      <select name="paymentMethod" value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)} required>
                        <option>Cash</option><option>Card</option><option>Online</option>
                      </select>
                    </Field>
                    <Field label="Payment Status"><input value={calculatedStatus} readOnly aria-readonly="true" /></Field>
                  </div>
                )}
                {formError && <p className="form-error" role="alert">{formError}</p>}
                <div className="modal-actions">
                  <button type="button" className="secondary-button" onClick={() => setModalOpen(false)}>Cancel</button>
                  <button type="submit" className="primary-button" disabled={saving || uploading}>{saving ? "Saving..." : editing ? "Save Changes" : "Add Record"}</button>
                </div>
              </form>
            )}
          </section>
        </div>
      )}

      {viewing && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setViewing(null); }}>
          <section className="form-modal clinical-view-modal" role="dialog" aria-modal="true" aria-labelledby="clinical-view-title">
            <div className="modal-heading">
              <div><h2 id="clinical-view-title">{section === "medical-records" ? "Medical Record" : section === "laboratory" ? "Lab Report" : "Invoice Details"}</h2><p>{text(viewing[info.idField])}</p></div>
              <button className="modal-close" onClick={() => setViewing(null)} aria-label="Close details">×</button>
            </div>
            <dl className="clinical-detail-grid">
              {viewFields(viewing).map(([label, value]) => <div key={String(label)}><dt>{label}</dt><dd>{text(value) || "—"}</dd></div>)}
            </dl>
            {section === "medical-records" && Array.isArray(viewing.prescriptions) && (
              <section className="clinical-detail-section"><h3>Prescriptions</h3><div className="table-wrap"><table><thead><tr><th>Medicine</th><th>Dose</th><th>Duration</th></tr></thead><tbody>
                {(viewing.prescriptions as MedicationDraft[]).map((item, index) => <tr key={`${item.medicineName}-${index}`}><td>{item.medicineName}</td><td>{item.dosage}</td><td>{item.duration}</td></tr>)}
              </tbody></table></div></section>
            )}
            {section === "laboratory" && typeof viewing.reportFile === "string" && viewing.reportFile && (
              <section className="clinical-detail-section"><h3>Report File</h3><iframe className="clinical-report-frame" title="Laboratory PDF report" src={viewing.reportFile} /></section>
            )}
            {section === "billing" && Array.isArray(viewing.items) && (
              <section className="clinical-detail-section"><h3>Invoice Items</h3><div className="table-wrap"><table><thead><tr><th>Service</th><th>Quantity</th><th>Price</th><th>Amount</th></tr></thead><tbody>
                {(viewing.items as InvoiceItemDraft[]).map((item, index) => <tr key={`${item.serviceName}-${index}`}><td>{item.serviceName}</td><td>{item.quantity}</td><td>{numericValue(item.price).toLocaleString()}</td><td>{(numericValue(item.quantity) * numericValue(item.price)).toLocaleString()}</td></tr>)}
              </tbody></table></div></section>
            )}
            <div className="modal-actions">
              <button type="button" className="secondary-button" onClick={() => setViewing(null)}>Close</button>
              {section !== "laboratory" && <button type="button" className="primary-button" onClick={() => printRecord(viewing)}>{section === "billing" ? "Print Invoice" : "Print Record"}</button>}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
