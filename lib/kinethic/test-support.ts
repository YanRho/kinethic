import { vi } from "vitest";

export function mockStorage(seed?: Record<string, string>) {
  const storage = new Map<string, string>(Object.entries(seed ?? {}));
  vi.stubGlobal("window", new EventTarget());
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
  });
  return storage;
}
