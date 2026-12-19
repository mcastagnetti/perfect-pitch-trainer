import { createRouter, createWebHashHistory, type RouterHistory } from 'vue-router';
import AboutView from './views/AboutView.vue';
import HomeView from './views/HomeView.vue';
import OnboardingView from './views/OnboardingView.vue';
import PlaceholderView from './views/PlaceholderView.vue';
import SessionView from './views/SessionView.vue';
import SettingsView from './views/SettingsView.vue';
import { useSettingsStore } from './stores/settings';

declare module 'vue-router' {
  interface RouteMeta {
    /** Hide the bottom navigation (full-screen flows like the session). */
    hideNav?: boolean;
    /** i18n key of the title, for `PlaceholderView`. */
    titleKey?: string;
  }
}

export function createAppRouter(
  history: RouterHistory = createWebHashHistory(import.meta.env.BASE_URL),
) {
  const router = createRouter({
    history,
    routes: [
      { path: '/', name: 'home', component: HomeView },
      { path: '/welcome', name: 'onboarding', component: OnboardingView, meta: { hideNav: true } },
      { path: '/session', name: 'session', component: SessionView, meta: { hideNav: true } },
      // #15 and #14 replace these placeholders.
      {
        path: '/progress',
        name: 'progress',
        component: PlaceholderView,
        meta: { titleKey: 'nav.progress' },
      },
      {
        path: '/badges',
        name: 'badges',
        component: PlaceholderView,
        meta: { titleKey: 'nav.badges' },
      },
      {
        path: '/settings',
        children: [
          { path: '', name: 'settings', component: SettingsView },
          { path: 'about', name: 'about', component: AboutView },
        ],
      },
    ],
  });

  // First launch: everything leads to onboarding, which is never shown again once done (spec 05).
  router.beforeEach((to) => {
    const done = useSettingsStore().onboardingDone;
    if (!done && to.name !== 'onboarding') return { name: 'onboarding' };
    if (done && to.name === 'onboarding') return { name: 'home' };
    return true;
  });

  return router;
}
