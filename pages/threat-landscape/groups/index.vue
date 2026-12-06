<script setup lang="ts">
import type { BotStage, GroupSort } from '#layers/threats/types'

const { t, locale } = useI18n()
const groups = useGroups()
const now = ref(0)

// The grouping the toggle shows. Every other grouping (protocol) is not offered here.
const axis = computed<'asn' | 'country'>({
  get: () => (groups.by.value === 'country' ? 'country' : 'asn'),
  set: (value) => { groups.by.value = value },
})
const expansion = useGroupExpansion(axis)

// The groups document holds at most fifty groups; the table states the limit.
const GROUP_LIMIT = 50

const SORTS: Array<{ value: GroupSort, key: string }> = [
  { value: 'bots', key: 'threats.groups.sortBots' },
  { value: 'sessions', key: 'threats.columns.sessions' },
  { value: 'last_seen', key: 'threats.bots.sortLastSeen' },
]

usePageSeo({
  title: t('threats.groups.title'),
  description: t('threats.groups.description'),
})

useBreadcrumbs(() => [
  { name: t('navigation.home'), url: `/${locale.value}` },
  { name: t('threats.overview.title'), url: `/${locale.value}/threat-landscape` },
  { name: t('threats.groups.title') },
])

onMounted(() => { now.value = Date.now() })

const stageLabels = computed<Record<BotStage, string>>(() => ({
  ping: t('threats.stage.ping'),
  login: t('threats.stage.login'),
  chat_or_command: t('threats.stage.chat_or_command'),
  payload: t('threats.stage.payload'),
}))

const toggleLabels = computed(() => ({
  label: t('threats.groups.by'),
  asn: t('threats.groups.asn'),
  country: t('threats.groups.country'),
}))

const groupLabels = computed(() => ({
  group: t('threats.groups.group'),
  bots: t('threats.groups.bots'),
  sessions: t('threats.columns.sessions'),
  firstSeen: t('threats.columns.firstSeen'),
  lastSeen: t('threats.columns.lastSeen'),
  stage: t('threats.columns.stage'),
  unknown: t('threats.groups.unknown'),
  unknownNote: t('threats.groups.unknownNote'),
  expand: t('threats.groups.expand'),
  loading: t('threats.state.loading'),
  unavailable: t('threats.state.unavailable'),
  retry: t('threats.state.retry'),
  noBots: t('threats.groups.noBots'),
  showAll: t('threats.groups.showAll'),
  truncated: t('threats.groups.truncated', { count: GROUP_LIMIT }),
  generatedAt: t('threats.groups.generatedAt'),
  none: t('threats.none'),
  justNow: t('threats.time.justNow'),
}))
</script>

<template>
  <div class="container mx-auto max-w-screen-xl px-4 py-8 md:px-6 md:py-12">
    <header class="mb-8 flex max-w-3xl flex-col gap-3">
      <h1 class="text-display-small text-on-surface">{{ t('threats.groups.title') }}</h1>
      <p class="text-body-large text-on-surface-variant">{{ t('threats.groups.description') }}</p>
      <p class="text-body-medium text-on-surface-variant">{{ t('threats.groups.verdict') }}</p>
    </header>

    <div class="mb-6 flex flex-wrap items-center gap-6">
      <GroupToggle v-model="axis" :labels="toggleLabels" />
      <div
        class="flex flex-wrap items-center gap-2"
        role="group"
        :aria-label="t('threats.groups.sort')"
      >
        <M3Chip
          v-for="option in SORTS"
          :key="option.value"
          kind="filter"
          :selected="groups.sort.value === option.value"
          :label="t(option.key)"
          :aria-pressed="groups.sort.value === option.value ? 'true' : 'false'"
          @click="groups.sort.value = option.value"
        />
      </div>
    </div>

    <ThreatStatus
      v-if="groups.state.value.kind === 'loading'"
      kind="loading"
      :text="t('threats.state.loading')"
    />
    <ThreatStatus
      v-else-if="groups.state.value.kind === 'unavailable'"
      kind="unavailable"
      :text="t('threats.state.unavailable')"
      :retry-label="t('threats.state.retry')"
      @retry="groups.retry"
    />
    <ThreatStatus
      v-else-if="groups.state.value.kind === 'empty'"
      kind="empty"
      :text="t('threats.state.empty')"
    />
    <GroupTable
      v-else-if="groups.state.value.kind === 'ready' && groups.generatedAt.value"
      :groups="groups.state.value.groups"
      :by="axis"
      :locale="locale"
      :now="now"
      :stage-labels="stageLabels"
      :labels="groupLabels"
      :expansions="expansion.states.value"
      :truncated="groups.state.value.truncated"
      :generated-at="groups.generatedAt.value"
      @toggle="expansion.toggle"
      @retry="expansion.retry"
    />

    <div class="mt-10 flex flex-col gap-4">
      <div>
        <M3Button variant="tonal" :to="`/${locale}/threat-landscape/bots`">
          {{ t('threats.overview.openBots') }}
        </M3Button>
      </div>
      <ThreatDbIpCredit />
    </div>
  </div>
</template>
