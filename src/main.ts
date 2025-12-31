import { createApp } from 'vue'
import './style.css'
import '@mdi/font/css/materialdesignicons.css'
import App from './App.vue'
import { registerDirectives } from './directives'

const app = createApp(App)

registerDirectives(app)

app.mount('#app')
