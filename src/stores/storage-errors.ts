/** Storage failures (private mode, quota) must not break a session: the app keeps working in memory. */
export function reportStorageError(error: unknown): void {
  console.error('[storage]', error);
}
