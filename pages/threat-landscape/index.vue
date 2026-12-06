<script setup lang="ts">
import type { ThreatRange } from '#layers/threats'

const { t, locale } = useI18n()
const stats = useThreatStats()
const feed = useActivityFeed()
const facets = useFacets()
const feedView = ref<{ appendToken: (token: string) => boolean } | null>(null)

const versionLocale = computed(() => (locale.value === 'de' ? 'de' : 'en'))

// A protocol number is shown only through protocolLabel; any other text is bot text.
const versionText = (key: string) => (
  /^-?\d+$/.test(key) ? protocolLabel(Number(key), versionLocale.value) : key
)
const versionRanking = computed(() => (figures.value?.protocolVersions ?? [])
  .map(entry => ({ key: versionText(entry.key), count: entry.count })))

const facetSections = computed(() => buildFacetSections(facets.outcomes.value, {
  locale: versionLocale.value,
  titles: {
    country: t('threats.facets.country'),
    asn: t('threats.facets.asn'),
    protocol: t('threats.facets.protocol'),
    stage: t('threats.facets.stage'),
  },
  unknown: t('threats.groups.unknown'),
  stageNames: stageLabels.value,
}))

const facetLabels = computed(() => ({
  title: t('threats.facets.title'),
  description: t('threats.facets.description'),
  loading: t('threats.facets.loading'),
  unavailable: t('threats.facets.unavailable'),
  retry: t('threats.facets.retry'),
  empty: t('threats.facets.empty'),
}))

function onFacet(token: string) {
  feedView.value?.appendToken(token)
}

const RANGES: ThreatRange[] = ['24h',
'7d',
'30d']

usePageSeo({
  title: t('threats.overview.title'),
  description: t('threats.overview.description'),
})

useBreadcrumbs(() => [
  { name: t('navigation.home'), url: `/${locale.value}` }, { name: t('threats.overview.title') },
])

const figures = computed(() => {
  const state = stats.state.value
  return state.kind === 'ready' || state.kind === 'partial' ? state.stats : null
})

const tiles = computed(() => {
  const totals = figures.value?.totals
  if (!totals) return []
  return [
    { key: 'handshakes', label: t('threats.totals.handshakes'), value: totals.handshakes },
    { key: 'statusPings', label: t('threats.totals.statusPings'), value: totals.statusPings },
    { key: 'loginAttempts', label: t('threats.totals.loginAttempts'), value: totals.loginAttempts },
    { key: 'commands', label: t('threats.totals.commands'), value: totals.commands },
    { key: 'chatMessages', label: t('threats.totals.chatMessages'), value: totals.chatMessages },
    { key: 'payloads', label: t('threats.totals.payloads'), value: totals.payloads },
    { key: 'uniqueSources', label: t('threats.totals.uniqueSources'), value: totals.uniqueSources },
  ]
})

const stageLabels = computed(() => ({
  ping: t('threats.stage.ping'),
  login: t('threats.stage.login'),
  chat_or_command: t('threats.stage.chat_or_command'),
  payload: t('threats.stage.payload'),
}))

