import { createRouter, createWebHashHistory } from 'vue-router';

/**
 * Layer 5：全站 Hash 路由設定
 * 支援五大核心頁籤（#/、#/favorites、#/guides、#/stats、#/second-hand）與 URL Query 同步
 */
export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    {
      path: '/',
      name: 'collection',
      component: () => import('@/views/CollectionView.vue'),
    },
    {
      path: '/favorites',
      name: 'favorites',
      component: () => import('@/views/FavoritesView.vue'),
    },
    {
      path: '/guides',
      name: 'guides',
      component: () => import('@/views/GuidesView.vue'),
    },
    {
      path: '/stats',
      name: 'stats',
      component: () => import('@/views/StatsView.vue'),
    },
    {
      path: '/second-hand',
      name: 'second-hand',
      component: () => import('@/views/SecondHandView.vue'),
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/',
    },
  ],
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition;
    }
    if (to.path === from.path) {
      return false;
    }
    return { top: 0 };
  },
});
