"use client";

import { useCallback, useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import Icon from "./Icon";
import { apiRequest, clearSession, type SessionUser } from "../lib/api";
import {
  permissionActions,
  permissionResources,
  roleOptions,
  settingsSections,
  type SettingsField,
} from "./settingsConfig";

type SettingsValue = string | number | boolean | null | SettingsValue[] | SettingsObject;
type SettingsObject = { [key: string]: SettingsValue };
type SettingsResponse = { data: SettingsObject };
type UserRecord = {
  id?: string;
  _id?: string;
  fullName: string;
  email: string;
  role: string;
  status: "Active" | "Inactive";
  createdAt?: string;
  lastLoginAt?: string;
  twoFactorEnabled?: boolean;
};
type UsersResponse = { data: UserRecord[]; total: number };
type SessionRecord = {
  id: string;
  ipAddress: string;
  userAgent: string;
  createdAt: string;
  lastSeenAt: string;
  expiresAt: string;
  current: boolean;
};
type LoginHistoryRecord = { loggedInAt: string; ipAddress: string; userAgent: string };
type UserDraft = { fullName: string; email: string; password: string; role: string; status: "Active" | "Inactive" };

const emptyUserDraft: UserDraft = {
  fullName: "",
  email: "",
  password: "",
  role: "doctor",
  status: "Active",
};

const roleLabels = Object.fromEntries(roleOptions.map((role) => [role.value, role.label]));

function isObject(value: SettingsValue | undefined): value is SettingsObject {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function readPath(source: SettingsObject, path: string): SettingsValue | undefined {
  let value: SettingsValue | undefined = source;
  for (const key of path.split(".")) {
    if (!isObject(value)) return undefined;
    value = value[key];
  }
  return value;
}

function writePath(source: SettingsObject, path: string, value: SettingsValue): SettingsObject {
  const [key, ...remaining] = path.split(".");
  if (remaining.length === 0) return { ...source, [key]: value };
  const child = isObject(source[key]) ? source[key] as SettingsObject : {};
  return { ...source, [key]: writePath(child, remaining.join("."), value) };
}

function valueAsText(value: SettingsValue | undefined) {
  if (typeof value === "string" || typeof value === "number") return String(value);
  return "";
}

function fileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Could not read the selected image"));
    reader.onerror = () => reject(new Error("Could not read the selected image"));
    reader.readAsDataURL(file);
  });
}

function FieldControl({
  field,
  value,
  disabled,
  onChange,
  onFile,
}: {
  field: SettingsField;
  value: SettingsValue | undefined;
  disabled: boolean;
  onChange: (value: SettingsValue) => void;
  onFile: (file: File) => void;
}) {
  if (field.type === "toggle") {
    return (
      <label className="settings-toggle">
        <span><strong>{field.label}</strong>{field.help && <small>{field.help}</small>}</span>
        <input type="checkbox" checked={value === true} disabled={disabled} onChange={(event) => onChange(event.target.checked)} />
      </label>
    );
  }

  if (field.type === "file") {
    const image = valueAsText(value);
    return (
      <label className={`settings-field ${field.wide ? "settings-field-wide" : ""}`}>
        <span>{field.label}</span>
        <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" disabled={disabled} onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onFile(file);
          event.target.value = "";
        }} />
        {field.help && <small>{field.help}</small>}
        {image && <Image className="settings-image-preview" src={image} alt={`${field.label} preview`} width={180} height={100} unoptimized />}
      </label>
    );
  }

  const textValue = valueAsText(value);
  const commonProps = {
    disabled,
    value: textValue,
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      const nextValue = field.type === "number" && event.target.value !== ""
        ? Number(event.target.value)
        : event.target.value;
      onChange(nextValue);
    },
  };

  return (
    <label className={`settings-field ${field.wide ? "settings-field-wide" : ""}`}>
      <span>{field.label}</span>
      {field.type === "textarea" ? (
        <textarea {...commonProps} rows={3} />
      ) : field.type === "select" ? (
        <select {...commonProps}>{(field.options || []).map((option) => <option key={option}>{option}</option>)}</select>
      ) : (
        <input {...commonProps} type={field.type || "text"} min={field.type === "number" ? 0 : undefined} />
      )}
      {field.help && <small>{field.help}</small>}
    </label>
  );
}

