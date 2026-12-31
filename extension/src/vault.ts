import {
  generateMLDSA65Keypair,
  signMLDSA65,
  type Hex,
} from "@quantumshield/risk-engine";

export const VAULT_STORAGE_KEY = "quantumshield_encrypted_guardian_vault_v1";
export const PBKDF2_ITERATIONS = 210_000;
const SALT_BYTES = 16;
const IV_BYTES = 12;
const SEED_BYTES = 32;

export interface EncryptedVaultRecord {
  version: 1;
  kdf: "PBKDF2-SHA256";
  iterations: number;
  cipher: "AES-256-GCM";
  saltB64: string;
  ivB64: string;
  ciphertextB64: string;
  pkHash: Hex;
  publicKeyB64: string;
  createdAt: number;
}

export interface VaultStorageAdapter {
  get(key: string): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
  remove(key: string): Promise<void>;
}

const chromeStorageAdapter: VaultStorageAdapter = {
  async get(key: string) {
    if (typeof chrome !== "undefined" && chrome.storage?.local) {
      return chrome.storage.local.get(key);
    }
    throw new Error("chrome.storage.local is unavailable; provide a VaultStorageAdapter");
  },
  async set(items: Record<string, unknown>) {
    if (typeof chrome !== "undefined" && chrome.storage?.local) {
      await chrome.storage.local.set(items);
      return;
    }
    throw new Error("chrome.storage.local is unavailable; provide a VaultStorageAdapter");
  },
  async remove(key: string) {
    if (typeof chrome !== "undefined" && chrome.storage?.local) {
      await chrome.storage.local.remove(key);
      return;
    }
    throw new Error("chrome.storage.local is unavailable; provide a VaultStorageAdapter");
  },
};

