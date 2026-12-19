<script setup lang="ts">
import ScreenHeader from '@/components/ScreenHeader.vue';
import { useI18n } from 'vue-i18n';

const { t } = useI18n();
const version = __APP_VERSION__;
const REPO_URL = 'https://github.com/mcastagnetti/perfect-pitch-trainer';
const CC_BY_URL = 'https://creativecommons.org/licenses/by/3.0/';
</script>

<template>
  <main class="screen">
    <ScreenHeader
      :title="t('about.title')"
      :back-to="{ name: 'settings' }"
      :back-label="t('about.back')"
    />
    <p class="about__version">ChromaTone · {{ t('about.version', { version }) }}</p>
    <section class="about__block">
      <h2>{{ t('about.licenseTitle') }}</h2>
      <p>{{ t('about.license') }}</p>
      <a :href="REPO_URL" target="_blank" rel="noopener noreferrer">{{ t('about.source') }}</a>
    </section>
    <section class="about__block">
      <h2>{{ t('about.attributionTitle') }}</h2>
      <p>{{ t('about.attribution') }}</p>
      <a :href="CC_BY_URL" target="_blank" rel="noopener noreferrer">
        {{ t('about.attributionLink') }}
      </a>
    </section>
  </main>
</template>

<style scoped>
.about__version {
  margin: 0;
  color: var(--color-text-muted);
  font-weight: var(--font-weight-bold);
}

.about__block {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-2);
  padding: var(--space-4);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}

.about__block h2 {
  margin: 0;
  font-size: var(--font-size-lg);
}

.about__block p {
  margin: 0;
}

.about__block a {
  display: inline-flex;
  align-items: center;
  min-height: var(--touch-target);
  color: var(--color-primary);
  font-weight: var(--font-weight-bold);
}
</style>
