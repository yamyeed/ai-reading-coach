/**
 * Browser storage with a safe in-memory fallback for tests, SSR, and previews.
 * The product no longer depends on a platform-specific storage SDK.
 */
const memory = new Map<string, string>();

export const browserStorage = {
  getItem(key: string): string | null {
    return typeof localStorage === 'undefined' ? memory.get(key) ?? null : localStorage.getItem(key);
  },
  setItem(key: string, value: string): void {
    if (typeof localStorage === 'undefined') memory.set(key, value);
    else localStorage.setItem(key, value);
  },
};
