import { describe, expect, it } from "vitest";
import { verifyMLDSA65, type Hex } from "@quantumshield/risk-engine";
import {
  GuardianKeyVault,
  PBKDF2_ITERATIONS,
  VAULT_STORAGE_KEY,
  type EncryptedVaultRecord,
  type VaultStorageAdapter,
} from "../src/vault.js";

function createMemoryStorage(): VaultStorageAdapter & { store: Record<string, unknown> } {
  const store: Record<string, unknown> = {};
  return {
    store,
    async get(key: string) {
      return key in store ? { [key]: store[key] } : {};
    },
    async set(items: Record<string, unknown>) {
      Object.assign(store, items);
    },
    async remove(key: string) {
      delete store[key];
    },
  };
}

describe("GuardianKeyVault (WebCrypto PBKDF2-210k + AES-256-GCM)", () => {
  it("encrypts ML-DSA-65 seed with PBKDF2 210k + AES-GCM, rejects wrong passphrase, and signs when unlocked", async () => {
    const storage = createMemoryStorage();
    const vault = new GuardianKeyVault(storage);

    const created = await vault.createVault("quantum-shield-strong-passphrase");
    expect(vault.isUnlocked()).toBe(true);
    expect(created.publicKey.length).toBe(1952);

    const saved = storage.store[VAULT_STORAGE_KEY] as EncryptedVaultRecord;
    expect(saved).toBeDefined();
    expect(saved.kdf).toBe("PBKDF2-SHA256");
    expect(saved.iterations).toBe(PBKDF2_ITERATIONS);
    expect(saved.iterations).toBe(210_000);
    expect(saved.cipher).toBe("AES-256-GCM");
    // Ensure no secretKey field exists in stored record
    expect("secretKey" in (saved as unknown as Record<string, unknown>)).toBe(false);
    expect("seed" in (saved as unknown as Record<string, unknown>)).toBe(false);

    // Lock clears in-memory key material
    vault.lock();
    expect(vault.isUnlocked()).toBe(false);
    const digest = ("0x" + "ab".repeat(32)) as Hex;
    expect(() => vault.signDigest(digest)).toThrow("locked");

    // Wrong passphrase must fail
    await expect(vault.unlock("wrong-passphrase-123")).rejects.toThrow();
    expect(vault.isUnlocked()).toBe(false);

    // Correct passphrase unlocks and produces valid FIPS-204 ML-DSA-65 signature
    const unlocked = await vault.unlock("quantum-shield-strong-passphrase");
    expect(unlocked.pkHash).toBe(created.pkHash);
    expect(vault.isUnlocked()).toBe(true);

    const signed = vault.signDigest(digest);
    expect(signed.signature.length).toBe(3309);
    expect(verifyMLDSA65(signed.publicKey, signed.signature, digest)).toBe(true);
  });
});
