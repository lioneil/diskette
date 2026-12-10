/// <reference types="vite/client" />

import { createApp } from 'vue';
import '@/styles/imago-tokens.css';
import '@/styles/retro-tokens.css';
import '@/styles/imago-components.css';
import '@/styles/app.css';
import App from './App.vue';
import autofocus from '@/directives/autofocus.js';
import router from './router.js';

createApp(App).use(router).directive('autofocus', autofocus).mount('#app');
