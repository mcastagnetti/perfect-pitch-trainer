import { useSessionStore } from '@/stores/session';
import { onBeforeUnmount, onMounted } from 'vue';

/** Pauses the running session while the page is hidden and replays the open question on return. */
export function useSessionVisibility(): void {
  const session = useSessionStore();

  function onChange(): void {
    if (document.hidden) session.background();
    else session.foreground();
  }

  onMounted(() => document.addEventListener('visibilitychange', onChange));
  onBeforeUnmount(() => document.removeEventListener('visibilitychange', onChange));
}
