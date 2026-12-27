"use client";

import { useSyncExternalStore } from "react";
import { z } from "zod";
import { birthSchema, placeSchema } from "./birth";

const profileSchema = birthSchema.extend({ name: z.string().max(60), city: placeSchema });
/** Kept only in this browser. `city` is where the person is now, for local timings. */
export type Profile = z.infer<typeof profileSchema>;

const KEY = "astroapp.profile";
const listeners = new Set<() => void>();
let cached: { raw: string | null; profile: Profile | null } | undefined;

function read(): Profile | null {
  let raw: string | null = null;
  try { raw = localStorage.getItem(KEY); } catch { /* storage is blocked */ }
  if (cached && cached.raw === raw) return cached.profile;
  let profile: Profile | null = null;
  try { profile = raw ? profileSchema.parse(JSON.parse(raw)) : null; } catch { /* saved by an older version */ }
  cached = { raw, profile };
  return profile;
}

export function saveProfile(profile: Profile | null) {
  if (profile) localStorage.setItem(KEY, JSON.stringify(profile));
  else localStorage.removeItem(KEY);
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  window.addEventListener("storage", notify);
  return () => { listeners.delete(notify); window.removeEventListener("storage", notify); };
}

/** Undefined until the browser has been read, null when nothing is saved. */
export const useProfile = () => useSyncExternalStore<Profile | null | undefined>(subscribe, read, () => undefined);