const timeLabel = (value: string) => formatInstant(value, locale.value, {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

const freshness = computed(() => (figures.value
  ? t('threats.overview.freshness', { time: timeLabel(figures.value.generatedAt) })
  : ''))

const filterLabels = computed(() => ({
  search: t('threats.bots.search'),
  stage: t('threats.bots.stage'),
  anyStage: t('threats.bots.anyStage'),
  country: t('threats.columns.country'),
  sort: t('threats.bots.sort'),
  stageNames: stageLabels.value,
  sortNames: {
    last_seen: t('threats.bots.sortLastSeen'),
    first_seen: t('threats.bots.sortFirstSeen'),
    sessions: t('threats.columns.sessions'),
  },
  query: {
    help: t('threats.query.help'),
    remove: t('threats.query.remove'),
    errors: {
      unknownKey: t('threats.query.errors.unknownKey'),
      malformedValue: t('threats.query.errors.malformedValue'),
      unknownVersion: t('threats.query.errors.unknownVersion'),
      repeatedKey: t('threats.query.errors.repeatedKey'),
      unterminatedQuote: t('threats.query.errors.unterminatedQuote'),
    },
  },
}))

const tableLabels = computed(() => ({
  ip: t('threats.columns.ip'),
  asOrg: t('threats.columns.asOrg'),
  country: t('threats.columns.country'),
  firstSeen: t('threats.columns.firstSeen'),
  lastSeen: t('threats.columns.lastSeen'),
  sessions: t('threats.columns.sessions'),
  stage: t('threats.columns.stage'),
  brand: t('threats.columns.brand'),
  usernames: t('threats.columns.usernames'),
  open: t('threats.columns.open'),
  justNow: t('threats.time.justNow'),
  none: t('threats.none'),
}))

const feedUpdated = computed(() => (feed.updatedAt.value
  ? t('threats.feed.updated', { time: timeLabel(feed.updatedAt.value) })
  : ''))
</script>

<template>
  <div class="container mx-auto max-w-screen-xl px-4 py-8 md:px-6 md:py-12">
    <header class="mb-8 flex max-w-3xl flex-col gap-3">
      <h1 class="text-display-small text-on-surface">{{ t('threats.overview.title') }}</h1>
      <p class="text-body-large text-on-surface-variant">{{ t('threats.overview.lead') }}</p>
    </header>

    <section class="mb-10 flex max-w-3xl flex-col gap-3" aria-labelledby="threat-method">
      <h2 id="threat-method" class="text-headline-small text-on-surface">
        {{ t('threats.method.title') }}
      </h2>
      <ul class="flex list-disc flex-col gap-2 pl-5 text-body-large text-on-surface-variant">
        <li>{{ t('threats.method.honeypot') }}</li>
        <li>{{ t('threats.method.scope') }}</li>
        <li>{{ t('threats.method.passwords') }}</li>
        <li>{{ t('threats.method.verdict') }}</li>
        <li>{{ t('threats.method.limits') }}</li>
      </ul>
      <p class="text-body-medium text-on-surface-variant">{{ t('threats.method.defaults') }}</p>
    </section>

    <ThreatFaq />

    <div
      class="mb-6 flex flex-wrap items-center gap-2"
      role="group"
      :aria-label="t('threats.overview.rangeLabel')"
    >
      <M3Chip
        v-for="range in RANGES"
        :key="range"
        kind="filter"
        :selected="stats.range.value === range"
        :label="t(`threats.overview.ranges.${range}`)"
        :aria-pressed="stats.range.value === range ? 'true' : 'false'"
        @click="stats.range.value = range"
      />
      <p v-if="freshness" class="ml-auto text-label-large text-on-surface-variant">
        {{ freshness }}
      </p>
    </div>

    <ThreatStatus
      v-if="stats.state.value.kind === 'loading'"
      kind="loading"
      :text="t('threats.state.loading')"
    />
    <ThreatStatus
      v-else-if="stats.state.value.kind === 'unavailable'"
      kind="unavailable"
      :text="t('threats.state.unavailable')"
      :retry-label="t('threats.state.retry')"
      @retry="stats.retry"
    />
    <ThreatStatus
      v-else-if="stats.state.value.kind === 'empty'"
      kind="empty"
      :text="t('threats.state.empty')"
    />
    <template v-else-if="figures">
      <h2 class="mb-4 text-title-large text-on-surface">{{ t('threats.overview.totalsTitle') }}</h2>
      <ThreatStatTiles
        :tiles="tiles"
        :locale="locale"
        :not-available="t('threats.totals.notAvailable')"
        class="mb-10"
      />

      <section class="mb-10 flex flex-col gap-3" aria-labelledby="threat-series">
        <h2 id="threat-series" class="text-title-large text-on-surface">
          {{ t('threats.series.title') }}
        </h2>
        <ThreatSeriesChart
          :points="figures.series.points"
          :locale="locale"
          :labels="{
            title: t('threats.series.title'),
            statusPings: t('threats.series.statusPings'),
            logins: t('threats.series.logins'),
            time: t('threats.series.time'),
            timeZoneNote: t('threats.series.timeZone'),
          }"
        />
      </section>

      <section class="mb-10 grid gap-8 md:grid-cols-2" aria-labelledby="threat-rankings">
        <h2 id="threat-rankings" class="sr-only">{{ t('threats.overview.rankingsTitle') }}</h2>
        <ThreatRankList
          :title="t('threats.rank.countries')"
          :entries="figures.topCountries"
          :bot-text="false"
          :other-label="t('threats.rank.other')"
          :empty-label="t('threats.rank.empty')"
          :locale="locale"
        />
        <ThreatRankList
          :title="t('threats.rank.brands')"
          :entries="figures.topClientBrands"
          :bot-text="true"
          :other-label="t('threats.rank.other')"
          :empty-label="t('threats.rank.empty')"
          :locale="locale"
        />
        <ThreatRankList
          :title="t('threats.rank.commands')"
          :entries="figures.topCommands"
          :bot-text="true"
          :other-label="t('threats.rank.other')"
          :empty-label="t('threats.rank.empty')"
          :locale="locale"
        />
        <ThreatRankList
          :title="t('threats.rank.protocols')"
          :entries="versionRanking"
          :bot-text="true"
          :other-label="t('threats.rank.other')"
          :empty-label="t('threats.rank.empty')"
          :locale="locale"
        />
        <ThreatRankList
          :title="t('threats.rank.payloads')"
          :entries="figures.payloadKinds"
          :bot-text="true"
          :other-label="t('threats.rank.other')"
          :empty-label="t('threats.rank.empty')"
          :locale="locale"
        />
      </section>
    </template>

    <ThreatFacets
      class="mb-10"
      :sections="facetSections"
      :labels="facetLabels"
      @select="onFacet"
      @retry="facets.retry"
    />

    <section class="mb-10 flex flex-col gap-4" aria-labelledby="threat-feed">
      <div class="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="threat-feed" class="text-title-large text-on-surface">
          {{ t('threats.feed.title') }}
        </h2>
        <LiveIndicator
          :live="feed.live.value"
          :polling="feed.polling.value"
          :labels="{ live: t('threats.live.label'), polling: t('threats.live.polling') }"
        />
        <p v-if="feedUpdated" class="text-label-large text-on-surface-variant">
          {{ feedUpdated }}
        </p>
      </div>
      <p class="text-body-medium text-on-surface-variant">{{ t('threats.feed.description') }}</p>
      <ThreatStatus
        v-if="feed.status.value === 'loading'"
        kind="loading"
        :text="t('threats.feed.loading')"
      />
      <ThreatStatus
        v-else-if="feed.status.value === 'unavailable'"
        kind="unavailable"
        :text="t('threats.state.unavailable')"
        :retry-label="t('threats.state.retry')"
        @retry="feed.retry"
      />
      <template v-else>
        <p v-if="feed.stale.value" class="text-body-medium text-on-surface-variant">
          {{ t('threats.feed.stale') }}
        </p>
        <ThreatActivityFeed
          v-if="feed.items.value"
          ref="feedView"
          :items="feed.items.value"
          :locale="locale"
          :filters="feed.filters"
          :filter-labels="filterLabels"
          :table-labels="tableLabels"
          :stage-labels="stageLabels"
          @update:filters="feed.applyFilters"
        />
        <p
          v-if="feed.status.value === 'empty'"
          class="text-body-medium text-on-surface-variant"
        >
          {{ feed.filtered.value ? t('threats.bots.empty') : t('threats.feed.empty') }}
        </p>
      </template>
    </section>

    <div class="mb-10 flex flex-wrap items-center gap-4">
      <M3Button variant="tonal" :to="`/${locale}/threat-landscape/bots`">
        {{ t('threats.overview.openBots') }}
      </M3Button>
      <M3Button variant="tonal" :to="`/${locale}/threat-landscape/groups`">
        {{ t('threats.overview.openGroups') }}
      </M3Button>
    </div>

    <ThreatDbIpCredit />
  </div>
</template>
