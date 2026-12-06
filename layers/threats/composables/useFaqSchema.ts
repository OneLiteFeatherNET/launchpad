import { faqPageData } from '../utils/faqSchema'

/**
 * Emits the FAQPage data of the overview. It refines nothing: the WebPage node
 * stays with usePageSeo, and the FAQPage links to it by the same URL.
 */
export function useFaqSchema() {
  const { t, locale } = useI18n()
  const site = useSiteConfig()
  const switchLocalePath = useSwitchLocalePath()

  // The URL usePageSeo uses for its WebPage node, without query or hash.
  const pageUrl = computed(() => {
    const url = new URL(switchLocalePath(locale.value) || '/', site.url)
    url.search = ''
    url.hash = ''
    return withoutTrailingSlash(url.toString())
  })

  useSchemaOrg(computed(() => [
    defineWebPage(faqPageData(pageUrl.value, key => t(key))),
  ]))
}
