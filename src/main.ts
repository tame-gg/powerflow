// Must stay first: modules below subscribe to Tauri events as they load, and
// the browser preview shim has to exist before that (no-op inside Tauri).
/* eslint-disable perfectionist/sort-imports */
import './dev/mock-tauri'
import { createRouter, createWebHistory } from 'vue-router'
import App from './App.vue'
import { setup } from './lib/setup'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      component: () => import('./pages/Overview.vue'),
    },
    {
      path: '/history',
      component: () => import('./pages/History.vue'),
    },
  ],
})

setup(App, (app) => {
  app.use(router)
})
