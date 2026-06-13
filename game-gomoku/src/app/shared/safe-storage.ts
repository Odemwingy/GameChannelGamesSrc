interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

class MemoryStorage implements StorageLike {
  private data = new Map<string, string>();

  getItem(key: string) {
    return this.data.get(key) ?? null;
  }

  setItem(key: string, value: string) {
    this.data.set(key, value);
  }

  removeItem(key: string) {
    this.data.delete(key);
  }
}

function resolveStorage(): StorageLike {
  if (typeof window === "undefined") return new MemoryStorage();

  try {
    const testKey = "__game_storage_test__";
    window.localStorage.setItem(testKey, "1");
    window.localStorage.removeItem(testKey);
    return window.localStorage;
  } catch {
    return new MemoryStorage();
  }
}

export class SafeStorage {
  private storage = resolveStorage();

  constructor(private namespace: string) {}

  getJSON<T>(key: string, fallback: T, validate?: (value: unknown) => value is T): T {
    try {
      const raw = this.storage.getItem(this.key(key));
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      if (validate && !validate(parsed)) return fallback;
      return parsed as T;
    } catch {
      return fallback;
    }
  }

  setJSON(key: string, value: unknown) {
    try {
      this.storage.setItem(this.key(key), JSON.stringify(value));
    } catch {
      // Storage is best-effort. Gameplay should continue even if persistence fails.
    }
  }

  remove(key: string) {
    try {
      this.storage.removeItem(this.key(key));
    } catch {}
  }

  private key(key: string) {
    return `${this.namespace}:${key}`;
  }
}

export const gameStorage = new SafeStorage("chess-template");
