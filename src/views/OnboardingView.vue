<script setup lang="ts">
import MascotBubble from '@/components/MascotBubble.vue';
import NoteChip from '@/components/NoteChip.vue';
import OnboardingChoice from '@/components/OnboardingChoice.vue';
import SpokenText from '@/components/SpokenText.vue';
import StartingPairPicker from '@/components/StartingPairPicker.vue';
import { useNoteNames } from '@/composables/useNoteNames';
import { startingPairOf, type StartingPair } from '@/core/learning/note-order';
import type { MascotExpression } from '@/core/mascot/mascot';
import type { Locale } from '@/core/settings';
import { SUPPORTED_LOCALES } from '@/i18n';
import { useAudioStore } from '@/stores/audio';
import { useProgressStore } from '@/stores/progress';
import { useSessionStore } from '@/stores/session';
import { useSettingsStore } from '@/stores/settings';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';

const STEP_COUNT = 3;
/** The note of the volume check (A4). */
const VOLUME_CHECK_NOTE = 9;

const { t } = useI18n();
const router = useRouter();
const settings = useSettingsStore();
const progress = useProgressStore();
const session = useSessionStore();
const audio = useAudioStore();
const { display, spoken } = useNoteNames();

const step = ref(0);
const playing = ref(false);
const heard = ref(false);
const heardOnce = ref(false);
const choosingPair = ref(false);
const pair = ref<StartingPair>(startingPairOf(progress.noteOrder));
const starting = ref(false);

const languages = SUPPORTED_LOCALES.map((value) => ({
  value,
  label: t(`settings.languages.${value}`),
}));
const notations = computed(() => [
  { value: 'solfege' as const, label: t('settings.notations.solfege') },
  { value: 'letters' as const, label: t('settings.notations.letters') },
]);
const soundsReady = computed(() => audio.status === 'ready');
const mascotExpression = computed<MascotExpression>(() => {
  if (step.value === 1) return 'encouraging';
  return step.value === 2 && heard.value ? 'happy' : 'idle';
});
const defaultPair = computed(() => startingPairOf(progress.noteOrder));
const howNotes = computed(() => progress.noteOrder.slice(0, 3));

function next(): void {
  step.value = Math.min(step.value + 1, STEP_COUNT - 1);
}

function back(): void {
  step.value = Math.max(step.value - 1, 0);
}

async function playNote(): Promise<void> {
  if (playing.value) return;
  playing.value = true;
  try {
    await audio.previewNote(VOLUME_CHECK_NOTE);
    heardOnce.value = true;
  } finally {
    playing.value = false;
  }
}

async function start(): Promise<void> {
  if (starting.value) return;
  starting.value = true;
  try {
    // unlock() starts the audio context synchronously, inside this tap.
    const unlocked = audio.unlock();
    if (choosingPair.value) progress.setStartingPair(pair.value);
    await unlocked;
    settings.onboardingDone = true;
    session.start();
    await router.push({ name: 'session' });
  } finally {
    starting.value = false;
  }
}
</script>

