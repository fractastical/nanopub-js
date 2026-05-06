import crypto from "node:crypto";
import type { NpKeyPair } from "./types.js";

/** Generate a fresh RSA-2048 PEM key pair suitable for nanopub signing. */
export function generateKeyPair(): NpKeyPair {
  const { privateKey, publicKey } = crypto.generateKeyPairSync("rsa", {
    modulusLength: 2048,
    publicKeyEncoding:  { type: "spki",  format: "pem" },
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
  });
  return { privateKeyPem: privateKey, publicKeyPem: publicKey };
}

/**
 * Export a PEM public key as DER-encoded base64 (SPKI / SubjectPublicKeyInfo).
 * This is the format the nanopub signing spec embeds in the `npx:hasPublicKey`
 * triple.
 */
export function publicKeyDerBase64(publicKeyPem: string): string {
  const key = crypto.createPublicKey(publicKeyPem);
  const der = key.export({ type: "spki", format: "der" }) as Buffer;
  return der.toString("base64");
}

/**
 * Pluggable key-store interface. Implement this to back the key pair with a
 * database, file, KMS, or any other persistence layer.
 */
export interface KeyStore {
  load(): Promise<NpKeyPair | null>;
  save(keyPair: NpKeyPair): Promise<void>;
}

/** In-memory key store (good for tests and ephemeral use). */
export class MemoryKeyStore implements KeyStore {
  private kp: NpKeyPair | null;
  constructor(initial?: NpKeyPair) { this.kp = initial ?? null; }
  async load(): Promise<NpKeyPair | null> { return this.kp; }
  async save(keyPair: NpKeyPair): Promise<void> { this.kp = keyPair; }
}

/**
 * Convenience: load an existing key pair from the store, or generate a new
 * one and persist it. Caches the result in the store instance only.
 */
export async function getOrCreateKeyPair(store: KeyStore): Promise<NpKeyPair> {
  const existing = await store.load();
  if (existing) return existing;
  const fresh = generateKeyPair();
  await store.save(fresh);
  return fresh;
}
