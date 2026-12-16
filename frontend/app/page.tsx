"use client";

import { Dashboard } from "@/components/dashboard";
import { LockScreen } from "@/components/lock-screen";
import { usePassword } from "@/lib/api";

export default function Home() {
  const password = usePassword();
  if (password === undefined) return null; // not known until the browser has loaded
  return password ? <Dashboard /> : <LockScreen />;
}
