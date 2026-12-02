import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import './styles/main.css'
import { installTextures } from './render/textures.js'

installTextures()

createApp(App).use(createPinia()).mount('#app')
