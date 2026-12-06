// https://nuxt.com/docs/api/configuration/nuxt-config
import {defineOrganization} from 'nuxt-schema-org/schema'
import tailwindcss from "@tailwindcss/vite";
import pkg from './package.json' with {type: 'json'}
import {trimModulePreload} from './scripts/trimModulePreload'

// Image provider, chosen at build time.
//
// Most images referenced from content/ do NOT exist in this repository — they
// live only behind the img.onelitefeather.net proxy (5 of the 6 paths under
// /images/ referenced by content/ have no file in public/). With the `none`
// provider those paths are emitted verbatim and 404 for every visitor.
//
// This used to depend solely on a NUXT_IMAGE_PROVIDER build variable
// configured in the Cloudflare dashboard, outside version control. When that
// variable is absent the fallback to `none` is silent, and the result is a
// deploy that renders without images. That is exactly what happened once
// Workers Builds rebuilt `main` after months without a deploy.
//
// So the default is now derived from the build context Cloudflare injects
// itself (WORKERS_CI=1 on Workers Builds — see
// developers.cloudflare.com/workers/ci-cd/builds/configuration/): anything
// built by Cloudflare is published and must use the proxy. Local and
// GitHub Actions builds keep `none`, which serves whatever is in public/.
//
// NUXT_IMAGE_PROVIDER still wins when set explicitly, so a Workers build can
// be forced onto `none` — scripts/check-image-assets.mjs then refuses the
// build unless every referenced image really is in public/.
const isCloudflareBuild = process.env.WORKERS_CI === '1'
const imageProvider = (process.env.NUXT_IMAGE_PROVIDER ?? (isCloudflareBuild ? 'cloudflare' : 'none')) === 'cloudflare'
  ? 'cloudflare'
  : 'none'

/** Response headers for a page the edge may cache for `seconds`. */
const cachedPageHeaders = (seconds: number) => ({
  'cloudflare-cdn-cache-control': `max-age=${seconds}, stale-while-revalidate=86400`,
  'cache-control': 'public, max-age=0, must-revalidate'
})

