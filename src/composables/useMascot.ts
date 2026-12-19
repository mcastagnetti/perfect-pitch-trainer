import {
  expressionFor,
  messageKey,
  pickMessage,
  type MascotExpression,
  type MascotSituation,
} from '@/core/mascot/mascot';
import { useServices } from '@/services';
import { computed, ref, type ComputedRef, type Ref } from 'vue';
import { useI18n } from 'vue-i18n';

export interface MascotState {
  situation: Readonly<Ref<MascotSituation | null>>;
  expression: ComputedRef<MascotExpression>;
  /** Localized line for the current situation, empty when idle without a situation. */
  message: ComputedRef<string>;
  /** Show the expression of `situation` with a fresh message (never the same twice in a row). */
  react: (situation: MascotSituation) => void;
  /** Back to the silent idle mascot. */
  clear: () => void;
}

export function useMascot(): MascotState {
  const { t } = useI18n();
  const { rng } = useServices();
  const situation = ref<MascotSituation | null>(null);
  const index = ref(0);

  const expression = computed(() => (situation.value ? expressionFor(situation.value) : 'idle'));
  const message = computed(() =>
    situation.value ? t(messageKey(situation.value, index.value)) : '',
  );

  function react(next: MascotSituation): void {
    index.value = pickMessage(next, rng, next === situation.value ? index.value : undefined);
    situation.value = next;
  }

  function clear(): void {
    situation.value = null;
  }

  return { situation, expression, message, react, clear };
}
