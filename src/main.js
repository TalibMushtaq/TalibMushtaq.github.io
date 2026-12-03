import { createApp } from 'vue'
import App from './App.vue'
import router from './router/index.js'
import './styles/theme.css'

// Mount only after the router has resolved the first route. Otherwise <router-view>
// inserts the view after mount, which Vue treats as an enter transition and fades
// the whole page from opacity 0. That opacity layer keeps Chrome from recording the
// text as a contentful paint; on a fast connection Lighthouse then reports NO_FCP.
// `use(router)` must run first: installing the router is what starts the initial
// navigation that isReady() is waiting on.
const app = createApp(App).use(router)
router.isReady().then(() => app.mount('#app'))
