"use client";

import { useSyncExternalStore } from "react";
import { z } from "zod";
import { birthSchema, placeSchema, type Place } from "./birth";

const personSchema = birthSchema.extend({ id: z.string().min(1).max(60), name: z.string().max(60) });
export type Person = z.infer<typeof personSchema>;

const storeSchema = z.object({
  v: z.literal(2),
  people: z.array(personSchema).min(1),
  activeId: z.string(),
  /** Where the person is now, for local timings. Shared across the saved people. */
  city: placeSchema,
});
export type Store = z.infer<typeof storeSchema>;

/** The active person merged with the city, the shape the screens read. */
export type Active = Person & { city: Place };

const KEY = "astroapp.profile";
const listeners = new Set<() => void>();
let cached: { raw: string | null; store: Store | null } | undefined;

const newId = () =>
  globalThis.crypto?.randomUUID?.() ?? `p-${Date.now()}-${Math.random().toString(36).slice(2)}`;

function parse(data: unknown): Store {
  const v2 = storeSchema.safeParse(data);
  if (v2.success) return v2.data;
  // Upgrade the old single-person format: { name, date, time, place, city }.
  const v1 = birthSchema.extend({ name: z.string().max(60), city: placeSchema }).parse(data);
  const person: Person = { id: newId(), name: v1.name, date: v1.date, time: v1.time, place: v1.place };
  return { v: 2, people: [person], activeId: person.id, city: v1.city };
}

function read(): Store | null {
  let raw: string | null = null;
  try { raw = localStorage.getItem(KEY); } catch { /* storage is blocked */ }
  if (cached && cached.raw === raw) return cached.store;
  let store: Store | null = null;
  try { store = raw ? parse(JSON.parse(raw)) : null; } catch { /* saved by another version */ }
  cached = { raw, store };
  return store;
}

function write(store: Store | null) {
  if (store) localStorage.setItem(KEY, JSON.stringify(store));
  else localStorage.removeItem(KEY);
  listeners.forEach((notify) => notify());
}

const update = (change: (store: Store | null) => Store | null) => write(change(read()));

/** Adds a person (no id) or updates one (with id), and makes them active. */
export function savePerson(person: Omit<Person, "id"> & { id?: string }) {
  update((store) => {
    const id = person.id || newId();
    const saved: Person = { id, name: person.name, date: person.date, time: person.time, place: person.place };
    if (!store) return { v: 2, people: [saved], activeId: id, city: person.place };
    const people = store.people.some((p) => p.id === id)
      ? store.people.map((p) => (p.id === id ? saved : p))
      : [...store.people, saved];
    return { ...store, people, activeId: id };
  });
}

export function removePerson(id: string) {
  update((store) => {
    if (!store) return null;
    const people = store.people.filter((p) => p.id !== id);
    if (!people.length) return null;
    const activeId = people.some((p) => p.id === store.activeId) ? store.activeId : people[0].id;
    return { ...store, people, activeId };
  });
}

export function setActive(id: string) {
  update((store) => (store && store.people.some((p) => p.id === id) ? { ...store, activeId: id } : store));
}

export function setCity(city: Place) {
  update((store) => (store ? { ...store, city } : store));
}

export function clearAll() { write(null); }

function subscribe(notify: () => void) {
  listeners.add(notify);
  window.addEventListener("storage", notify);
  return () => { listeners.delete(notify); window.removeEventListener("storage", notify); };
}

/** The whole store. Undefined until the browser is read, null when empty. */
export const useStore = () =>
  useSyncExternalStore<Store | null | undefined>(subscribe, read, () => undefined);

const activeOf = (store: Store | null | undefined): Active | null | undefined => {
  if (store === undefined) return undefined;
  if (!store) return null;
  const person = store.people.find((p) => p.id === store.activeId) ?? store.people[0];
  return { ...person, city: store.city };
};

/** The active person, the shape the screens read. */
export const useProfile = (): Active | null | undefined => activeOf(useStore());
