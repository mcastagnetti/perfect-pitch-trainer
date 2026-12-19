import { ref } from 'vue';

/** The one `aria-live` message of the app, rendered by `LiveRegion`. `id` changes on every announcement. */
const current = ref({ id: 0, text: '' });

export function useAnnouncer() {
  function announce(text: string): void {
    current.value = { id: current.value.id + 1, text };
  }

  function clear(): void {
    current.value = { id: current.value.id + 1, text: '' };
  }

  return { current, announce, clear };
}
