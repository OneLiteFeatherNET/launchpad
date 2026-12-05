<script setup lang="ts">
import type { BotStage, BotSummary } from '../types'
import { relativeTime } from '../utils/relativeTime'
import { botDetailPath } from '../utils/urls'
import BotText from './BotText.vue'

/**
 * The bot list: one row per source address. Each row links to the bot's page.
 * A username or a client brand is bot text, so it goes through BotText.
 */
const props = defineProps<{
  bots: BotSummary[]
  locale: string
  now: number
  stageLabels: Record<BotStage, string>
  labels: {
    ip: string
    asOrg: string
    country: string
    firstSeen: string
    lastSeen: string
    sessions: string
    stage: string
    brand: string
    usernames: string
    open: string
    justNow: string
    none: string
  }
}>()

const lastSeen = (bot: BotSummary) => relativeTime(
  bot.lastSeen,
  props.now,
  props.locale,
  props.labels.justNow,
)
</script>

<template>
  <ul class="flex flex-col divide-y divide-outline-variant">
    <li v-for="bot in bots" :key="bot.ip" class="flex flex-col gap-2 py-4">
      <div class="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <a
          :href="botDetailPath(locale, bot.ip) ?? undefined"
          class="min-w-0 break-all font-mono text-title-small text-primary
            underline underline-offset-2"
        >
          {{ bot.ip }}<span class="sr-only"> ({{ labels.open }})</span>
        </a>
        <time
          :datetime="bot.lastSeen"
          class="text-label-large text-on-surface-variant"
        >{{ lastSeen(bot) }}</time>
      </div>
      <dl class="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-body-medium">
        <dt class="text-on-surface-variant">{{ labels.asOrg }}</dt>
        <dd class="min-w-0 break-words text-on-surface">{{ bot.asOrg ?? labels.none }}</dd>
        <dt class="text-on-surface-variant">{{ labels.country }}</dt>
        <dd class="text-on-surface">{{ bot.country ?? labels.none }}</dd>
        <dt class="text-on-surface-variant">{{ labels.sessions }}</dt>
        <dd class="tabular-nums text-on-surface">{{ bot.sessions }}</dd>
        <dt class="text-on-surface-variant">{{ labels.stage }}</dt>
        <dd class="text-on-surface">
          {{ bot.maxStage ? stageLabels[bot.maxStage] : labels.none }}
        </dd>
        <dt class="text-on-surface-variant">{{ labels.brand }}</dt>
        <dd class="min-w-0 text-on-surface">
          <BotText v-if="bot.lastBrand !== null" :text="bot.lastBrand" />
          <template v-else>{{ labels.none }}</template>
        </dd>
        <dt class="text-on-surface-variant">{{ labels.usernames }}</dt>
        <dd class="flex min-w-0 flex-wrap gap-x-2 text-on-surface">
          <template v-if="bot.usernames.length === 0">{{ labels.none }}</template>
          <BotText v-for="name in bot.usernames" v-else :key="name" :text="name" />
        </dd>
      </dl>
    </li>
  </ul>
</template>
