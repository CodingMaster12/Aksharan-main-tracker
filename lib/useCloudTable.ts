"use client";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { supabase } from "./supabase";

// ---- Global save status (shown in the top bar) ----
export type SyncState = "synced" | "saving" | "error";
let pending = 0;
let failed = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const current = (): SyncState => (failed ? "error" : pending > 0 ? "saving" : "synced");
export function useSyncState() {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, current, () => "synced" as SyncState);
}

// ---- Row mapping: camelCase in the app, snake_case in Postgres ----
const SKIP = new Set(["user_id", "position", "created_at", "updated_at"]);
const toSnake = (k: string) => k.replace(/[A-Z]/g, (c) => "_" + c.toLowerCase());
const toCamel = (k: string) => k.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
function toRow(item: Record<string, unknown>, position: number) {
  const row: Record<string, unknown> = { position };
  for (const [k, v] of Object.entries(item)) row[toSnake(k)] = v === undefined ? null : v;
  return row;
}
function fromRow<T>(row: Record<string, unknown>): T {
  const item: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) if (!SKIP.has(k) && v !== null) item[toCamel(k)] = v;
  return item as T;
}

type Setter<T> = (next: T[] | ((prev: T[]) => T[])) => void;

/**
 * A list that lives in a Supabase table. Works like useState: change the list
 * and the difference (new, edited, removed rows) is saved shortly after.
 */
export function useCloudTable<T extends { id: string }>(table: string) {
  const [items, setItems] = useState<T[]>([]);
  const [loaded, setLoaded] = useState(false);
  const saved = useRef<Map<string, string>>(new Map()); // id -> JSON of last saved row
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef<T[]>([]);

  useEffect(() => {
    let cancelled = false;
    supabase.from(table).select("*").order("position").then(({ data, error }) => {
      if (cancelled) return;
      if (error) { failed = true; emit(); console.error(table, error); setLoaded(true); return; }
      const list = (data ?? []).map((r) => fromRow<T>(r));
      list.forEach((it, i) => saved.current.set(it.id, JSON.stringify(toRow(it as never, i))));
      latest.current = list;
      setItems(list);
      setLoaded(true);
    });
    return () => { cancelled = true; };
  }, [table]);

  const flush = useCallback(async () => {
    timer.current = null;
    const list = latest.current;
    const rows = list.map((it, i) => toRow(it as never, i));
    const changed = rows.filter((r) => saved.current.get(r.id as string) !== JSON.stringify(r));
    const ids = new Set(list.map((it) => it.id));
    const removed = [...saved.current.keys()].filter((id) => !ids.has(id));
    if (!changed.length && !removed.length) return;
    pending++; emit();
    try {
      if (changed.length) {
        const { error } = await supabase.from(table).upsert(changed, { onConflict: "user_id,id" });
        if (error) throw error;
        changed.forEach((r) => saved.current.set(r.id as string, JSON.stringify(r)));
      }
      if (removed.length) {
        const { error } = await supabase.from(table).delete().in("id", removed);
        if (error) throw error;
        removed.forEach((id) => saved.current.delete(id));
      }
      failed = false;
    } catch (e) {
      failed = true;
      console.error(`Saving ${table} failed`, e);
    } finally {
      pending--; emit();
    }
  }, [table]);

  // Save shortly after the last change (so typing doesn't send a request per key).
  useEffect(() => {
    if (!loaded) return;
    latest.current = items;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(flush, 350);
  }, [items, loaded, flush]);

  // Don't lose an edit when the tab closes or the component goes away.
  useEffect(() => {
    const now = () => { if (timer.current) { clearTimeout(timer.current); flush(); } };
    window.addEventListener("pagehide", now);
    return () => { window.removeEventListener("pagehide", now); now(); };
  }, [flush]);

  return [items, setItems as Setter<T>, loaded] as const;
}
