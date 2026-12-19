import type { Stage } from '@/core/learning/stage';
import { useI18n } from 'vue-i18n';

/** "4 notes" or "2 voices, 6 notes" (spec 05). */
export function useStageLabel() {
  const { t } = useI18n();
  return (stage: Stage): string =>
    stage.voices === 1
      ? t('wheel.stageSingle', { count: stage.poolSize })
      : t('wheel.stagePoly', { voices: stage.voices, count: stage.poolSize });
}
