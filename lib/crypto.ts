// Client-side vault encryption. The master password never leaves the browser
// and is never stored; only the encrypted blob is saved.
const ITERATIONS = 310_000;
const enc = new TextEncoder();
const dec = new TextDecoder();

export type VaultBlob = { v: 1; salt: string; iv: string; data: string };

const toB64 = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b)));
const fromB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export async function deriveKey(password: string, salt: Uint8Array) {
  const base = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: salt as BufferSource, iterations: ITERATIONS, hash: "SHA-256" },
    base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"],
  );
}

export const newSalt = () => crypto.getRandomValues(new Uint8Array(16));

export async function seal(key: CryptoKey, salt: Uint8Array, value: unknown): Promise<VaultBlob> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(JSON.stringify(value)));
  return { v: 1, salt: toB64(salt), iv: toB64(iv), data: toB64(data) };
}

/** Throws if the password is wrong (AES-GCM auth fails). */
export async function open<T>(password: string, blob: VaultBlob): Promise<{ key: CryptoKey; salt: Uint8Array; value: T }> {
  const salt = fromB64(blob.salt);
  const key = await deriveKey(password, salt);
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64(blob.iv) }, key, fromB64(blob.data));
  return { key, salt, value: JSON.parse(dec.decode(plain)) as T };
}
