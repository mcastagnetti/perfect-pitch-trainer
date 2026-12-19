import { createRouter, createWebHashHistory, type RouterHistory } from 'vue-router';
import HomeView from './views/HomeView.vue';
import SessionView from './views/SessionView.vue';

export function createAppRouter(
  history: RouterHistory = createWebHashHistory(import.meta.env.BASE_URL),
) {
  return createRouter({
    history,
    routes: [
      { path: '/', name: 'home', component: HomeView },
      { path: '/session', name: 'session', component: SessionView },
    ],
  });
}
