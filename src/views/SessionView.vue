<script setup lang="ts">
import AnswerGrid, { type NoteMark } from '@/components/AnswerGrid.vue';
import AudioFallbackNotice from '@/components/AudioFallbackNotice.vue';
import AnchorHint from '@/components/AnchorHint.vue';
import ConfirmDialog from '@/components/ConfirmDialog.vue';
import LevelUpDialog from '@/components/LevelUpDialog.vue';
import MascotBubble from '@/components/MascotBubble.vue';
import NoteChip from '@/components/NoteChip.vue';
import NoteIntroduction from '@/components/NoteIntroduction.vue';
import SessionSummary from '@/components/SessionSummary.vue';
import { useMascot } from '@/composables/useMascot';
import { useSessionAnnouncements } from '@/composables/useSessionAnnouncements';
import { pitchClassOf, type PitchClass } from '@/core/music/pitch';
import { useAudioStore } from '@/stores/audio';
import { useProgressStore } from '@/stores/progress';
import { useSessionStore } from '@/stores/session';
import { useSettingsStore } from '@/stores/settings';
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';

const { t } = useI18n();
const router = useRouter();
const session = useSessionStore();
const progress = useProgressStore();
const audio = useAudioStore();
const settings = useSettingsStore();
const continueButton = ref<HTMLButtonElement | null>(null);
const confirmingQuit = ref(false);
const mascot = useMascot();
useSessionAnnouncements();

const feedback = computed(() => session.feedback);
const wrongFeedback = computed(() =>
  feedback.value && !feedback.value.correct ? feedback.value : null,
);
const chord = computed(() => progress.stage.voices > 1);

const marks = computed(() => {
  const result: Partial<Record<PitchClass, NoteMark>> = {};
  const current = feedback.value;
  if (!current) return result;
  current.answer.forEach((pc) => (result[pc] = current.target.includes(pc) ? 'correct' : 'wrong'));
  if (!current.correct) {
    // Single voice shows the right note; a chord tells found notes from missed ones (spec 02).
    current.target
      .filter((pc) => !chord.value || !current.answer.includes(pc))
      .forEach((pc) => (result[pc] = chord.value ? 'missed' : 'correct'));
  }
  return result;
});

/** Target notes in replay order, lowest first. */
const replayedNotes = computed(() => session.question?.midiNotes.map(pitchClassOf) ?? []);
const missedWithAnchor = computed(() =>
  (wrongFeedback.value?.target ?? []).filter(
    (pc) => !wrongFeedback.value?.answer.includes(pc) && settings.anchors[pc],
  ),
);

const stagePrompt = computed(() => {
  if (session.phase === 'earCleaner') return t('session.earCleaner');
  if (session.isPlaying) return t('session.listening');
  return chord.value ? t('session.promptChord') : t('session.prompt');
});

const progressRatio = computed(() =>
  session.plannedLength === 0 ? 0 : session.answers.length / session.plannedLength,
);

// One reaction per answer: `feedback` is a new object each time, even for the same verdict.
watch(feedback, (value) => {
  if (value) mascot.react(value.correct ? 'correct' : 'wrong');
  else mascot.clear();
});

watch(wrongFeedback, async (value) => {
  if (!value) return;
  await nextTick();
  continueButton.value?.focus();
});

function onKeydown(event: KeyboardEvent): void {
  // defaultPrevented: the grid already used this Enter to validate a chord.
  if (event.key !== 'Enter' || event.defaultPrevented || confirmingQuit.value) return;
  if (session.phase === 'introduction' && session.introduction?.ready) {
    event.preventDefault();
    session.beginQuestions();
    return;
  }
  if (session.phase !== 'feedback') return;
  event.preventDefault();
  session.continue();
}

function leave(): void {
  confirmingQuit.value = false;
  session.quit();
  void router.push({ name: 'home' });
}

function again(): void {
  void audio.unlock();
  session.start();
}

onMounted(() => {
  // Audio can only start from the Start tap on Home, so a reload here goes back there.
  if (session.phase === 'idle') void router.replace({ name: 'home' });
  window.addEventListener('keydown', onKeydown);
});
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown));
</script>

