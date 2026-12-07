"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { apiRequest, saveSession, type SessionUser } from "../lib/api";

type AuthResponse = {
  data: {
    token: string;
    user: SessionUser;
  };
};

export default function LoginPage() {
  const router = useRouter();
  const [registerMode, setRegisterMode] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [requiresTwoFactor, setRequiresTwoFactor] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") || "").trim();
    const password = String(formData.get("password") || "");
    const twoFactorCode = String(formData.get("twoFactorCode") || "").trim();

    try {
      if (registerMode) {
        const result = await apiRequest<AuthResponse>("/auth/register", {
          method: "POST",
          body: JSON.stringify({
            fullName: String(formData.get("fullName") || "").trim(),
            email,
            password,
          }),
        });
        saveSession(result.data.token, result.data.user);
      } else {
        const result = await apiRequest<AuthResponse>("/auth/login", {
          method: "POST",
          body: JSON.stringify({ email, password, ...(twoFactorCode ? { twoFactorCode } : {}) }),
        });
        saveSession(result.data.token, result.data.user);
      }
      router.replace("/");
    } catch (authError) {
      const message = authError instanceof Error ? authError.message : "Could not sign in";
      setError(message);
      if (!registerMode && /authenticator code/i.test(message)) setRequiresTwoFactor(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-page">
      <section className="login-card">
        <div className="login-mark">MC</div>
        <p className="eyebrow">MediCore Hospital</p>
        <h1>{registerMode ? "Create your account" : "Welcome back"}</h1>
        <p className="login-description">
          {registerMode ? "Sign up to access the hospital dashboard." : "Sign in to manage hospital records and appointments."}
        </p>
        <form key={registerMode ? "signup" : "login"} onSubmit={submit}>
          {registerMode && (
            <label>Full Name<input name="fullName" autoComplete="name" required placeholder="Enter your full name" /></label>
          )}
          <label>Email Address<input name="email" type="email" autoComplete="email" required placeholder="name@example.com" /></label>
          <label>Password
            <span className="login-password-field">
              <input name="password" type={registerMode && passwordVisible ? "text" : "password"} autoComplete={registerMode ? "new-password" : "current-password"} required placeholder="Enter your password" />
              {registerMode && (
                <button
                  type="button"
                  className="password-visibility-toggle"
                  aria-label={passwordVisible ? "Hide password" : "Show password"}
                  aria-pressed={passwordVisible}
                  onClick={() => setPasswordVisible((visible) => !visible)}
                >
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    {passwordVisible ? (
                      <>
                        <path d="M3 3l18 18" />
                        <path d="M10.6 10.6a2 2 0 002.8 2.8" />
                        <path d="M9.9 5.2A10.7 10.7 0 0112 5c6.4 0 10 7 10 7a15.7 15.7 0 01-3 3.8" />
                        <path d="M6.2 6.2C3.5 8 2 12 2 12s3.6 7 10 7a10.5 10.5 0 004-.8" />
                      </>
                    ) : (
                      <>
                        <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
                        <circle cx="12" cy="12" r="3" />
                      </>
                    )}
                  </svg>
                </button>
              )}
            </span>
          </label>
          {!registerMode && requiresTwoFactor && <label>Authenticator Code<input name="twoFactorCode" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required placeholder="Enter the 6-digit code" /></label>}
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="primary-button login-submit" disabled={busy}>{busy ? "Please wait..." : registerMode ? "Sign up" : "Log in"}</button>
        </form>
        <button className="login-mode-toggle" onClick={() => { setError(""); setRequiresTwoFactor(false); setPasswordVisible(false); setRegisterMode((current) => !current); }}>
          {registerMode ? "Already have an account? Log in" : "New here? Sign up"}
        </button>
      </section>
    </div>
  );
}
