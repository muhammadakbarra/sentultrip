"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { clearAdminSession, setAdminSession, validateAdminLogin } from "@/lib/admin-auth";

export type LoginState = {
  error?: string;
};

// Rate limit sederhana di memori (app jalan sebagai 1 container standalone).
// Maks 5 percobaan gagal per IP+username dalam 15 menit.
const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;
const failures = new Map<string, { count: number; firstAt: number }>();

function isLocked(key: string, now: number) {
  const entry = failures.get(key);
  if (!entry) return false;
  if (now - entry.firstAt > WINDOW_MS) {
    failures.delete(key);
    return false;
  }
  return entry.count >= MAX_FAILURES;
}

function recordFailure(key: string, now: number) {
  const entry = failures.get(key);
  if (!entry || now - entry.firstAt > WINDOW_MS) failures.set(key, { count: 1, firstAt: now });
  else entry.count += 1;
  if (failures.size > 5000) failures.clear(); // jaga memori kalau dibanjiri
}

export async function loginAction(_prevState: LoginState, formData: FormData): Promise<LoginState> {
  const username = String(formData.get("username") || "").trim();
  const password = String(formData.get("password") || "");

  if (!username || !password) {
    return { error: "Username dan password wajib diisi." };
  }

  const headerList = await headers();
  const ip = headerList.get("x-forwarded-for")?.split(",")[0]?.trim() || headerList.get("x-real-ip") || "unknown";
  const key = `${ip}:${username.toLowerCase()}`;
  const now = Date.now();

  if (isLocked(key, now)) {
    return { error: "Terlalu banyak percobaan gagal. Coba lagi dalam 15 menit." };
  }

  const user = await validateAdminLogin(username, password);
  if (!user) {
    recordFailure(key, now);
    return { error: "Username atau password salah." };
  }

  failures.delete(key);
  await setAdminSession(user);
  redirect("/admin/dashboard");
}

export async function logoutAction() {
  await clearAdminSession();
  redirect("/admin/login");
}
