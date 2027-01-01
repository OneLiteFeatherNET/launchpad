import { isContentUnavailable } from '../utils/content/repositoryFailures'

// A page whose content query failed renders with an empty body. Answering 503
// keeps it out of the edge cache and out of the index (error-response-headers).
export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.hooks.hook('app:rendered', ({ ssrContext }) => {
    const errors = Object.values(nuxtApp.payload._errors ?? {})
    if (!errors.some(isContentUnavailable)) return
    const event = ssrContext?.event
    if (event) event.res.status = 503
  })
})
