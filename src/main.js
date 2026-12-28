import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import { session } from '@/api/http'
import './style.css'

function syncSession() {
  if (session.changed()) window.location.reload()
}

window.addEventListener('storage', syncSession)
window.addEventListener('pageshow', syncSession)

createApp(App)
  .use(createPinia())
  .use(router)
  .mount('#app')
