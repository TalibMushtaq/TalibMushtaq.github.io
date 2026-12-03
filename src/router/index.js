// Clean paths (no `#/`) for GitHub Pages. Pages has no server-side rewrite, so the
// build copies index.html to 404.html; Pages serves that for /projects and /contact
// and the router takes over. See the `build` script in package.json.
import { createRouter, createWebHistory } from 'vue-router'
// Home is the landing page, so it ships in the entry bundle instead of a lazy
// chunk: that removes one request from the critical path before the hero can paint.
// Projects and Contact stay lazy because they are only needed after navigation.
import Home from '../views/Home.vue'

// Links shared before the switch to history mode look like /#/projects. Normalize
// them before createRouter reads the initial location, otherwise the app starts on
// the home route while the address bar claims otherwise.
if (window.location.hash.startsWith('#/')) {
  window.history.replaceState(null, '', window.location.hash.slice(1))
}

const SITE_URL = 'https://dartalib.tech'
const SITE_NAME = 'Talib Mushtaq Dar'
const DEFAULT_DESCRIPTION =
  'Talib Mushtaq Dar (Talib Mushtaq) is a full-stack developer in India building TypeScript, Node.js, React and Vue apps like Nodus and Xypheria.'

const routes = [
  {
    path: '/',
    name: 'home',
    component: Home,
    meta: {
      title: 'Talib Mushtaq Dar — Full-stack developer',
      description: DEFAULT_DESCRIPTION,
    },
  },
  { path: '/home', redirect: '/' },
  {
    path: '/projects',
    name: 'projects',
    component: () => import('../views/Projects.vue'),
    meta: {
      title: 'Projects by Talib Mushtaq Dar — Nodus, Xypheria, Jobby',
      description:
        'Open-source projects by Talib Mushtaq Dar: Nodus encrypted storage, Xypheria hackathon platform, IndoorNav, Mūsim, ChatHubby and Jobby.',
    },
  },
  {
    path: '/contact',
    name: 'contact',
    component: () => import('../views/Contact.vue'),
    meta: {
      title: 'Contact Talib Mushtaq Dar',
      description:
        'Get in touch with Talib Mushtaq Dar (Dar Talib) on GitHub, LinkedIn or X.',
    },
  },
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  // Route changes should always land at the top of the page.
  scrollBehavior: () => ({ top: 0 }),
})

/*
 * A SPA never re-requests the HTML on navigation, so the head has to be rewritten
 * by hand. Tags are looked up rather than re-created so the crawlable markup in
 * index.html stays the single initial source and only the values change.
 */
function setMeta(attr, key, content) {
  let element = document.head.querySelector(`meta[${attr}="${key}"]`)
  if (!element) {
    element = document.createElement('meta')
    element.setAttribute(attr, key)
    document.head.append(element)
  }
  element.setAttribute('content', content)
}

function setCanonical(url) {
  let link = document.head.querySelector('link[rel="canonical"]')
  if (!link) {
    link = document.createElement('link')
    link.rel = 'canonical'
    document.head.append(link)
  }
  link.setAttribute('href', url)
}

// SPA route changes do not update the tab title on their own; each route carries
// its own title, description and canonical URL so shared and bookmarked links read
// correctly and each page is indexed separately.
router.afterEach((to) => {
  const title = to.meta.title ?? SITE_NAME
  const description = to.meta.description ?? DEFAULT_DESCRIPTION
  const url = `${SITE_URL}${to.path === '/' ? '/' : to.path}`

  document.title = title
  setMeta('name', 'description', description)
  setMeta('property', 'og:title', title)
  setMeta('property', 'og:description', description)
  setMeta('property', 'og:url', url)
  setMeta('name', 'twitter:title', title)
  setMeta('name', 'twitter:description', description)
  setCanonical(url)
})

export default router