<template>
  <main class="onboarding">
    <header class="onboarding__top">
      <p class="onboarding__steps" data-test="step">
        <span class="onboarding__dots" aria-hidden="true">
          <span
            v-for="n in STEP_COUNT"
            :key="n"
            class="onboarding__dot"
            :class="{
              'onboarding__dot--active': n - 1 === step,
              'onboarding__dot--done': n - 1 < step,
            }"
          />
        </span>
        <span class="visually-hidden">
          {{ t('onboarding.step', { current: step + 1, total: STEP_COUNT }) }}
        </span>
      </p>
    </header>

    <div class="onboarding__body">
      <MascotBubble
        class="onboarding__mascot"
        :expression="mascotExpression"
        :message="step === 0 ? t('onboarding.welcome.bubble') : ''"
        :listening="playing"
        :size="step === 0 ? 150 : 104"
      />

      <Transition name="slide" mode="out-in">
        <section v-if="step === 0" key="welcome" class="onboarding__panel">
          <h1 class="onboarding__title">{{ t('onboarding.welcome.title') }}</h1>
          <p class="onboarding__text">{{ t('onboarding.welcome.body') }}</p>
          <OnboardingChoice
            :label="t('onboarding.welcome.language')"
            :model-value="settings.locale"
            :options="languages"
            test-prefix="language"
            @update:model-value="(locale: Locale) => settings.setLocale(locale)"
          />
        </section>

        <section v-else-if="step === 1" key="how" class="onboarding__panel">
          <h1 class="onboarding__title">{{ t('onboarding.how.title') }}</h1>
          <ol class="how">
            <li class="how__item">
              <span class="how__visual">
                <NoteChip v-for="pc in howNotes.slice(0, 2)" :key="pc" :pitch-class="pc" />
              </span>
              <span class="how__text">
                <strong>{{ t('onboarding.how.startTitle') }}</strong>
                {{ t('onboarding.how.startBody') }}
              </span>
            </li>
            <li class="how__item">
              <span class="how__visual">
                <span class="how__badge">90 %</span>
                <span class="how__plus" aria-hidden="true">+</span>
                <NoteChip v-if="howNotes[2] !== undefined" :pitch-class="howNotes[2]" />
              </span>
              <span class="how__text">
                <strong>{{ t('onboarding.how.growTitle') }}</strong>
                {{ t('onboarding.how.growBody') }}
              </span>
            </li>
            <li class="how__item">
              <span class="how__visual">
                <span class="how__badge how__badge--soft">{{ t('onboarding.how.minutes') }}</span>
              </span>
              <span class="how__text">
                <strong>{{ t('onboarding.how.dailyTitle') }}</strong>
                {{ t('onboarding.how.dailyBody') }}
              </span>
            </li>
          </ol>
        </section>

        <section v-else key="setup" class="onboarding__panel onboarding__panel--setup">
          <h1 class="onboarding__title">{{ t('onboarding.setup.title') }}</h1>

          <div class="card">
            <h2 class="card__title">{{ t('onboarding.setup.volumeTitle') }}</h2>
            <p class="card__hint">{{ t('onboarding.setup.volumeHint') }}</p>
            <button
              type="button"
              class="button button--secondary"
              data-test="play-note"
              :disabled="!soundsReady || playing"
              @click="playNote"
            >
              {{ soundsReady ? t('onboarding.setup.play') : t('home.loading') }}
            </button>
            <label class="volume">
              <span class="visually-hidden">{{ t('settings.sound.volume') }}</span>
              <input
                type="range"
                class="volume__input"
                data-test="volume"
                min="0"
                max="100"
                step="5"
                :value="Math.round(settings.volume * 100)"
                @input="settings.volume = Number(($event.target as HTMLInputElement).value) / 100"
              />
              <output class="volume__value">{{ Math.round(settings.volume * 100) }}%</output>
            </label>
            <button
              v-if="heardOnce"
              type="button"
              class="button button--check"
              data-test="heard"
              :aria-pressed="heard"
              @click="heard = true"
            >
              {{ heard ? t('onboarding.setup.heardDone') : t('onboarding.setup.heard') }}
            </button>
          </div>

          <div class="card">
            <OnboardingChoice
              :label="t('onboarding.setup.notation')"
              :model-value="settings.notation"
              :options="notations"
              test-prefix="notation"
              @update:model-value="(notation) => (settings.notation = notation)"
            />
          </div>

          <div class="card">
            <h2 class="card__title">{{ t('onboarding.setup.pairTitle') }}</h2>
            <p class="card__hint">
              <SpokenText
                :text="
                  t('onboarding.setup.pairHint', {
                    first: display(defaultPair[0]),
                    second: display(defaultPair[1]),
                  })
                "
                :spoken="
                  t('onboarding.setup.pairHint', {
                    first: spoken(defaultPair[0]),
                    second: spoken(defaultPair[1]),
                  })
                "
              />
            </p>
            <template v-if="choosingPair">
              <StartingPairPicker v-model="pair" />
              <button
                type="button"
                class="link"
                data-test="default-pair"
                @click="choosingPair = false"
              >
                {{ t('onboarding.setup.useDefault') }}
              </button>
            </template>
            <button
              v-else
              type="button"
              class="link"
              data-test="choose-pair"
              @click="choosingPair = true"
            >
              {{ t('onboarding.setup.choosePair') }}
            </button>
          </div>
        </section>
      </Transition>
    </div>

    <footer class="onboarding__footer">
      <p v-if="step === 2 && audio.status === 'error'" class="onboarding__error" role="alert">
        {{ t('home.audioError') }}
      </p>
      <div class="onboarding__buttons">
        <button
          v-if="step > 0"
          type="button"
          class="button button--ghost"
          data-test="back"
          :aria-label="t('onboarding.back')"
          @click="back"
        >
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
            <path
              d="m15 5-7 7 7 7"
              fill="none"
              stroke="currentColor"
              stroke-width="2.5"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
        <button
          v-if="step < STEP_COUNT - 1"
          type="button"
          class="button button--primary"
          data-test="next"
          @click="next"
        >
          {{ t('onboarding.next') }}
        </button>
        <button
          v-else
          type="button"
          class="button button--primary button--start"
          data-test="start"
          :disabled="!soundsReady || starting"
          :aria-busy="audio.status === 'loading'"
          @click="start"
        >
          {{ soundsReady ? t('onboarding.setup.start') : t('home.loading') }}
        </button>
      </div>
    </footer>
  </main>
</template>

