"use client";

import { useMemo, useSyncExternalStore } from "react";
import { getUserSnapshot, subscribeSession, type SessionUser } from "../lib/api";

export default function DashboardGreeting() {
  const storedUser = useSyncExternalStore(subscribeSession, getUserSnapshot, () => null);
  const fullName = useMemo(() => {
    if (!storedUser) return null;
    try {
      const user = JSON.parse(storedUser) as SessionUser;
      return user.fullName.trim() || null;
    } catch {
      return null;
    }
  }, [storedUser]);

  return <h1>Good morning, {fullName || "there"}</h1>;
}
