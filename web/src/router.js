import { createRouter, createWebHistory } from 'vue-router'

export default createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/board' },
    { path: '/board/:code?', component: () => import('./components/kanban/KanbanBoard.vue') },
  ],
})