function toBase64(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function fromBase64(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

function zeroize(buf: Uint8Array | null | undefined): void {
  if (buf) {
    buf.fill(0);
  }
}

async function deriveAesGcmKey(
  passphrase: string,
  salt: Uint8Array,
  iterations: number
): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const passphraseBytes = encoder.encode(passphrase);
  try {
    const keyMaterial = await crypto.subtle.importKey(
      "raw",
      passphraseBytes,
      { name: "PBKDF2" },
      false,
      ["deriveKey"]
    );
    return await crypto.subtle.deriveKey(
      {
        name: "PBKDF2",
        salt: salt as BufferSource,
        iterations,
        hash: "SHA-256",
      },
      keyMaterial,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"]
    );
  } finally {
    zeroize(passphraseBytes);
  }
}

/**
 * Encrypted local ML-DSA-65 Guardian Key Vault backed by WebCrypto PBKDF2 (210k) + AES-256-GCM.
 * Plaintext seeds and secret keys are NEVER persisted to chrome.storage.local or localStorage,
 * and temporary seed buffers are zeroized immediately after key derivation.
 */
export class GuardianKeyVault {
  private readonly storage: VaultStorageAdapter;
  private unlockedSecretKey: Uint8Array | null = null;
  private unlockedPublicKey: Uint8Array | null = null;
  private unlockedPkHash: Hex | null = null;

  constructor(storage: VaultStorageAdapter = chromeStorageAdapter) {
    this.storage = storage;
  }

  public isUnlocked(): boolean {
    return this.unlockedSecretKey !== null && this.unlockedPublicKey !== null;
  }

  public getUnlockedPkHash(): Hex | null {
    return this.unlockedPkHash;
  }

  public async getMetadata(): Promise<{ exists: boolean; pkHash: Hex | null; createdAt: number | null }> {
    const data = await this.storage.get(VAULT_STORAGE_KEY);
    const rec = data[VAULT_STORAGE_KEY] as EncryptedVaultRecord | undefined;
    if (!rec) {
      return { exists: false, pkHash: null, createdAt: null };
    }
    return { exists: true, pkHash: rec.pkHash, createdAt: rec.createdAt };
  }

  /**
   * Generates a fresh 32-byte CSPRNG ML-DSA-65 seed, derives the guardian keypair,
   * encrypts the seed using PBKDF2 (210,000 iterations) + AES-256-GCM, and zeroes the seed buffer.
   */
  public async createVault(passphrase: string): Promise<{ pkHash: Hex; publicKey: Uint8Array }> {
    if (!passphrase || passphrase.length < 8) {
      throw new Error("Vault passphrase must be at least 8 characters long.");
    }

    const seed = new Uint8Array(SEED_BYTES);
    const salt = new Uint8Array(SALT_BYTES);
    const iv = new Uint8Array(IV_BYTES);
    crypto.getRandomValues(seed);
    crypto.getRandomValues(salt);
    crypto.getRandomValues(iv);

    try {
      const { publicKey, secretKey, pkHash } = generateMLDSA65Keypair(seed);
      const aesKey = await deriveAesGcmKey(passphrase, salt, PBKDF2_ITERATIONS);
      const ciphertextBuf = await crypto.subtle.encrypt(
        { name: "AES-GCM", iv: iv as BufferSource },
        aesKey,
        seed as BufferSource
      );

      const record: EncryptedVaultRecord = {
        version: 1,
        kdf: "PBKDF2-SHA256",
        iterations: PBKDF2_ITERATIONS,
        cipher: "AES-256-GCM",
        saltB64: toBase64(salt),
        ivB64: toBase64(iv),
        ciphertextB64: toBase64(new Uint8Array(ciphertextBuf)),
        pkHash,
        publicKeyB64: toBase64(publicKey),
        createdAt: Date.now(),
      };

      await this.storage.set({ [VAULT_STORAGE_KEY]: record });

      // Keep unlocked in memory until explicitly locked
      this.lock();
      this.unlockedSecretKey = secretKey;
      this.unlockedPublicKey = publicKey;
      this.unlockedPkHash = pkHash;

      return { pkHash, publicKey: new Uint8Array(publicKey) };
    } finally {
      // Zero plaintext seed buffer immediately after encryption & derivation
      zeroize(seed);
    }
  }

  /**
   * Decrypts the stored ML-DSA-65 seed using the user's passphrase, re-derives the keypair
   * in memory, and immediately zeroes the decrypted seed buffer.
   */
  public async unlock(passphrase: string): Promise<{ pkHash: Hex }> {
    const data = await this.storage.get(VAULT_STORAGE_KEY);
    const record = data[VAULT_STORAGE_KEY] as EncryptedVaultRecord | undefined;
    if (!record) {
      throw new Error("No QuantumShield Guardian vault found. Create one first.");
    }

    const salt = fromBase64(record.saltB64);
    const iv = fromBase64(record.ivB64);
    const ciphertext = fromBase64(record.ciphertextB64);

    let seedBytes: Uint8Array | null = null;
    try {
      const aesKey = await deriveAesGcmKey(passphrase, salt, record.iterations);
      const plaintextBuf = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: iv as BufferSource },
        aesKey,
        ciphertext as BufferSource
      );
      seedBytes = new Uint8Array(plaintextBuf);
      if (seedBytes.length !== SEED_BYTES) {
        throw new Error("Corrupted vault seed payload.");
      }

      const { publicKey, secretKey, pkHash } = generateMLDSA65Keypair(seedBytes);
      if (pkHash.toLowerCase() !== record.pkHash.toLowerCase()) {
        zeroize(secretKey);
        throw new Error("Vault integrity mismatch: derived pkHash does not match stored metadata.");
      }

      this.lock();
      this.unlockedSecretKey = secretKey;
      this.unlockedPublicKey = publicKey;
      this.unlockedPkHash = pkHash;
      return { pkHash };
    } catch (err) {
      if (err instanceof Error && err.message.includes("integrity")) {
        throw err;
      }
      throw new Error("Invalid passphrase or corrupted encrypted vault.");
    } finally {
      zeroize(seedBytes);
    }
  }

  /**
   * Zeroizes in-memory ML-DSA-65 secret key material and locks the vault.
   */
  public lock(): void {
    zeroize(this.unlockedSecretKey);
    this.unlockedSecretKey = null;
    this.unlockedPublicKey = null;
    this.unlockedPkHash = null;
  }

  /**
   * Signs a 32-byte digest using the unlocked ML-DSA-65 guardian keypair.
   */
  public signDigest(digest: Hex): { publicKey: Uint8Array; signature: Uint8Array; pkHash: Hex } {
    if (!this.unlockedSecretKey || !this.unlockedPublicKey || !this.unlockedPkHash) {
      throw new Error("Guardian vault is locked. Unlock it before co-signing.");
    }
    const signature = signMLDSA65(this.unlockedSecretKey, digest);
    return {
      publicKey: new Uint8Array(this.unlockedPublicKey),
      signature,
      pkHash: this.unlockedPkHash,
    };
  }

  public async clearVault(): Promise<void> {
    this.lock();
    await this.storage.remove(VAULT_STORAGE_KEY);
  }
}