<template>
  <main class="session">
    <h1 class="visually-hidden">{{ t('session.title') }}</h1>
    <SessionSummary
      v-if="session.phase === 'finished'"
      :score="session.score"
      @again="again"
      @home="leave"
    />

    <template v-else>
      <header class="session__header">
        <button
          type="button"
          class="session__close"
          :aria-label="t('session.close')"
          @click="confirmingQuit = true"
        >
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
            <path
              d="M6 6l12 12M18 6L6 18"
              stroke="currentColor"
              stroke-width="2.5"
              stroke-linecap="round"
            />
          </svg>
        </button>
        <div
          class="session__progress"
          role="progressbar"
          :aria-label="t('session.progressLabel', session.progress)"
          :aria-valuenow="session.progress.current"
          aria-valuemin="1"
          :aria-valuemax="session.progress.total"
        >
          <div class="session__progress-fill" :style="{ transform: `scaleX(${progressRatio})` }" />
        </div>
        <span class="session__count" data-test="progress">{{
          t('session.progress', session.progress)
        }}</span>
      </header>

      <AudioFallbackNotice />
      <p v-if="session.soundHint" class="session__sound-hint" role="status" data-test="sound-hint">
        {{ t('session.soundHint') }}
      </p>

      <section v-if="!session.introduction" class="session__stage">
        <MascotBubble
          :expression="mascot.expression.value"
          :message="mascot.message.value"
          :listening="session.isPlaying"
          :size="feedback ? (chord ? 72 : 88) : 112"
        />
        <template v-if="wrongFeedback && chord">
          <p class="session__verdict">{{ t('session.wrong') }}</p>
          <div
            class="session__chord"
            :class="{ 'session__chord--active': wrongFeedback.replaying === 'target' }"
            data-test="replay"
          >
            <span
              v-for="pc in replayedNotes"
              :key="pc"
              class="session__chord-note"
              :class="{
                'session__chord-note--active':
                  wrongFeedback.replaying === 'note' && wrongFeedback.replayingNote === pc,
              }"
            >
              <NoteChip :pitch-class="pc" />
            </span>
          </div>
          <p class="session__replay-caption">{{ t('session.replayChord') }}</p>
          <div v-for="pc in missedWithAnchor" :key="pc" class="session__missed-anchor">
            <NoteChip :pitch-class="pc" />
            <AnchorHint :pitch-class="pc" />
          </div>
        </template>
        <template v-else-if="wrongFeedback">
          <p class="session__verdict">{{ t('session.wrong') }}</p>
          <NoteChip :pitch-class="wrongFeedback.target[0]!" size="lg" />
          <AnchorHint :pitch-class="wrongFeedback.target[0]!" />
          <div class="session__replay">
            <div
              class="session__replay-item"
              :class="{ 'session__replay-item--active': wrongFeedback.replaying === 'target' }"
            >
              <span>{{ t('session.replayTarget') }}</span>
              <NoteChip :pitch-class="wrongFeedback.target[0]!" />
            </div>
            <div
              class="session__replay-item"
              :class="{ 'session__replay-item--active': wrongFeedback.replaying === 'answer' }"
            >
              <span>{{ t('session.replayAnswer') }}</span>
              <NoteChip :pitch-class="wrongFeedback.answer[0]!" />
            </div>
          </div>
        </template>
        <p v-else-if="feedback?.correct" class="session__verdict session__verdict--correct">
          {{ t('session.correct') }}
        </p>
        <template v-else>
          <p class="session__prompt">
            {{ stagePrompt }}
          </p>
        </template>
      </section>

      <NoteIntroduction
        v-else
        :note="session.introduction.note"
        :played="session.introduction.played"
        :ready="session.introduction.ready && !confirmingQuit"
        :listening="session.isPlaying"
        :anchor="settings.anchors[session.introduction.note]"
        @start="session.beginQuestions"
      />

      <footer v-if="!session.introduction" class="session__answers">
        <AnswerGrid
          :notes="progress.pool"
          :voices="progress.stage.voices"
          :actions="!wrongFeedback"
          :disabled="session.phase !== 'question' || confirmingQuit"
          :marks="marks"
          :aria-label="t('session.answers')"
          @answer="session.answer"
        />
        <button
          ref="continueButton"
          type="button"
          class="session__continue"
          :class="{
            'session__continue--hidden': !wrongFeedback,
            'session__continue--collapsed': chord && !wrongFeedback,
          }"
          :tabindex="wrongFeedback ? 0 : -1"
          :aria-hidden="!wrongFeedback"
          @click="session.continue"
        >
          {{ t('session.continue') }}
        </button>
      </footer>

      <ConfirmDialog
        v-if="confirmingQuit"
        :title="t('session.quitTitle')"
        :message="t('session.quitMessage')"
        :confirm-label="t('session.quitConfirm')"
        :cancel-label="t('session.quitCancel')"
        @confirm="leave"
        @cancel="confirmingQuit = false"
      />
    </template>

    <LevelUpDialog
      v-if="session.levelUp"
      :note="session.levelUp.note"
      :voices="session.levelUp.stage.voices"
      @accept="session.acceptLevelUp"
      @decline="session.declineLevelUp"
    />
  </main>
