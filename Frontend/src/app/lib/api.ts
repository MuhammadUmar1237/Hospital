const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
const TOKEN_KEY = "medicore-token";
const USER_KEY = "medicore-user";

let sessionToken: string | null = null;
let sessionUser: string | null = null;

if (typeof window !== "undefined") {
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(USER_KEY);
}

export type SessionUser = {
  id: string;
  fullName: string;
  email: string;
  role: "admin" | "staff" | "super-admin" | "hospital-admin" | "doctor" | "receptionist" | "nurse" | "pharmacist" | "lab-technician" | "accountant";
  status?: "Active" | "Inactive";
  twoFactorEnabled?: boolean;
  permissions?: Record<string, Record<string, boolean>>;
};

export function subscribeSession(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("medicore:session", callback);
  return () => {
    window.removeEventListener("medicore:session", callback);
  };
}

export function getTokenSnapshot() {
  return typeof window === "undefined" ? null : sessionToken;
}

export function getUserSnapshot() {
  return typeof window === "undefined" ? null : sessionUser;
}

export function getToken() {
  return sessionToken;
}

export function getSessionUser(): SessionUser | null {
  if (!sessionUser) return null;
  try {
    return JSON.parse(sessionUser) as SessionUser;
  } catch {
    sessionUser = null;
    return null;
  }
}

export function saveSession(token: string, user: SessionUser) {
  sessionToken = token;
  sessionUser = JSON.stringify(user);
  window.dispatchEvent(new Event("medicore:session"));
}

export function clearSession() {
  sessionToken = null;
  sessionUser = null;
  window.dispatchEvent(new Event("medicore:session"));
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");

  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, { ...init, headers });
  } catch {
    throw new Error(`Could not connect to the backend at ${API_BASE}. Run "npm run dev" in the Backend folder and check its startup errors.`);
  }

  const result = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    const message = result && typeof result.error === "string" ? result.error : `Request failed (${response.status})`;
    if (response.status === 401 && !path.startsWith("/auth/")) {
      window.dispatchEvent(new Event("medicore:unauthorized"));
    }
    throw new Error(message);
  }
  return result as T;
}
