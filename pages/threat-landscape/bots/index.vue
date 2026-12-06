<script setup lang="ts">
const { t, locale } = useI18n()
const route = useRoute()
const list = useBotList()
const facets = useFacets()
const filterBar = ref<{ appendToken: (token: string) => boolean } | null>(null)
const now = ref(0)

const versionLocale = computed(() => (locale.value === 'de' ? 'de' : 'en'))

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
  filterBar.value?.appendToken(token)
}

usePageSeo({
  title: t('threats.bots.title'),
  description: t('threats.bots.description'),
})

useBreadcrumbs(() => [
  { name: t('navigation.home'), url: `/${locale.value}` },
  { name: t('threats.overview.title'), url: `/${locale.value}/threat-landscape` },
  { name: t('threats.bots.title') },
])

onMounted(() => {
  now.value = Date.now()
  // The AS filter of a group link, read after mount only: the cached render
  // never depends on the query string.
  const { asn } = queryFilter(route.query, true)
  if (asn !== undefined) list.filters.asn = asn
})
watch(() => list.state.value.rows, () => { now.value = Date.now() })

type SortHeader = keyof typeof SORT_VALUE

// The sort value of the list; the header of that value is the active one. The
// list has no order parameter, so the active header always reads descending.
const sortState = computed(() => ({
  header: (Object.keys(SORT_VALUE) as SortHeader[]).find(header => SORT_VALUE[header] === list.filters.sort) ?? 'lastSeen',
  direction: 'descending' as const,
}))

function onSort(header: SortHeader) {
  list.filters.sort = SORT_VALUE[header]
}

const stageLabels = computed(() => ({
  ping: t('threats.stage.ping'),
  login: t('threats.stage.login'),
  chat_or_command: t('threats.stage.chat_or_command'),
  payload: t('threats.stage.payload'),
}))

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
  loginsAs: t('threats.columns.loginsAs'),
  emptyName: t('threats.identity.emptyName'),
  open: t('threats.columns.open'),
  justNow: t('threats.time.justNow'),
  none: t('threats.none'),
}))

function applyFilters(next: Partial<typeof list.filters>) {
  Object.assign(list.filters, next)
}
</script>

<template>
  <div class="container mx-auto max-w-screen-xl px-4 py-8 md:px-6 md:py-12">
    <header class="mb-8 flex max-w-3xl flex-col gap-3">
      <h1 class="text-display-small text-on-surface">{{ t('threats.bots.title') }}</h1>
      <p class="text-body-large text-on-surface-variant">{{ t('threats.bots.description') }}</p>
      <p class="text-body-medium text-on-surface-variant">{{ t('threats.bots.explanation') }}</p>
      <div>
        <M3Button variant="text" :to="`/${locale}/threat-landscape/groups`">
          {{ t('threats.bots.openGroups') }}
        </M3Button>
      </div>
    </header>

    <div class="mb-8">
      <BotFilters
        ref="filterBar"
        :model-value="list.filters"
        :labels="filterLabels"
        @update:model-value="applyFilters"
      />
      <LiveIndicator
        :live="list.live.value"
        :polling="list.polling.value"
        :labels="{ live: t('threats.live.label'), polling: t('threats.live.polling') }"
      />
    </div>

    <ThreatFacets
      class="mb-8"
      :sections="facetSections"
      :labels="facetLabels"
      @select="onFacet"
      @retry="facets.retry"
    />

    <div
      v-if="list.filters.asn"
      class="mb-6 flex flex-wrap items-center gap-3"
    >
      <M3Chip
        kind="filter"
        :selected="true"
        :label="t('threats.bots.asnFilter', { asn: list.filters.asn })"
        aria-pressed="true"
      />
      <M3Button variant="text" data-testid="all-networks" @click="list.filters.asn = ''">
        {{ t('threats.bots.allNetworks') }}
      </M3Button>
    </div>

    <ThreatStatus
      v-if="list.state.value.status === 'loading'"
      kind="loading"
      :text="t('threats.state.loading')"
    />
    <ThreatStatus
      v-else-if="list.state.value.status === 'unavailable'"
      kind="unavailable"
      :text="t('threats.state.unavailable')"
      :retry-label="t('threats.state.retry')"
      @retry="list.retry"
    />
    <ThreatStatus
      v-else-if="list.state.value.status === 'empty'"
      kind="empty"
      :text="t('threats.bots.empty')"
    />
    <template v-else>
      <BotTable
        :bots="list.state.value.rows"
        :locale="locale"
        :now="now"
        :stage-labels="stageLabels"
        :sort="sortState"
        :labels="tableLabels"
        @sort="onSort"
      />
      <div v-if="list.state.value.cursor" class="mt-6">
        <M3Button
          variant="tonal"
          :disabled="list.state.value.loadingMore"
          @click="list.loadMore"
        >
          {{ t('threats.bots.loadMore') }}
        </M3Button>
      </div>
    </template>

    <div class="mt-10 flex flex-col gap-4">
      <ThreatDbIpCredit />
    </div>
  </div>
</template>