</template>

<style scoped>
.session {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  min-height: 100dvh;
  padding: var(--space-4);
  padding-top: calc(var(--space-4) + var(--safe-top));
  padding-bottom: calc(var(--space-5) + var(--safe-bottom));
}

.session__header {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.session__close {
  display: grid;
  flex: none;
  place-items: center;
  width: var(--touch-target);
  height: var(--touch-target);
  border: none;
  border-radius: var(--radius-pill);
  background: transparent;
  color: var(--color-text-muted);
  cursor: pointer;
}

.session__progress {
  flex: 1;
  height: 12px;
  overflow: hidden;
  border-radius: var(--radius-pill);
  background: var(--color-border);
}

.session__progress-fill {
  height: 100%;
  border-radius: inherit;
  background: var(--color-primary);
  transform-origin: left;
  transition: transform 300ms ease;
}

.session__count {
  flex: none;
  min-width: 3.5em;
  color: var(--color-text-muted);
  font-weight: var(--font-weight-bold);
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.session__stage {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-3);
  text-align: center;
}

.session__sound-hint {
  margin: 0;
  padding: var(--space-2) var(--space-3);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  text-align: center;
}

.session__prompt,
.session__verdict {
  margin: 0;
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
}

.session__verdict--correct {
  color: var(--color-success);
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-black);
}

.session__replay {
  display: flex;
  gap: var(--space-4);
  margin-top: var(--space-2);
}

.session__replay-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-2) var(--space-3);
  border: 2px solid transparent;
  border-radius: var(--radius-md);
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  transition: border-color 160ms ease;
}

.session__replay-item--active {
  border-color: var(--color-primary);
  color: var(--color-text);
}

.session__chord {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--space-2);
  padding: var(--space-2);
  border: 2px solid transparent;
  border-radius: var(--radius-lg);
  transition: border-color 160ms ease;
}

.session__chord--active {
  border-color: var(--color-primary);
}

.session__chord-note {
  border-radius: var(--radius-lg);
  outline: 3px solid transparent;
  outline-offset: 3px;
  transition: outline-color 160ms ease;
}

.session__chord-note--active {
  outline-color: var(--color-primary);
}

.session__replay-caption {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
}

.session__missed-anchor {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  text-align: left;
}

.session__answers {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.session__continue {
  min-height: var(--touch-target);
  border: none;
  border-radius: var(--radius-pill);
  background: var(--color-primary);
  box-shadow: var(--shadow-md);
  color: var(--color-on-primary);
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-black);
  cursor: pointer;
}

.session__continue--hidden {
  visibility: hidden;
}

/* With chords the grid's Validate row holds the space Continue takes during feedback. */
.session__continue--collapsed {
  display: none;
}

@media (prefers-reduced-motion: reduce) {
  .session__progress-fill {
    transition: none;
  }
}
</style>
