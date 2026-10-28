import { createApp } from 'vue'
import './styles/imago-tokens.css'
import './styles/imago-components.css'
import './styles/app.css'
import App from './App.vue'
import router from './router.js'

createApp(App).use(router).mount('#app')
