"use client";

import { useSyncExternalStore } from "react";
import { parseNote, type Note } from "./types";

const DB_NAME = "logos-reflect";
const STORE = "notes";
const LS_KEY = "lr-notes";

const EMPTY: Note[] = [];
let notes: Note[] = EMPTY;
let ready = false;
let started = false;
const listeners = new Set<() => void>();
let snapshot = { notes, ready };

function emit() {
  notes = [...notes].sort((a, b) => a.createdAt - b.createdAt);
  snapshot = { notes, ready };
  listeners.forEach((l) => l());
}

/* ---- persistence: IndexedDB with a localStorage fallback ---- */

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDb(): Promise<IDBDatabase | null> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve) => {
      if (typeof indexedDB === "undefined") return resolve(null);
      try {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "id" });
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }
  return dbPromise;
}

function idbRequest<T>(db: IDBDatabase, mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T> | void) {
  return new Promise<T | undefined>((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = run(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(req ? (req.result as T) : undefined);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

function lsRead(): Note[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(LS_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.map(parseNote).filter((n): n is Note => !!n) : [];
  } catch {
    return [];
  }
}

function lsWrite(list: Note[]) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(list));
  } catch {
    /* storage full or unavailable */
  }
}

async function persistPut(items: Note[]) {
  const db = await openDb();
  if (!db) return lsWrite(notes);
  await idbRequest(db, "readwrite", (s) => {
    items.forEach((n) => s.put(n));
  });
}

async function persistDelete(id: string) {
  const db = await openDb();
  if (!db) return lsWrite(notes);
  await idbRequest(db, "readwrite", (s) => {
    s.delete(id);
  });
}

async function persistClear() {
  const db = await openDb();
  if (!db) return lsWrite([]);
  await idbRequest(db, "readwrite", (s) => {
    s.clear();
  });
}

async function init() {
  if (started) return;
  started = true;
  const db = await openDb();
  const stored = db ? ((await idbRequest<unknown[]>(db, "readonly", (s) => s.getAll())) ?? []) : lsRead();
  notes = stored.map(parseNote).filter((n): n is Note => !!n);
  ready = true;
  emit();
}

/* ---- public API ---- */

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  void init();
  return () => listeners.delete(listener);
};
const getSnapshot = () => snapshot;
const serverSnapshot = { notes: EMPTY, ready: false };

export function useNotes() {
  return useSyncExternalStore(subscribe, getSnapshot, () => serverSnapshot);
}

const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

export async function addNote(input: Pick<Note, "tr" | "book" | "chapter" | "verse" | "kind" | "text">) {
  const now = Date.now();
  const note: Note = { ...input, id: newId(), createdAt: now, updatedAt: now };
  notes = [...notes, note];
  emit();
  await persistPut([note]);
  return note;
}

export async function updateNote(id: string, patch: Partial<Pick<Note, "kind" | "text">>) {
  const current = notes.find((n) => n.id === id);
  if (!current) return;
  const next = { ...current, ...patch, updatedAt: Date.now() };
  notes = notes.map((n) => (n.id === id ? next : n));
  emit();
  await persistPut([next]);
}

export async function deleteNote(id: string) {
  notes = notes.filter((n) => n.id !== id);
  emit();
  await persistDelete(id);
}

export async function importNotes(raw: unknown): Promise<number> {
  const incoming = (Array.isArray(raw) ? raw : (raw as { notes?: unknown })?.notes);
  if (!Array.isArray(incoming)) throw new Error("Invalid backup");
  const valid = incoming.map(parseNote).filter((n): n is Note => !!n);
  const known = new Set(notes.map((n) => n.id));
  const fresh = valid.filter((n) => !known.has(n.id));
  if (fresh.length) {
    notes = [...notes, ...fresh];
    emit();
    await persistPut(fresh);
  }
  return fresh.length;
}

export async function clearAllNotes() {
  notes = [];
  emit();
  await persistClear();
}

export function exportPayload() {
  return JSON.stringify({ app: "logos-reflect", version: 1, exportedAt: new Date().toISOString(), notes }, null, 2);
}