export default defineNuxtConfig({
    compatibilityDate: '2026-09-01',
    // Nuxt's default inlines only component styles; `true` also takes the
    // global css entries, so no stylesheet blocks the first paint.
    features: { inlineStyles: true },
    hooks: {
        'build:manifest': (manifest) => {
            Object.assign(manifest, trimModulePreload(manifest))
        },
        // layers/base/plugins/posthog.client.ts takes its place and loads posthog-js lazily.
        'app:resolve': (app) => {
            const stock = /nuxt-posthog.*plugins[\\/]posthog\.client/
            app.plugins = app.plugins.filter(plugin => !stock.test(plugin.src))
        }
    },
    app: {
        head: {
            // Declared here, not only in app.vue: nuxt-seo-utils adds its own
            // icon link for public/favicon.svg unless app.head already has
            // one, which left every page with two. The `key` lets app.vue
            // swap it for a season's favicon instead of adding a second.
            link: [{ key: 'favicon', rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }]
        }
    },
    devtools: {
        enabled: true,

        timeline: {
            enabled: true
        }
    },
    schemaOrg: {
        identity: defineOrganization({
            name: 'OneLiteFeather',
            alternateName: 'OneLiteFeather Network',
            description: 'OneLiteFeather is a German-speaking Minecraft network founded in 2019, with community builds, events and open-source software for Paper and Minestom.',
            url: 'http://localhost:3000',
            logo: {
                '@type': 'ImageObject',
                'url': '/images/logo.png',
                'width': 512,
                'height': 512
            },
            email: 'contact@onelitefeather.net',
            foundingDate: '2019-09-01',
            numberOfEmployees: {
                '@type': 'QuantitativeValue',
                'minValue': 1,
                'maxValue': 25
            },
            address: {
                '@type': 'PostalAddress',
                streetAddress: 'Geisinger Straße 6',
                postalCode: '71634',
                addressLocality: 'Ludwigsburg',
                addressCountry: 'DE'
            },
            contactPoint: [
                {
                    '@type': 'ContactPoint',
                    contactType: 'customer support',
                    email: 'contact@onelitefeather.net',
                    availableLanguage: ['en', 'de']
                }
            ],
            sameAs: [
                'https://github.com/OneLiteFeatherNET',
                'https://1lf.link/discord',
                'https://opencollective.com/onelitefeather',
                'https://www.tiktok.com/@onelitefeather.net',
                'https://www.youtube.com/channel/UCfPUI5tvNVWJeJ-t93fdj0g',
                'https://www.instagram.com/onelitefeather/',
                'https://de.linkedin.com/company/onelitefeather-net',
                'https://www.youtube.com/@Onelitefeather_Official',
                'https://linktr.ee/onelitefeather',
                'https://hangar.papermc.io/OneLiteFeather',
                'https://discord.me/onelitefeather'
            ]
        })
    },
    // Localised description: i18n key `nuxtSiteConfig.description` (WebSite, og defaults).
    site: {
        url: 'http://localhost:3000',
        name: 'OneLiteFeather',
        description: 'OneLiteFeather is a German-speaking Minecraft network founded in 2019, with community builds, events and open-source software for Paper and Minestom.',
        defaultLocale: 'en'
    },
    // @nuxtjs/seo 6 bundles both; they add llms.txt, Accept-based markdown
    // responses and polling for old assets, none of which this site serves.
    aiReady: false,
    skewProtection: false,
    typescript: {
      // @nuxt/content hands its collection types to `nitro.typescript`, which
      // the Nitro v3 server project no longer reads.
      serverTsConfig: { include: ['./content/types.d.ts'] }
    },
    modules: [
      '@vueuse/nuxt',
      'nuxt-link-checker',
      'nuxt-site-config',
      '@nuxt/eslint',
      '@nuxtjs/i18n',
      '@nuxtjs/seo',
      '@nuxtjs/robots',
      '@nuxtjs/sitemap',
      '@nuxt/image',
      'nuxt-og-image',
      '@nuxt/content',
      'nuxt-posthog',
      'nuxt-vitalizer'
    ],
    robots: {
        // Allow indexing for all crawlers by default. Per-route exclusions (legal pages, etc.)
        // are handled via routeRules. Blocking `/_nuxt/` would hide JS/CSS from crawlers and
        // break rendering for Googlebot, so we don't disallow anything globally here.
        // No `sitemap:` entry here. @nuxtjs/sitemap pushes the correct one
        // itself (/sitemap_index.xml under the i18n prefix strategy); adding
        // /sitemap.xml only announced a second URL that 307s to the first.
    },
    i18n: {
        strategy: 'prefix',
        defaultLocale: 'en',
        locales: [
            // `language`, not `iso`: @nuxtjs/i18n v10 reads only `language` for
            // hreflang and <html lang>. `iso` worked only because nuxtseo-shared
            // copies it over at runtime.
            {code: 'de', language: 'de-DE', name: 'Deutsch', file: 'de.json'}, {code: 'en', language: 'en-US', name: 'English', file: 'en.json'}
        ],
        detectBrowserLanguage: {
            useCookie: true,
            cookieKey: 'i18n_redirected',
            redirectOn: 'root' // recommended
        },
        // Absolute base for i18n-generated canonical + hreflang links. Kept on
        // the production domain in every environment so the SEO tags Google
        // sees are always the real URLs (dev never gets indexed anyway).
        baseUrl: 'https://onelitefeather.net',
        experimental: {
            // The module writes <html lang/dir>, canonical, hreflang and
            // og:locale itself, and omits every locale a page publishes no
            // route params for. Without it, an article that exists only in
            // German announced /en/blog/<german-slug> — a 404 — as its English
            // version and x-default, and the language switcher linked there.
            strictSeo: true
        },
    },
    sitemap: {
        // Bot detail pages are one per source address; they stay out of the sitemap.
        exclude: ['/*/threat-landscape/bots/*'],
        xslColumns: [
            {label: 'URL', width: '50%'},
            {label: 'Last Modified', select: 'sitemap:lastmod', width: '25%'},
            // Alternates are attributes on <xhtml:link>, not children in the
            // sitemap namespace — 'sitemap:hreflang' matched nothing and the
            // column rendered empty in every row. The xhtml namespace is
            // already declared by the stylesheet.
            {label: 'Language', select: 'xhtml:link/@hreflang', width: '25%'}
        ],
        // Team profiles live in a data-type content collection so they're
        // not auto-discovered. We materialise the per-member URLs through
        // a Nitro endpoint that reads the same JSON the page uses.
        // Event detail pages are listed per request, because whether an
        // event is visible depends on the time — see the route's comment.
        // So are author pages: one exists only for a person with a released article.
        // The index pages join them only to carry a lastmod the app's own entry lacks.
        sources: [
            '/api/__sitemap__/team',
            '/api/__sitemap__/events',
            '/api/__sitemap__/blog-authors',
            '/api/__sitemap__/index-pages'
        ],
        // No changefreq/priority defaults: Google ignores both. lastmod comes
        // from real content dates only (content.config.ts), never the build.
        // One hour matches the edge cache of the pages the sitemap lists, and
        // bounds how late a scheduled article appears in it.
        cacheMaxAgeSeconds: 3600
    },
    routeRules: {
        // Edge caching. `cloudflare-cdn-cache-control` is read by Cloudflare's
        // Workers Cache and stripped before the response leaves the edge;
        // browsers only ever see `cache-control`, which makes them revalidate
        // every time. The two must stay separate: `must-revalidate` or
        // `s-maxage` in the edge directive would switch off
        // stale-while-revalidate there.
        //
        // Caching these routes by path is only correct because no render
        // reads query, cookies or request headers —
        // tests/architecture/request-independent-render.spec.ts holds that.
        // Errors are never cached: server/plugins/error-response-headers.ts
        // overrides these headers with `no-store` on any status >= 400.
        '/en/**': { headers: cachedPageHeaders(3600) },
        '/de/**': { headers: cachedPageHeaders(3600) },
        // Static between deploys: a day. Pages that read the clock on the server
        // (home, events, community, blog list, authors) keep the hour from `/<l>/**`;
        // the two blog rules below stop `/blog/**` from lengthening them.
        '/en/blog/**': { headers: cachedPageHeaders(86400) },
        '/en/team/**': { headers: cachedPageHeaders(86400) },
        '/en/about': { headers: cachedPageHeaders(86400) },
        '/en/projects/**': { headers: cachedPageHeaders(86400) },
        '/en/community-poi/**': { headers: cachedPageHeaders(86400) },
        '/en/join': { headers: cachedPageHeaders(86400) },
        '/en/survival-rules': { headers: cachedPageHeaders(86400) },
        '/en/bluemap': { headers: cachedPageHeaders(86400) },
        '/en/blog': { headers: cachedPageHeaders(3600) },
        '/en/blog/author/**': { headers: cachedPageHeaders(3600) },
        '/de/blog/**': { headers: cachedPageHeaders(86400) },
        '/de/team/**': { headers: cachedPageHeaders(86400) },
        '/de/about': { headers: cachedPageHeaders(86400) },
        '/de/projects/**': { headers: cachedPageHeaders(86400) },
        '/de/community-poi/**': { headers: cachedPageHeaders(86400) },
        '/de/join': { headers: cachedPageHeaders(86400) },
        '/de/survival-regeln': { headers: cachedPageHeaders(86400) },
        '/de/bluemap': { headers: cachedPageHeaders(86400) },
        '/de/blog': { headers: cachedPageHeaders(3600) },
        '/de/blog/author/**': { headers: cachedPageHeaders(3600) },
        // Legal pages are intentionally excluded from search indexing, and
        // change even less often than content.
        '/en/imprint': { robots: 'noindex, follow', headers: cachedPageHeaders(86400) },
        '/de/imprint': { robots: 'noindex, follow', headers: cachedPageHeaders(86400) },
        '/en/privacy': { robots: 'noindex, follow', headers: cachedPageHeaders(86400) },
        '/de/privacy': { robots: 'noindex, follow', headers: cachedPageHeaders(86400) },
        // One page per bot address: noindex. The overview and the list stay indexable.
        '/en/threat-landscape/bots/:ip': { robots: 'noindex, follow' },
        '/de/threat-landscape/bots/:ip': { robots: 'noindex, follow' },
        // Sitemaps are read by crawlers, never indexed as pages.
        '/sitemap_index.xml': { robots: 'noindex, follow' },
        '/__sitemap__/**': { robots: 'noindex, follow' },
        '/robots.txt': { headers: { 'cloudflare-cdn-cache-control': 'max-age=3600, stale-while-revalidate=86400' } },
        // Request-dependent or internal: `/` redirects by cookie and
        // Accept-Language, the rest are the analytics proxy, Nuxt Content's
        // query endpoints and server APIs.
        // Also out of the sitemap: it only redirects, and a sitemap lists
        // pages that answer 200.
        '/': { sitemap: false, headers: { 'cloudflare-cdn-cache-control': 'no-store' } },
        '/ingest/**': { headers: { 'cloudflare-cdn-cache-control': 'no-store' } },
        '/__nuxt_content/**': { headers: { 'cloudflare-cdn-cache-control': 'no-store' } },
        '/api/**': { headers: { 'cloudflare-cdn-cache-control': 'no-store' } },
        // The browser's content queries (layers/content-core fetch adapter). The
        // answer is the same for every visitor, like the pages that ask for it, so
        // it takes the pages' edge lifetime; the more specific rule wins over
        // `/api/**` above.
        '/api/content/**': { headers: cachedPageHeaders(3600) },
        // /blog redirects live in server/middleware; a rule here drops /en/blog from the sitemap.
        // Renamed project: Cygnus became Slender.
        '/de/projects/cygnus': { redirect: { to: '/de/projects/slender', statusCode: 301 } },
        '/en/projects/cygnus': { redirect: { to: '/en/projects/slender', statusCode: 301 } },
        // Renamed team profiles: permanent redirects keep inbound links.
        '/de/team/selenretterin': { redirect: { to: '/de/team/seelenretterin', statusCode: 301 } },
        '/en/team/selenretterin': { redirect: { to: '/en/team/seelenretterin', statusCode: 301 } },
        '/de/team/alex-m': { redirect: { to: '/de/team/mrs_sunday', statusCode: 301 } },
        '/en/team/alex-m': { redirect: { to: '/en/team/mrs_sunday', statusCode: 301 } },
        '/de/team/joltra': { redirect: { to: '/de/team/joltras', statusCode: 301 } },
        '/en/team/joltra': { redirect: { to: '/en/team/joltras', statusCode: 301 } },
        '/de/team/random': { redirect: { to: '/de/team/3s1', statusCode: 301 } },
        '/en/team/random': { redirect: { to: '/en/team/3s1', statusCode: 301 } },
        '/de/team/pega': { redirect: { to: '/de/team/pegasusfieber17', statusCode: 301 } },
        '/en/team/pega': { redirect: { to: '/en/team/pegasusfieber17', statusCode: 301 } },
        '/de/team/saynax-jonas': { redirect: { to: '/de/team/saynax', statusCode: 301 } },
        '/en/team/saynax-jonas': { redirect: { to: '/en/team/saynax', statusCode: 301 } },
        '/de/team/bavariankingdom': { redirect: { to: '/de/team/morelia0815', statusCode: 301 } },
        '/en/team/bavariankingdom': { redirect: { to: '/en/team/morelia0815', statusCode: 301 } },
        '/de/team/b3nny': { redirect: { to: '/de/team/blndr2', statusCode: 301 } },
        '/en/team/b3nny': { redirect: { to: '/en/team/blndr2', statusCode: 301 } },
        // Retired and mistyped URLs still listed by search engines.
        '/de/blog/about': { redirect: { to: '/de/about', statusCode: 301 } },
        '/en/blog/about': { redirect: { to: '/en/about', statusCode: 301 } },
        '/de/blog/community-poi': { redirect: { to: '/de/community-poi', statusCode: 301 } },
        '/en/blog/community-poi': { redirect: { to: '/en/community-poi', statusCode: 301 } },
        '/de/blog/author/phillipp-glanz': { redirect: { to: '/de/team/themeinerlp', statusCode: 301 } },
        '/en/blog/author/phillipp-glanz': { redirect: { to: '/en/team/themeinerlp', statusCode: 301 } },
        '/de/community-poi/uncensored-library': { redirect: { to: '/de/community-poi', statusCode: 301 } },
        '/en/community-poi/uncensored-library': { redirect: { to: '/en/community-poi', statusCode: 301 } },
        '/de/data-privacy': { redirect: { to: '/de/privacy', statusCode: 301 } },
        '/en/data-privacy': { redirect: { to: '/en/privacy', statusCode: 301 } },
        '/data-privacy': { redirect: { to: '/en/privacy', statusCode: 301 } },
        // Old filename-based URLs whose slug was later changed.
        '/en/blog/dev-blog-1': { redirect: { to: '/en/blog/dev-blog-1-what-we-using', statusCode: 301 } },
        '/en/blog/otis-regular-data-minecraft': { redirect: { to: '/en/blog/otis-central-player-data-minecraft', statusCode: 301 } },
    },

    vite: {
        plugins: [tailwindcss()],
    },
    css: ['~/assets/css/tailwind.css'],
    appConfig: {
        appId: 'OneLiteFeather',
        version: pkg.version
    },
    image: {
        // Provider is resolved from the NUXT_IMAGE_PROVIDER build variable
        // (see the note at the top of this file). `cloudflare` on production,
        // `none` everywhere else.
        provider: imageProvider,
        // Prefer modern formats with automatic fallback for browsers that don't support them.
        format: ['avif', 'webp'],
        // Slightly lower default quality to trim payloads without obvious visual loss.
        quality: 75,
        // Allow the Cloudflare Images pipeline to transform third-party origins
        // we explicitly trust. Minecraft head renders come from mc-heads.net and
        // are reshipped as AVIF/WebP via img.onelitefeather.net.
        domains: ['mc-heads.net', 'opencollective-production.s3.us-west-1.amazonaws.com'],
        // The screen sizes predefined by `@nuxt/image`:
        screens: {
            xs: 320,
            sm: 640,
            md: 768,
            lg: 1024,
            xl: 1280,
            xxl: 1536,
            '2xl': 1536
        },
        dir: 'public',
        cloudflare: {
            baseURL: 'https://img.onelitefeather.net',
        }
    },
    posthog: {
        publicKey: 'phc_t9nBlYL9LcDj4LDKZfQ97m5nbvFDTugkdQqAAspfdI',
        host: 'https://eu.i.posthog.com',
        proxy: true,
        clientOptions: {
            // Statistics run by default; the consent layer (layers/consent) lets visitors opt out.
            person_profiles: 'identified_only',
            // Unused in the app; otherwise posthog loads surveys.js and dead-clicks-autocapture.js.
            disable_surveys: true,
            capture_dead_clicks: false,
            // Started on first interaction or idle time after load
            // (layers/base/plugins/posthog-recording.client.ts).
            disable_session_recording: true
        }
    },
    content: {
        build: {
            markdown: {
                highlight: {
                    langs: ['json',
'java',
'xml',
'js',
'ts',
'html',
'css',
'vue',
'shell',
'mdc',
'md',
'yaml'],
                    theme: {
                        // Default theme (same as single string)
                        default: 'github-light',
                        // Theme used if `html.dark`
                        dark: 'github-dark',
                        // Theme used if `html.sepia`
                        sepia: 'monokai'
                    }
                }
            }
        }
    },
    runtimeConfig: {
        // Invite behind https://1lf.link/discord; NUXT_DISCORD_INVITE_CODE overrides it.
        discordInviteCode: 'yzkf2H9UQD',
        public: {
            discordUrl: 'https://1lf.link/discord',
            // Strix API of the honeypot statistics, read by the browser.
            // NUXT_PUBLIC_THREATS_API_BASE overrides it.
            threatsApiBase: 'https://api-lanius.onelitefeather.net',
            // Public BlueMap URL used to embed the external map
            bluemapUrl: 'https://bluemap.onelitefeather.dev/',
            openCollectiveSlug: 'onelitefeather',
            openCollectiveGoal: 3000,
            openCollectiveCurrency: 'EUR',
            // Forces a seasonal costume on (`spring`, `halloween`, `winter`,
            // `new-year`) or off (`none`) ahead of the calendar, via
            // NUXT_PUBLIC_SEASON — the kill switch that needs no deploy.
            // Empty follows the dates in layers/season/utils/seasons.ts.
            season: '',
            // Social handles consumed by usePageSeo for twitter:site / twitter:creator.
            // Empty strings are filtered out by the composable.
            social: {
                twitterSite: '',
                twitterCreator: '',
                githubUrl: 'https://github.com/OneLiteFeatherNET',
                openCollectiveUrl: 'https://opencollective.com/onelitefeather'
            }
        }
    },
    $production: {
        runtimeConfig: {
            public: {
                siteUrl: 'https://onelitefeather.net',
                discordUrl: 'https://1lf.link/discord',
                // Override BlueMap URL for production if needed
                bluemapUrl: 'https://bluemap.onelitefeather.dev/',
                openCollectiveSlug: 'onelitefeather',
                openCollectiveGoal: 3000,
                openCollectiveCurrency: 'EUR',
                season: '',
                social: {
                    twitterSite: '',
                    twitterCreator: '',
                    githubUrl: 'https://github.com/OneLiteFeatherNET',
                    openCollectiveUrl: 'https://opencollective.com/onelitefeather'
                }
            }
        },
        schemaOrg: {
            // Only the two absolute URLs differ from the base identity. The
            // rest is merged in from there — repeating it would concatenate
            // sameAs, contactPoint and availableLanguage rather than replace
            // them, publishing each entry twice as schema.org fact.
            identity: defineOrganization({
                // `name` only to satisfy defineOrganization's input type; it is
                // a scalar, so defu replaces rather than appends it.
                name: 'OneLiteFeather',
                url: 'https://onelitefeather.net',
                logo: {
                    '@type': 'ImageObject',
                    'url': 'https://onelitefeather.net/images/logo.png',
                    'width': 512,
                    'height': 512
                }
            })
        },
        site: {
            url: 'https://onelitefeather.net',
        },
        image: {
            // Only the delivery host differs; `format` and `domains` are
            // declared in the base config and would be concatenated, not
            // replaced, if repeated here.
            cloudflare: {
                baseURL: 'https://img.onelitefeather.net',
            }
        },
        nitro: {
            preset: "cloudflare_module",
            prerender: {
                // The Nitro 3 prerenderer serves no public assets, so the dump
                // handler 404s; the Worker answers from its ASSETS binding.
                ignore: [/^\/__nuxt_content\//]
            },
            cloudflare: {
                deployConfig: true,
                nodeCompat: true,
                wrangler: {
                    name: 'launchpad',
                    // WEUR on purpose: the old WNAM primary cost ~190 ms per query from Europe.
                    d1_databases: [
                        {
                            binding: 'DB',
                            database_name: 'launchpad-weur',
                            database_id: '249ee06a-61d9-4344-8853-1c0b3ac861c2'
                        }
                    ],
                    // Requires Workers Paid — the Free plan rejects `limits`
                    // and caps every request at 10 ms CPU. That cap aborted
                    // renders midway (error 1102), which left Vue's global
                    // current instance pointing at the dead request; every
                    // later request in that isolate then failed with
                    // "Cannot redefine property: $i18n". The ceiling here is
                    // only a guard against runaway renders and must stay far
                    // above a normal render: ten times the measured p99, at
                    // least 1000 ms. Measured 2026-10-04 (Cloudflare GraphQL
                    // analytics, last 10 days): CPU p99 328-453 ms per day, so
                    // ten times the maximum is about 4,530 ms; 5000 is that,
                    // rounded up. Re-measure before lowering it.
                    limits: {
                        cpu_ms: 5000
                    },
                    // Workers Cache in front of the Worker: a hit never
                    // invokes the Worker and costs no CPU. The Worker version
                    // is part of the cache key, so every deploy starts with an
                    // empty cache — never share the cache across versions, or
                    // cached HTML could point at another build's chunks. What is
                    // cached, and for how long, is decided by the routeRules
                    // headers alone (see AGENTS.md, "Caching and SEO signals").
                    cache: {
                        enabled: true
                    },
                    // Smart Placement: cache misses render near D1 instead of the visitor
                    // (several sequential ~190 ms queries per uncached page).
                    placement: {
                        mode: 'smart'
                    },
                    // Workers Logs: request and console output stay queryable
                    // in the dashboard instead of vanishing with the request.
                    observability: {
                        enabled: true,
                        // Traces (fetch, D1 spans) for every request; low traffic.
                        traces: { enabled: true, head_sampling_rate: 1 }
                    },
                    // The workers.dev route serves a duplicate of
                    // onelitefeather.net, so it stays off. Preview URLs stay
                    // on: Workers Builds uses them for pull request previews.
                    workers_dev: false,
                    preview_urls: true
                    // NUXT_IMAGE_PROVIDER is a Cloudflare Workers Builds build
                    // variable (read at build time in nuxt.config, see top of
                    // file) — not a runtime Worker var, so it is not in `vars`.
                }
            }
        }
    },
    ogImage: {
        // Generate OG images at build time and serve them as static assets.
        // Avoids shipping the Satori/Resvg pipeline into the Cloudflare Workers
        // runtime, which fails to initialise there. The /_og endpoint is
        // unavailable at runtime; images are emitted under public/ during build.
        zeroRuntime: true
    }
})
