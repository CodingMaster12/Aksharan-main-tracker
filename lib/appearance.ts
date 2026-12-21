"use client";
// Your own images for the Home emblem and J.A.R.V.I.S, kept in your private
// Supabase row (shrunk to a small JPEG in the browser first).
import { useSyncExternalStore } from "react";
import { supabase } from "./supabase";

export type Look = { orb: string | null; jarvis: string | null; loaded: boolean };
let look: Look = { orb: null, jarvis: null, loaded: false };
let started = false;
const subs = new Set<() => void>();
const emit = () => subs.forEach((s) => s());

function load() {
  if (started) return;
  started = true;
  supabase.from("appearance").select("orb_image, jarvis_image").maybeSingle().then(({ data }) => {
    look = { orb: data?.orb_image ?? null, jarvis: data?.jarvis_image ?? null, loaded: true };
    emit();
  });
}

export function useLook() {
  return useSyncExternalStore((l) => { load(); subs.add(l); return () => subs.delete(l); }, () => look, () => look);
}

/** Shrink an image file to a JPEG data URL (longest side `max`). */
export function shrink(file: File, max = 1000): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) return reject(new Error("That isn't an image."));
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/jpeg", 0.86));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Couldn't read that image.")); };
    img.src = url;
  });
}

/** Set (or clear with null) one of the images. */
export async function setLook(kind: "orb" | "jarvis", file: File | null) {
  const value = file ? await shrink(file) : null;
  const prev = look;
  look = { ...look, [kind]: value };
  emit();
  const row: Record<string, string | null> = kind === "orb" ? { orb_image: value } : { jarvis_image: value };
  const { error } = await supabase.from("appearance").upsert(row as never, { onConflict: "user_id" });
  if (error) { look = prev; emit(); throw new Error("Couldn't save the image."); }
}
