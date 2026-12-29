"use client";

import { useSyncExternalStore } from "react";

/** A small on-device account: an optional app-lock PIN and a theme choice.
 *  Everything lives in this browser only — there is no server and no sign-up. */
export type Theme = "auto" | "light" | "dark";
export type Account = { pin: string | null; theme: Theme };

const KEY = "vedaai.account";
const OPEN = "vedaai.open"; // sessionStorage flag: unlocked for this app run
const DEFAULT: Account = { pin: null, theme: "auto" };

const listeners = new Set<() => void>();
let cached: { raw: string | null; account: Account } | undefined;

function read(): Account {
  let raw: string | null = null;
  try { raw = localStorage.getItem(KEY); } catch { /* storage blocked */ }
  if (cached && cached.raw === raw) return cached.account;
  let account = DEFAULT;
  try {
    if (raw) {
      const d = JSON.parse(raw) as Partial<Account>;
      const theme: Theme = d.theme === "light" || d.theme === "dark" ? d.theme : "auto";
      const pin = typeof d.pin === "string" && /^\d{4,8}$/.test(d.pin) ? d.pin : null;
      account = { pin, theme };
    }
  } catch { /* leave defaults */ }
  cached = { raw, account };
  return account;
}

function write(next: Account) {
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* ignore */ }
  listeners.forEach((n) => n());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => { if (e.key === KEY) cb(); };
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(cb); window.removeEventListener("storage", onStorage); };
}

export function useAccount(): Account {
  return useSyncExternalStore(subscribe, read, () => DEFAULT);
}

export function setTheme(theme: Theme) { write({ ...read(), theme }); }

/** Sets a 4–8 digit lock PIN, or clears it with null. Setting a PIN keeps the app open now. */
export function setPin(pin: string | null) {
  write({ ...read(), pin });
  if (pin) markOpen(true);
}

// --- lock state (per app run, not persisted to disk) --------------------------
export function markOpen(open: boolean) {
  try { if (open) sessionStorage.setItem(OPEN, "1"); else sessionStorage.removeItem(OPEN); } catch { /* ignore */ }
  listeners.forEach((n) => n());
}

export function isOpen(): boolean {
  try { return sessionStorage.getItem(OPEN) === "1"; } catch { return true; }
}

/** The lock screen should show when a PIN is set and this run hasn't been unlocked. */
export function useLocked(): boolean {
  const account = useAccount();
  return useSyncExternalStore(subscribe, () => !!account.pin && !isOpen(), () => false);
}

export function unlock(pin: string): boolean {
  const { pin: real } = read();
  if (real && pin === real) { markOpen(true); return true; }
  return false;
}

/** Log out: end this unlocked run. With a PIN the lock screen returns; without one the welcome screen does. */
export function logout() { markOpen(false); }
