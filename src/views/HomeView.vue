<script setup lang="ts">
import HomeStreak from '@/components/gamification/HomeStreak.vue';
import MascotBubble from '@/components/MascotBubble.vue';
import { useMascot } from '@/composables/useMascot';
import { useAudioStore } from '@/stores/audio';
import { useGamificationStore } from '@/stores/gamification';
import { useProgressStore } from '@/stores/progress';
import { useSessionStore } from '@/stores/session';
import { onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';

const { t } = useI18n();
const router = useRouter();
const audio = useAudioStore();
const progress = useProgressStore();
const session = useSessionStore();
const starting = ref(false);
const mascot = useMascot();
const gamification = useGamificationStore();

onMounted(() => {
  // Home can stay open across midnight: re-evaluate the streak on every visit.
  gamification.refresh();
  mascot.react(gamification.notice?.kind ?? 'greeting');
});

async function start(): Promise<void> {
  if (starting.value) return;
  starting.value = true;
  try {
    // unlock() starts the audio context synchronously, inside this tap.
    await audio.unlock();
    session.start();
    await router.push({ name: 'session' });
  } finally {
    starting.value = false;
  }
}
</script>

<template>
  <main class="home">
    <div class="home__intro">
      <h1 class="home__title">{{ t('home.title') }}</h1>
      <p class="home__tagline">{{ t('home.tagline') }}</p>
      <p class="home__stage">{{ t('home.stage', { count: progress.pool.length }) }}</p>
    </div>
    <MascotBubble
      class="home__mascot"
      :expression="mascot.expression.value"
      :message="mascot.message.value"
      :size="168"
    />
    <HomeStreak />
    <div class="home__actions">
      <p v-if="audio.status === 'error'" class="home__error" role="alert">
        {{ t('home.audioError') }}
      </p>
      <button
        type="button"
        class="home__start"
        :disabled="audio.status !== 'ready' || starting"
        :aria-busy="audio.status === 'loading'"
        @click="start"
      >
        {{ audio.status === 'loading' ? t('home.loading') : t('home.start') }}
      </button>
    </div>
  </main>
</template>

<style scoped>
.home {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: var(--space-5);
  min-height: calc(100dvh - var(--bottom-nav-height, 0px));
  padding: var(--space-5) var(--space-4);
  padding-top: calc(var(--space-7) + var(--safe-top));
  padding-bottom: var(--space-6);
  text-align: center;
}

.home__intro {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.home__title {
  margin: 0;
  color: var(--color-primary);
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-black);
}

.home__tagline {
  margin: 0;
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
}

.home__mascot {
  align-self: center;
}

.home__stage {
  align-self: center;
  margin: 0;
  padding: var(--space-1) var(--space-4);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
  color: var(--color-text-muted);
  font-weight: var(--font-weight-bold);
}

.home__actions {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.home__error {
  margin: 0;
  color: var(--color-error);
}

.home__start {
  min-height: calc(var(--touch-target) * 1.25);
  border: none;
  border-radius: var(--radius-pill);
  background: var(--color-primary);
  box-shadow: var(--shadow-md);
  color: var(--color-on-primary);
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-black);
  cursor: pointer;
}

.home__start:disabled {
  cursor: progress;
  opacity: 0.6;
}
</style>