<style scoped>
.onboarding {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  min-height: 100dvh;
  padding: var(--space-4);
  padding-top: calc(var(--space-4) + var(--safe-top));
  /* The sticky footer carries the bottom padding. */
  padding-bottom: 0;
}

.onboarding__top {
  display: flex;
  justify-content: center;
}

.onboarding__steps {
  margin: 0;
}

.onboarding__dots {
  display: flex;
  gap: var(--space-2);
}

.onboarding__dot {
  width: 10px;
  height: 10px;
  border-radius: var(--radius-pill);
  background: var(--color-border);
  transition:
    width 0.25s ease,
    background-color 0.25s ease;
}

.onboarding__dot--done {
  background: var(--color-primary);
  opacity: 0.45;
}

.onboarding__dot--active {
  width: 28px;
  background: var(--color-primary);
}

.onboarding__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--space-4);
}

.onboarding__mascot {
  align-self: center;
}

.onboarding__panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.onboarding__panel--setup {
  gap: var(--space-3);
}

.onboarding__title {
  margin: 0;
  color: var(--color-primary);
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-black);
  line-height: 1.15;
  text-align: center;
}

.onboarding__text {
  margin: 0;
  font-size: var(--font-size-md);
  text-align: center;
}

.slide-enter-active,
.slide-leave-active {
  transition:
    opacity 0.18s ease,
    transform 0.18s ease;
}

.slide-enter-from {
  opacity: 0;
  transform: translateX(24px);
}

.slide-leave-to {
  opacity: 0;
  transform: translateX(-24px);
}

.how {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}

.how__item {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}

.how__visual {
  display: flex;
  flex-shrink: 0;
  flex-direction: column;
  align-items: center;
  gap: var(--space-1);
  width: 5.5rem;
}

.how__visual :deep(.note-chip) {
  min-width: 3.5rem;
}

.how__text {
  display: flex;
  flex-direction: column;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.how__text strong {
  color: var(--color-text);
  font-size: var(--font-size-md);
}

.how__badge {
  padding: var(--space-1) var(--space-3);
  border-radius: var(--radius-pill);
  background: var(--color-primary);
  color: var(--color-on-primary);
  font-weight: var(--font-weight-black);
}

.how__badge--soft {
  background: var(--color-bg);
  border: 2px solid var(--color-border);
  color: var(--color-text);
}

.how__plus {
  color: var(--color-text-muted);
  font-weight: var(--font-weight-black);
  line-height: 1;
}

.card {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}

.card__title {
  margin: 0;
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-black);
}

.card__hint {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.volume {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.volume__input {
  flex: 1;
  min-height: var(--touch-target);
  accent-color: var(--color-primary);
}

.volume__value {
  min-width: 4ch;
  font-weight: var(--font-weight-black);
  text-align: right;
}

.link {
  align-self: flex-start;
  min-height: var(--touch-target);
  padding: 0;
  border: none;
  background: none;
  color: var(--color-primary);
  font-weight: var(--font-weight-bold);
  text-decoration: underline;
  cursor: pointer;
}

.onboarding__footer {
  position: sticky;
  bottom: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding-block: var(--space-3) calc(var(--space-4) + var(--safe-bottom));
  background: linear-gradient(to bottom, transparent, var(--color-bg) var(--space-3));
}

.onboarding__error {
  margin: 0;
  color: var(--color-error);
  text-align: center;
}

.onboarding__buttons {
  display: flex;
  gap: var(--space-3);
}

.button {
  min-height: calc(var(--touch-target) * 1.15);
  padding: 0 var(--space-5);
  border: 2px solid transparent;
  border-radius: var(--radius-pill);
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-black);
  cursor: pointer;
}

.button:disabled {
  cursor: progress;
  opacity: 0.6;
}

.button--primary {
  flex: 1;
  background: var(--color-primary);
  box-shadow: var(--shadow-md);
  color: var(--color-on-primary);
  font-size: var(--font-size-lg);
}

.button--start {
  font-size: var(--font-size-md);
}

.button--ghost {
  flex-shrink: 0;
  width: calc(var(--touch-target) * 1.15);
  padding: 0;
  background: var(--color-surface);
  border-color: var(--color-border);
  color: var(--color-text);
}

.button--secondary {
  border-color: var(--color-primary);
  background: var(--color-surface);
  color: var(--color-primary);
}

.button--check {
  border-color: var(--color-success);
  background: var(--color-surface);
  color: var(--color-success);
}

.button--check[aria-pressed='true'] {
  background: var(--color-success);
  color: #fff;
}

@media (prefers-reduced-motion: reduce) {
  .slide-enter-active,
  .slide-leave-active {
    transition: opacity 0.18s ease;
  }

  .slide-enter-from,
  .slide-leave-to {
    transform: none;
  }
}
</style>
