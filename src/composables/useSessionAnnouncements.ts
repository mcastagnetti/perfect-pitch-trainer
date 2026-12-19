import { useAnnouncer } from '@/composables/useAnnouncer';
import { useNoteNames } from '@/composables/useNoteNames';
import { useProgressStore } from '@/stores/progress';
import { useSessionStore } from '@/stores/session';
import { watch } from 'vue';
import { useI18n } from 'vue-i18n';

/** Speaks the session through the shared live region: question, verdict, new note, summary. */
export function useSessionAnnouncements(): void {
  const { t } = useI18n();
  const { announce } = useAnnouncer();
  const { spoken, spokenList } = useNoteNames();
  const session = useSessionStore();
  const progress = useProgressStore();

  // One verdict per answer: `feedback` is a new object each time, even for the same verdict.
  watch(
    () => session.feedback,
    (feedback) => {
      if (!feedback) return;
      if (feedback.correct) return announce(t('announce.correct'));
      if (progress.stage.voices > 1) {
        return announce(
          t('announce.wrongChord', {
            notes: spokenList(feedback.target),
            answer: spokenList(feedback.answer),
          }),
        );
      }
      announce(
        t('announce.wrong', {
          note: spoken(feedback.target[0]!),
          answer: spoken(feedback.answer[0]!),
        }),
      );
    },
  );

  watch(
    () => [session.phase, session.progress.current] as const,
    ([phase]) => {
      if (phase === 'earCleaner') return announce(t('session.earCleaner'));
      if (phase === 'finished') {
        const badges = session.badgesEarned.map((id) =>
          t('badges.summaryTitle', { name: t(`badges.items.${id}.name`) }),
        );
        return announce(
          [
            t('announce.finished', {
              title: t('summary.title'),
              detail: t('summary.detail', { ...session.score }),
            }),
            ...badges,
          ].join(' '),
        );
      }
      if (phase !== 'question') return;
      const prompt = progress.stage.voices > 1 ? t('session.promptChord') : t('session.prompt');
      announce(
        t('announce.question', {
          position: t('session.progressLabel', session.progress),
          prompt,
        }),
      );
    },
    { immediate: true },
  );

  watch(
    () => session.introduction?.note,
    (note) => {
      if (note !== undefined) announce(t('announce.introduction', { note: spoken(note) }));
    },
    { immediate: true },
  );
}
