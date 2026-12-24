import { createRouter, createWebHistory } from 'vue-router';

const BoardPage = () => import('@/pages/board/[code].vue');
const PlanningPage = () => import('@/pages/planning/[code].vue');
const TicketsPage = () => import('@/pages/tickets/[code].vue');
const WikiPage = () => import('@/pages/wiki/[path].vue');

export default createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/board' },
    { path: '/board/:code?', component: BoardPage },
    { path: '/planning/:code?', component: PlanningPage },
    { path: '/tickets/:code?', component: TicketsPage },
    { path: '/wiki/:path(.*)*', component: WikiPage },
  ],
});
