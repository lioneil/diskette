import { createRouter, createWebHistory } from 'vue-router';

export default createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/board' },
    { path: '/board/:code?', component: () => import('@/pages/board/[code].vue') },
    { path: '/planning/:code?', component: () => import('@/pages/planning/[code].vue') },
  ],
});
