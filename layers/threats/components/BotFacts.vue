<script setup lang="ts">
import type { BotDetail, BotStage } from '../types'
import { relativeTime } from '../utils/relativeTime'
import BotText from './BotText.vue'

/** The facts of one bot: when it was last seen, where it is, and what it sent. */
const props = defineProps<{
  bot: BotDetail
  locale: string
  now: number
  stageLabels: Record<BotStage, string>
  labels: {
    lastSeen: string
    firstSeen: string
    asOrg: string
    country: string
    sessions: string
    stage: string
    brand: string
    usernames: string
    justNow: string
    none: string
  }
}>()

const absolute = (value: string) => formatInstant(value, props.locale, {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})
</script>

<template>
  <dl class="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-3 text-body-medium">
    <dt class="text-on-surface-variant">{{ labels.lastSeen }}</dt>
    <dd class="flex flex-wrap gap-x-3 text-on-surface">
      <time :datetime="bot.lastSeen">
        {{ relativeTime(bot.lastSeen, now, locale, labels.justNow) }}
      </time>
      <span class="text-on-surface-variant">{{ absolute(bot.lastSeen) }}</span>
    </dd>
    <dt class="text-on-surface-variant">{{ labels.firstSeen }}</dt>
    <dd class="text-on-surface">
      <time :datetime="bot.firstSeen">{{ absolute(bot.firstSeen) }}</time>
    </dd>
    <dt class="text-on-surface-variant">{{ labels.asOrg }}</dt>
    <dd class="min-w-0 break-words text-on-surface">{{ bot.asOrg ?? labels.none }}</dd>
    <dt class="text-on-surface-variant">{{ labels.country }}</dt>
    <dd class="text-on-surface">{{ bot.country ?? labels.none }}</dd>
    <dt class="text-on-surface-variant">{{ labels.sessions }}</dt>
    <dd class="tabular-nums text-on-surface">{{ bot.sessions }}</dd>
    <dt class="text-on-surface-variant">{{ labels.stage }}</dt>
    <dd class="text-on-surface">{{ bot.maxStage ? stageLabels[bot.maxStage] : labels.none }}</dd>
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
</template>
