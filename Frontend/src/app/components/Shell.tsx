"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Icon from "./Icon";
import { apiRequest, clearSession, getTokenSnapshot, getUserSnapshot, subscribeSession, type SessionUser } from "../lib/api";

const menu = [
  { label: "Dashboard", href: "/", icon: "grid" as const },
  { label: "Patients", href: "/patients", icon: "patients" as const },
  { label: "Doctors", href: "/doctors", icon: "doctors" as const },
  { label: "Departments", href: "/departments", icon: "departments" as const },
  { label: "Appointments", href: "/appointments", icon: "appointments" as const },
  { label: "Staff", href: "/staff", icon: "staff" as const },
  { label: "Nurses", href: "/nurses", icon: "nurses" as const },
  { label: "Medical Records", href: "/medical-records", icon: "records" as const },
  { label: "Prescriptions", href: "/prescriptions", icon: "prescriptions" as const },
  { label: "Laboratory", href: "/laboratory", icon: "lab" as const },
  { label: "Pharmacy", href: "/pharmacy", icon: "pharmacy" as const },
  { label: "Billing", href: "/billing", icon: "billing" as const },
  { label: "Rooms & Beds", href: "/rooms", icon: "rooms" as const },
  { label: "Emergency", href: "/emergency", icon: "emergency" as const },
  { label: "Reports", href: "/reports", icon: "reports" as const },
];

export default function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const token = useSyncExternalStore(subscribeSession, getTokenSnapshot, () => null);
  const storedUser = useSyncExternalStore(subscribeSession, getUserSnapshot, () => null);
  const user = useMemo(() => {
    if (!storedUser) return null;
    try {
      return JSON.parse(storedUser) as SessionUser;
    } catch {
      return null;
    }
  }, [storedUser]);
  const isAdministrator = user?.role === "admin" || user?.role === "super-admin" || user?.role === "hospital-admin";
  const authReady = pathname === "/login" || Boolean(token);
  const roleLabels: Record<string, string> = {
    admin: "Hospital Admin",
    "super-admin": "Super Admin",
    "hospital-admin": "Hospital Admin",
    "lab-technician": "Lab Technician",
  };
  const roleLabel = user ? roleLabels[user.role] || user.role.charAt(0).toUpperCase() + user.role.slice(1) : "Sign in";
  const visibleMenu = menu.filter((item) => {
    const resource = item.href === "/" ? "dashboard" : item.href.slice(1);
    return user?.permissions?.[resource]?.read !== false;
  });

  useEffect(() => {
    if (pathname === "/login") {
      if (token) router.replace("/");
      return;
    }
    if (!token) router.replace("/login");
    else if (pathname === "/settings" && user && !isAdministrator) router.replace("/");
  }, [isAdministrator, pathname, router, token, user]);

  useEffect(() => {
    const handleUnauthorized = () => {
      clearSession();
      router.replace("/login");
    };
    window.addEventListener("medicore:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("medicore:unauthorized", handleUnauthorized);
  }, [router]);

  async function logout() {
    try {
      await apiRequest<void>("/auth/logout", { method: "POST" });
    } catch (logoutError) {
      console.error("Could not revoke the server session:", logoutError);
    } finally {
      clearSession();
      router.replace("/login");
    }
  }

  if (pathname === "/login") {
    return <main className="auth-layout">{children}</main>;
  }

  if (!authReady) {
    return <main className="auth-layout"><div className="auth-loading">Checking sign-in...</div></main>;
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
        <Link href="/" className="brand" aria-label="MediCore home">
          <span className="brand-mark"><Icon name="heart" size={22} /></span>
          <span>Medi<span>Core</span></span>
        </Link>
        <nav className="side-nav" aria-label="Main navigation">
          <p className="nav-heading">Main Menu</p>
          {visibleMenu.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`nav-item ${pathname === item.href ? "active" : ""}`}
              onClick={() => setOpen(false)}
            >
              <Icon name={item.icon} size={19} />
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-utility">
            <p className="nav-heading">Hospital</p>
            <Link href="/about" className={`nav-item ${pathname === "/about" ? "active" : ""}`} onClick={() => setOpen(false)}><Icon name="departments" size={19} /><span>About Us</span></Link>
            <Link href="/service" className={`nav-item ${pathname === "/service" ? "active" : ""}`} onClick={() => setOpen(false)}><Icon name="heart" size={19} /><span>Services</span></Link>
            <Link href="/contact" className={`nav-item ${pathname === "/contact" ? "active" : ""}`} onClick={() => setOpen(false)}><Icon name="staff" size={19} /><span>Contact</span></Link>
          </div>
          {isAdministrator && <Link href="/settings" className={`nav-item ${pathname === "/settings" ? "active" : ""}`} onClick={() => setOpen(false)}>
            <Icon name="settings" size={19} /><span>Settings</span>
          </Link>}
          <button className="sidebar-logout" onClick={() => void logout()}><span className="logout-glyph">↪</span><span>Log out</span></button>
        </div>
      </aside>

      {open && <button className="sidebar-overlay" aria-label="Close menu" onClick={() => setOpen(false)} />}

      <div className="main-area">
        <header className="topbar">
          <button className="menu-button" aria-label="Open menu" onClick={() => setOpen(true)}>
            <Icon name="menu" size={22} />
          </button>
          <div className="search-box">
            <Icon name="search" size={18} />
            <input aria-label="Search" placeholder="Search patient, doctor, appointment..." />
            <kbd>⌘ K</kbd>
          </div>
          <div className="top-actions">
            <div className="profile">
              <div className="avatar">{user?.fullName.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase() || "MC"}</div>
              <div className="profile-copy"><strong>{user?.fullName || "MediCore"}</strong><span>{roleLabel}</span></div>
            </div>
          </div>
        </header>
        <main className="content">{pathname === "/login" || authReady ? children : <div className="auth-loading">Checking sign-in...</div>}</main>
        <footer className="footer"><span>© 2026 MediCore Hospital</span></footer>
      </div>
    </div>
  );
}
