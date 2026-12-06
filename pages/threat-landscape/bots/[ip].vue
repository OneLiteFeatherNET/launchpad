<script setup lang="ts">
const route = useRoute()
const { t, locale } = useI18n()
const address = computed(() => String(route.params.ip ?? ''))
const detail = useBotDetail(address)
const now = ref(0)

const versionLocale = computed(() => (locale.value === 'de' ? 'de' : 'en'))

// A protocol number is shown only through protocolLabel; any other text is bot text.
const versionText = (raw: string | null) => {
  if (raw === null) return null
  return /^-?\d+$/.test(raw) ? protocolLabel(Number(raw), versionLocale.value) : raw
}

const timelineSessions = computed(() => (detail.state.value.kind === 'ready'
  ? detail.state.value.bot.recentSessions
  : []).map(session => ({ ...session, version: versionText(session.protocolVersion) })))

// One page per address. The HTML carries no address (the data is fetched in the
// browser), and the page itself is kept out of search results.
usePageSeo({
  title: t('threats.detail.title'),
  description: t('threats.detail.description'),
  robots: 'noindex, follow',
})

useBreadcrumbs(() => [
  { name: t('navigation.home'), url: `/${locale.value}` },
  { name: t('threats.bots.title'), url: `/${locale.value}/threat-landscape/bots` },
  { name: t('threats.detail.title') },
])

onMounted(() => { now.value = Date.now() })
watch(() => detail.state.value.kind, () => { now.value = Date.now() })

const stageLabels = computed(() => ({
  ping: t('threats.stage.ping'),
  login: t('threats.stage.login'),
  chat_or_command: t('threats.stage.chat_or_command'),
  payload: t('threats.stage.payload'),
}))

const eventLabels = computed(() => ({
  handshake: t('threats.event.handshake'),
  login: t('threats.event.login'),
  client_brand: t('threats.event.client_brand'),
  chat: t('threats.event.chat'),
  command: t('threats.event.command'),
  payload: t('threats.event.payload'),
  disconnect: t('threats.event.disconnect'),
}))

const factLabels = computed(() => ({
  lastSeen: t('threats.columns.lastSeen'),
  firstSeen: t('threats.columns.firstSeen'),
  asOrg: t('threats.columns.asOrg'),
  country: t('threats.columns.country'),
  sessions: t('threats.columns.sessions'),
  stage: t('threats.columns.stage'),
  brand: t('threats.columns.brand'),
  usernames: t('threats.columns.usernames'),
  justNow: t('threats.time.justNow'),
  none: t('threats.none'),
}))

const timelineLabels = computed(() => ({
  command: t('threats.detail.command'),
  text: t('threats.detail.text'),
  payloadKind: t('threats.detail.payloadKind'),
  version: t('threats.detail.version'),
  noSessions: t('threats.detail.noSessions'),
  noEvents: t('threats.detail.noEvents'),
  startedAt: t('threats.detail.startedAt'),
  none: t('threats.none'),
  username: t('threats.identity.username'),
  emptyName: t('threats.identity.emptyName'),
  clientUuid: t('threats.identity.clientUuid'),
  kinds: {
    offline: t('threats.identity.offline'),
    other: t('threats.identity.own'),
  },
}))
</script>

<template>
  <div class="container mx-auto max-w-screen-xl px-4 py-8 md:px-6 md:py-12">
    <header class="mb-8 flex max-w-3xl flex-col gap-3">
      <h1 class="break-all font-mono text-display-small text-on-surface">
        {{ detail.state.value.kind === 'ready'
          ? detail.state.value.bot.ip
          : t('threats.detail.title') }}
      </h1>
      <p class="text-body-large text-on-surface-variant">{{ t('threats.detail.description') }}</p>
    </header>

    <ThreatStatus
      v-if="detail.state.value.kind === 'loading'"
      kind="loading"
      :text="t('threats.state.loading')"
    />
    <ThreatStatus
      v-else-if="detail.state.value.kind === 'not-found'"
      kind="not-found"
      :text="t('threats.state.notFound')"
      :action-label="t('threats.state.backToList')"
      :action-to="`/${locale}/threat-landscape/bots`"
    />
    <ThreatStatus
      v-else-if="detail.state.value.kind === 'unavailable'"
      kind="unavailable"
      :text="t('threats.state.unavailable')"
      :retry-label="t('threats.state.retry')"
      @retry="detail.retry"
    />
    <template v-else>
      <BotFacts
        :bot="detail.state.value.bot"
        :locale="locale"
        :now="now"
        :stage-labels="stageLabels"
        :labels="factLabels"
      />

      <section class="mt-10 flex flex-col gap-4" aria-labelledby="threat-sessions">
        <h2 id="threat-sessions" class="text-title-large text-on-surface">
          {{ t('threats.detail.recentTitle') }}
        </h2>
        <p class="text-body-medium text-on-surface-variant">{{ t('threats.detail.recentNote') }}</p>
        <BotTimeline
          :sessions="timelineSessions"
          :locale="locale"
          :stage-labels="stageLabels"
          :event-labels="eventLabels"
          :labels="timelineLabels"
        />
      </section>
    </template>

    <div class="mt-10 flex flex-col gap-4">
      <M3Button variant="tonal" :to="`/${locale}/threat-landscape/bots`">
        {{ t('threats.state.backToList') }}
      </M3Button>
      <ThreatDbIpCredit />
    </div>
  </div>
</template>