export default function SettingsManager() {
  const router = useRouter();
  const [settings, setSettings] = useState<SettingsObject>({});
  const [activeSection, setActiveSection] = useState("profile");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [totalUsers, setTotalUsers] = useState(0);
  const [currentUser, setCurrentUser] = useState<SessionUser | null>(null);
  const [userFormOpen, setUserFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserRecord | null>(null);
  const [userDraft, setUserDraft] = useState<UserDraft>(emptyUserDraft);
  const [userSaving, setUserSaving] = useState(false);
  const [userError, setUserError] = useState("");
  const [selectedRole, setSelectedRole] = useState("doctor");
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [loginHistory, setLoginHistory] = useState<LoginHistoryRecord[]>([]);
  const [securityError, setSecurityError] = useState("");
  const [passwordDraft, setPasswordDraft] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [twoFactorSecret, setTwoFactorSecret] = useState("");
  const [twoFactorCode, setTwoFactorCode] = useState("");
  const [disableTwoFactorDraft, setDisableTwoFactorDraft] = useState({ password: "", code: "" });
  const [securityBusy, setSecurityBusy] = useState(false);

  const activeSectionInfo = useMemo(
    () => settingsSections.find((section) => section.id === activeSection) || settingsSections[0],
    [activeSection],
  );

  const loadUsers = useCallback(async () => {
    const response = await apiRequest<UsersResponse>("/users");
    setUsers(response.data);
    setTotalUsers(response.total);
  }, []);

  const loadSecurity = useCallback(async () => {
    const [userResponse, sessionResponse, historyResponse] = await Promise.all([
      apiRequest<{ data: SessionUser }>("/auth/me"),
      apiRequest<{ data: SessionRecord[] }>("/auth/sessions"),
      apiRequest<{ data: LoginHistoryRecord[] }>("/auth/history"),
    ]);
    setCurrentUser(userResponse.data);
    setSessions(sessionResponse.data);
    setLoginHistory(historyResponse.data);
  }, []);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [settingsResponse] = await Promise.all([
        apiRequest<SettingsResponse>("/settings"),
        loadUsers(),
        loadSecurity(),
      ]);
      setSettings(settingsResponse.data);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load hospital settings");
    } finally {
      setLoading(false);
    }
  }, [loadSecurity, loadUsers]);

  useEffect(() => {
    void Promise.resolve().then(loadSettings);
  }, [loadSettings]);

  function updateField(path: string, value: SettingsValue) {
    setSettings((current) => writePath(current, path, value));
    setNotice("");
  }

  async function handleFile(path: string, file: File) {
    if (file.size > 300 * 1024) {
      setError("Image must be 300 KB or smaller.");
      return;
    }
    if (!file.type.startsWith("image/")) {
      setError("Choose a valid image file.");
      return;
    }
    try {
      updateField(path, await fileAsDataUrl(file));
      setError("");
    } catch (fileError) {
      setError(fileError instanceof Error ? fileError.message : "Could not read image");
    }
  }

  async function saveSettings(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    const payload: SettingsObject = {};
    for (const key of ["hospitalName", "hospitalLogo", "hospitalAddress", "contactInformation", "userManagement", "rolesPermissions", "notificationSettings", "systemSettings"]) {
      const value = settings[key];
      if (value !== undefined) payload[key] = value;
    }
    try {
      const response = await apiRequest<SettingsResponse>("/settings", {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      setSettings(response.data);
      setNotice("Settings saved successfully.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save settings");
    } finally {
      setSaving(false);
    }
  }

  async function saveUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setUserSaving(true);
    setUserError("");
    const userId = editingUser?._id || editingUser?.id;
    const payload: Record<string, string> = {
      fullName: userDraft.fullName.trim(),
      email: userDraft.email.trim(),
      ...(editingUser ? { status: userDraft.status, ...(userDraft.password ? { password: userDraft.password } : {}) } : { password: userDraft.password }),
    };
    if (!editingUser || userDraft.role !== editingUser.role) payload.role = userDraft.role;
    try {
      await apiRequest<{ data: UserRecord }>(editingUser ? `/users/${userId}` : "/users", {
        method: editingUser ? "PATCH" : "POST",
        body: JSON.stringify(payload),
      });
      setEditingUser(null);
      setUserDraft(emptyUserDraft);
      await loadUsers();
      setNotice(editingUser ? "User updated successfully." : "User created successfully.");
      setUserFormOpen(false);
    } catch (saveError) {
      setUserError(saveError instanceof Error ? saveError.message : "Could not save user");
    } finally {
      setUserSaving(false);
    }
  }

  function startCreateUser() {
    setUserFormOpen(true);
    setEditingUser(null);
    setUserDraft(emptyUserDraft);
    setUserError("");
  }

  function startEditUser(user: UserRecord) {
    setUserFormOpen(true);
    setEditingUser(user);
    setUserDraft({
      fullName: user.fullName,
      email: user.email,
      password: "",
      role: user.role,
      status: user.status || "Active",
    });
    setUserError("");
  }

  async function toggleUserStatus(user: UserRecord) {
    const id = user._id || user.id;
    if (!id) return;
    const status = user.status === "Active" ? "Inactive" : "Active";
    if (status === "Inactive" && !window.confirm(`Deactivate ${user.fullName}'s account? They will be signed out.`)) return;
    setUserError("");
    try {
      await apiRequest<{ data: UserRecord }>(`/users/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      await loadUsers();
      setNotice(status === "Inactive" ? "User deactivated." : "User activated.");
    } catch (updateError) {
      setUserError(updateError instanceof Error ? updateError.message : "Could not update user status");
    }
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSecurityError("");
    if (passwordDraft.newPassword !== passwordDraft.confirmPassword) {
      setSecurityError("New password and confirmation do not match.");
      return;
    }
    setSecurityBusy(true);
    try {
      await apiRequest("/auth/password", {
        method: "PATCH",
        body: JSON.stringify({ currentPassword: passwordDraft.currentPassword, newPassword: passwordDraft.newPassword }),
      });
      clearSession();
      router.replace("/login");
    } catch (changeError) {
      setSecurityError(changeError instanceof Error ? changeError.message : "Could not change password");
    } finally {
      setSecurityBusy(false);
    }
  }

  async function beginTwoFactorSetup() {
    setSecurityBusy(true);
    setSecurityError("");
    try {
      const response = await apiRequest<{ data: { secret: string; otpAuthUrl: string } }>("/auth/2fa/setup", { method: "POST" });
      setTwoFactorSecret(response.data.secret);
    } catch (setupError) {
      setSecurityError(setupError instanceof Error ? setupError.message : "Could not start two-factor setup");
    } finally {
      setSecurityBusy(false);
    }
  }

  async function enableTwoFactor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSecurityBusy(true);
    setSecurityError("");
    try {
      await apiRequest("/auth/2fa/enable", { method: "POST", body: JSON.stringify({ code: twoFactorCode }) });
      await loadSecurity();
      setTwoFactorCode("");
      setTwoFactorSecret("");
      setNotice("Two-factor authentication enabled.");
    } catch (enableError) {
      setSecurityError(enableError instanceof Error ? enableError.message : "Could not enable two-factor authentication");
    } finally {
      setSecurityBusy(false);
    }
  }

  async function disableTwoFactor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSecurityBusy(true);
    setSecurityError("");
    try {
      await apiRequest("/auth/2fa/disable", { method: "POST", body: JSON.stringify(disableTwoFactorDraft) });
      await loadSecurity();
      setDisableTwoFactorDraft({ password: "", code: "" });
      setNotice("Two-factor authentication disabled.");
    } catch (disableError) {
      setSecurityError(disableError instanceof Error ? disableError.message : "Could not disable two-factor authentication");
    } finally {
      setSecurityBusy(false);
    }
  }

  async function revokeSession(session: SessionRecord) {
    setSecurityError("");
    try {
      await apiRequest<void>(`/auth/sessions/${session.id}`, { method: "DELETE" });
      if (session.current) {
        clearSession();
        router.replace("/login");
        return;
      }
      await loadSecurity();
    } catch (revokeError) {
      setSecurityError(revokeError instanceof Error ? revokeError.message : "Could not revoke session");
    }
  }

  async function exportBackup() {
    setSaving(true);
    setError("");
    try {
      const response = await apiRequest<{ exportedAt: string; records: SettingsObject }>("/settings/export");
      const blob = new Blob([JSON.stringify(response, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `medicore-backup-${response.exportedAt.slice(0, 10)}.json`;
      anchor.click();
      URL.revokeObjectURL(url);
      await loadSettings();
      setNotice("Hospital data export downloaded.");
    } catch (exportError) {
      setError(exportError instanceof Error ? exportError.message : "Could not export hospital data");
    } finally {
      setSaving(false);
    }
  }

  function renderFields(fields: SettingsField[]) {
    return (
      <div className="settings-field-grid">
        {fields.map((field) => (
          <FieldControl
            key={field.path}
            field={field}
            value={readPath(settings, field.path)}
            disabled={loading || saving}
            onChange={(value) => updateField(field.path, value)}
            onFile={(file) => void handleFile(field.path, file)}
          />
        ))}
      </div>
    );
  }

  const lastBackup = readPath(settings, "systemSettings.backup.lastBackup");
  return (
    <div className="settings-page">
      <div className="settings-heading">
        <div><p className="eyebrow">HOSPITAL ADMINISTRATION</p><h1>Settings</h1><p>Configure hospital operations, accounts and system preferences.</p></div>
        <div className="settings-heading-mark"><Icon name="settings" size={23} /></div>
      </div>
      <div className="settings-layout">
        <nav className="settings-nav" aria-label="Settings sections">
          <p>SETTINGS</p>
          {settingsSections.map((section) => (
            <button key={section.id} className={activeSection === section.id ? "active" : ""} onClick={() => { setActiveSection(section.id); setError(""); setNotice(""); }}>
              <span>{section.label}</span><Icon name="chevron" size={15} />
            </button>
          ))}
        </nav>
        <main className="settings-content">
          <div className="settings-section-heading">
            <div><h2>{activeSectionInfo.label}</h2><p>{activeSectionInfo.description}</p></div>
            <button className="secondary-button" onClick={() => void loadSettings()} disabled={loading || saving}>Refresh</button>
          </div>
          {error && <div className="module-error" role="alert">{error}<button onClick={() => void loadSettings()}>Retry</button></div>}
          {notice && <p className="settings-success" role="status">{notice}</p>}
          {loading ? <div className="settings-loading">Loading hospital settings...</div> : (
            <>
              {activeSection === "users" ? (
                <section className="settings-card">
                  <div className="settings-card-heading">
                    <div><h3>User Accounts <span className="record-count">{totalUsers}</span></h3><p>Create accounts, assign access roles and deactivate accounts when required.</p></div>
                    <button className="primary-button" onClick={startCreateUser}><Icon name="plus" size={17} /> Create User</button>
                  </div>
                  {userError && <p className="form-error" role="alert">{userError}</p>}
                  {userFormOpen ? (
                    <form className="settings-user-form" onSubmit={(event) => void saveUser(event)}>
                      <div className="settings-user-form-heading"><strong>{editingUser ? "Edit user" : "Create user"}</strong><button type="button" className="text-button" onClick={() => { setUserFormOpen(false); setEditingUser(null); setUserDraft(emptyUserDraft); setUserError(""); }}>Cancel</button></div>
                      <div className="settings-field-grid">
                        <label className="settings-field"><span>Full Name</span><input required value={userDraft.fullName} onChange={(event) => setUserDraft({ ...userDraft, fullName: event.target.value })} /></label>
                        <label className="settings-field"><span>Email Address</span><input type="email" required value={userDraft.email} onChange={(event) => setUserDraft({ ...userDraft, email: event.target.value })} /></label>
                        <label className="settings-field"><span>{editingUser ? "Reset Password (optional)" : "Temporary Password"}</span><input type="password" required={!editingUser} value={userDraft.password} onChange={(event) => setUserDraft({ ...userDraft, password: event.target.value })} /></label>
                        <label className="settings-field"><span>Role</span><select value={userDraft.role} disabled={Boolean(editingUser && (editingUser.id === currentUser?.id || editingUser._id === currentUser?.id))} onChange={(event) => setUserDraft({ ...userDraft, role: event.target.value })}>{!roleOptions.some((role) => role.value === userDraft.role) && <option value={userDraft.role}>{roleLabels[userDraft.role] || userDraft.role}</option>}{roleOptions.map((role) => <option key={role.value} value={role.value}>{role.label}</option>)}</select></label>
                        {editingUser && <label className="settings-field"><span>Status</span><select value={userDraft.status} disabled={editingUser.id === currentUser?.id || editingUser._id === currentUser?.id} onChange={(event) => setUserDraft({ ...userDraft, status: event.target.value as UserDraft["status"] })}><option>Active</option><option>Inactive</option></select></label>}
                      </div>
                      <div className="settings-form-actions"><button className="primary-button" disabled={userSaving}>{userSaving ? "Saving..." : editingUser ? "Save User" : "Create User"}</button></div>
                    </form>
                  ) : null}
                  <div className="settings-table-wrap">
                    <table className="settings-table">
                      <thead><tr><th>User</th><th>Role</th><th>Status</th><th>Last Login</th><th>Actions</th></tr></thead>
                      <tbody>
                        {users.map((user) => {
                          const userId = user._id || user.id || user.email;
                          return (
                            <tr key={userId}>
                              <td><strong>{user.fullName}</strong><small>{user.email}</small></td>
                              <td>{roleLabels[user.role] || (user.role === "admin" ? "Hospital Admin" : user.role)}</td>
                              <td><span className={`settings-status ${user.status === "Active" ? "active" : "inactive"}`}>{user.status}</span></td>
                              <td>{user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString() : "Never"}</td>
                              <td><div className="row-actions"><button className="text-button" onClick={() => startEditUser(user)}>Edit</button><button className={`text-button ${user.status === "Active" ? "danger" : ""}`} disabled={user.id === currentUser?.id || user._id === currentUser?.id} onClick={() => void toggleUserStatus(user)}>{user.status === "Active" ? "Deactivate" : "Activate"}</button></div></td>
                            </tr>
                          );
                        })}
                        {users.length === 0 && <tr><td className="table-empty" colSpan={5}>No user accounts found.</td></tr>}
                      </tbody>
                    </table>
                  </div>
                </section>
              ) : activeSection === "roles" ? (
                <section className="settings-card">
                  <div className="settings-card-heading"><div><h3>Role Permissions</h3><p>Permissions are enforced by the API for every resource action.</p></div></div>
                  <label className="settings-field settings-role-select"><span>Choose Role</span><select value={selectedRole} onChange={(event) => setSelectedRole(event.target.value)}>{roleOptions.map((role) => <option key={role.value} value={role.value}>{role.label}</option>)}</select></label>
                  <div className="settings-permission-wrap">
                    <table className="settings-table settings-permission-table">
                      <thead><tr><th>Section</th>{permissionActions.map((action) => <th key={action.value}>{action.label}</th>)}</tr></thead>
                      <tbody>{permissionResources.map((resource) => (
                        <tr key={resource.value}>
                          <td><strong>{resource.label}</strong></td>
                          {permissionActions.map((action) => {
                            const path = `rolesPermissions.${selectedRole}.${resource.value}.${action.value}`;
                            return <td key={action.value}><input aria-label={`${resource.label} ${action.label}`} type="checkbox" checked={readPath(settings, path) === true} onChange={(event) => updateField(path, event.target.checked)} /></td>;
                          })}
                        </tr>
                      ))}</tbody>
                    </table>
                  </div>
                  <div className="settings-form-actions"><button className="primary-button" onClick={() => void saveSettings()} disabled={saving}>{saving ? "Saving..." : "Save Permissions"}</button></div>
                </section>
              ) : activeSection === "security" ? (
                <div className="settings-card-stack">
                  <form className="settings-card" onSubmit={(event) => void saveSettings(event)}>
                    <div className="settings-card-heading"><div><h3>Password Policy &amp; Session Security</h3><p>Policy is validated by the backend for sign-ups, user creation and password changes.</p></div></div>
                    {renderFields(activeSectionInfo.fields || [])}
                    <div className="settings-form-actions"><button className="primary-button" disabled={saving}>{saving ? "Saving..." : "Save Security Policy"}</button></div>
                  </form>
                  <section className="settings-card">
                    <div className="settings-card-heading"><div><h3>Change Password</h3><p>Changing your password signs out all active sessions.</p></div></div>
                    <form className="settings-field-grid" onSubmit={(event) => void changePassword(event)}>
                      <label className="settings-field"><span>Current Password</span><input type="password" autoComplete="current-password" required value={passwordDraft.currentPassword} onChange={(event) => setPasswordDraft({ ...passwordDraft, currentPassword: event.target.value })} /></label>
                      <label className="settings-field"><span>New Password</span><input type="password" autoComplete="new-password" required value={passwordDraft.newPassword} onChange={(event) => setPasswordDraft({ ...passwordDraft, newPassword: event.target.value })} /></label>
                      <label className="settings-field"><span>Confirm New Password</span><input type="password" autoComplete="new-password" required value={passwordDraft.confirmPassword} onChange={(event) => setPasswordDraft({ ...passwordDraft, confirmPassword: event.target.value })} /></label>
                      <div className="settings-form-actions settings-field-wide"><button className="primary-button" disabled={securityBusy}>{securityBusy ? "Updating..." : "Change Password"}</button></div>
                    </form>
                  </section>
                  <section className="settings-card">
                    <div className="settings-card-heading"><div><h3>Two-Factor Authentication</h3><p>{currentUser?.twoFactorEnabled ? "Authenticator verification is enabled for your account." : "Add a time-based authenticator code to protect your account."}</p></div><span className={`settings-status ${currentUser?.twoFactorEnabled ? "active" : "inactive"}`}>{currentUser?.twoFactorEnabled ? "Enabled" : "Disabled"}</span></div>
                    {currentUser?.twoFactorEnabled ? (
                      <form className="settings-inline-form" onSubmit={(event) => void disableTwoFactor(event)}>
                        <label className="settings-field"><span>Current Password</span><input type="password" required value={disableTwoFactorDraft.password} onChange={(event) => setDisableTwoFactorDraft({ ...disableTwoFactorDraft, password: event.target.value })} /></label>
                        <label className="settings-field"><span>Authenticator Code</span><input inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required value={disableTwoFactorDraft.code} onChange={(event) => setDisableTwoFactorDraft({ ...disableTwoFactorDraft, code: event.target.value })} /></label>
                        <button className="secondary-button" disabled={securityBusy}>Disable 2FA</button>
                      </form>
                    ) : twoFactorSecret ? (
                      <form className="settings-inline-form" onSubmit={(event) => void enableTwoFactor(event)}>
                        <div className="settings-secret"><strong>Authenticator setup key</strong><code>{twoFactorSecret}</code><small>Add this key to your authenticator app, then enter its six-digit code.</small></div>
                        <label className="settings-field"><span>Authenticator Code</span><input inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required value={twoFactorCode} onChange={(event) => setTwoFactorCode(event.target.value)} /></label>
                        <button className="primary-button" disabled={securityBusy}>Verify &amp; Enable</button>
                      </form>
                    ) : <button className="primary-button" onClick={() => void beginTwoFactorSetup()} disabled={securityBusy}>Set Up 2FA</button>}
                  </section>
                  <section className="settings-card">
                    <div className="settings-card-heading"><div><h3>Active Sessions</h3><p>Review and revoke sessions connected to your account.</p></div><span className="record-count">{sessions.length}</span></div>
                    <div className="settings-table-wrap"><table className="settings-table"><thead><tr><th>Device</th><th>IP Address</th><th>Last Active</th><th>Expires</th><th>Action</th></tr></thead><tbody>
                      {sessions.map((session) => <tr key={session.id}><td><strong>{session.userAgent || "Browser session"}</strong><small>{session.current ? "This session" : "Other session"}</small></td><td>{session.ipAddress || "—"}</td><td>{new Date(session.lastSeenAt).toLocaleString()}</td><td>{new Date(session.expiresAt).toLocaleString()}</td><td><button className="text-button danger" onClick={() => void revokeSession(session)}>Revoke</button></td></tr>)}
                      {sessions.length === 0 && <tr><td className="table-empty" colSpan={5}>No active sessions.</td></tr>}
                    </tbody></table></div>
                  </section>
                  <section className="settings-card">
                    <div className="settings-card-heading"><div><h3>Login History</h3><p>Recent successful sign-ins for your account.</p></div></div>
                    <div className="settings-table-wrap"><table className="settings-table"><thead><tr><th>Date &amp; Time</th><th>IP Address</th><th>Device</th></tr></thead><tbody>
                      {loginHistory.map((entry, index) => <tr key={`${entry.loggedInAt}-${index}`}><td>{new Date(entry.loggedInAt).toLocaleString()}</td><td>{entry.ipAddress || "—"}</td><td>{entry.userAgent || "Browser"}</td></tr>)}
                      {loginHistory.length === 0 && <tr><td className="table-empty" colSpan={3}>No login history available.</td></tr>}
                    </tbody></table></div>
                  </section>
                  {securityError && <p className="form-error" role="alert">{securityError}</p>}
                </div>
              ) : activeSection === "backup" ? (
                <section className="settings-card">
                  <div className="settings-card-heading"><div><h3>Backup Policy</h3><p>Configure the backup policy and create an on-demand data export.</p></div></div>
                  {renderFields(activeSectionInfo.fields || [])}
                  <div className="settings-backup-status"><span>Last export</span><strong>{typeof lastBackup === "string" && lastBackup ? new Date(lastBackup).toLocaleString() : "No export created yet"}</strong></div>
                  <p className="settings-help">The schedule is stored as policy; automated scheduled backups require a deployment scheduler.</p>
                  <div className="settings-form-actions"><button className="secondary-button" onClick={() => void saveSettings()} disabled={saving}>Save Backup Policy</button><button className="primary-button" onClick={() => void exportBackup()} disabled={saving}>{saving ? "Preparing..." : "Export Hospital Data"}</button></div>
                </section>
              ) : activeSection === "system" ? (
                <section className="settings-card">
                  <div className="settings-card-heading"><div><h3>Application Information</h3><p>Application support and policy details.</p></div></div>
                  <div className="settings-system-facts">
                    <div><span>Application Version</span><strong>1.0.0</strong></div>
                    <div><span>Environment</span><strong>{process.env.NODE_ENV === "production" ? "Production" : "Development"}</strong></div>
                    <div><span>Last Updated</span><strong>{typeof settings.updatedAt === "string" ? new Date(settings.updatedAt).toLocaleString() : "Not available"}</strong></div>
                  </div>
                  {renderFields(activeSectionInfo.fields || [])}
                  <div className="settings-form-actions"><button className="primary-button" onClick={() => void saveSettings()} disabled={saving}>Save System Information</button></div>
                </section>
              ) : (
                <form className="settings-card" onSubmit={(event) => void saveSettings(event)}>
                  <div className="settings-card-heading"><div><h3>{activeSectionInfo.label}</h3><p>{activeSectionInfo.description}</p></div></div>
                  {activeSection === "notifications" && <p className="settings-help">Notification preferences are saved here. Outbound email and SMS delivery requires the corresponding provider to be configured.</p>}
                  {renderFields(activeSectionInfo.fields || [])}
                  <div className="settings-form-actions"><button className="primary-button" disabled={saving}>{saving ? "Saving..." : "Save Changes"}</button></div>
                </form>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
