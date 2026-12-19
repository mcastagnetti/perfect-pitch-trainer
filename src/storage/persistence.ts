/** Asks the browser not to evict our data (spec 06). */
export interface StoragePersistence {
  /** Resolves to whether storage is persistent. Never rejects. */
  persist(): Promise<boolean>;
}

export function createBrowserStoragePersistence(): StoragePersistence {
  return {
    async persist() {
      try {
        return (await navigator.storage?.persist?.()) ?? false;
      } catch {
        return false;
      }
    },
  };
}
