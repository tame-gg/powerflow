// Must stay first: modules below subscribe to Tauri events as they load, and
// the browser preview shim has to exist before that (no-op inside Tauri).
/* eslint-disable perfectionist/sort-imports */
import './dev/mock-tauri'
import { setup } from './lib/setup'
import Settings from './Settings.vue'

setup(Settings)
