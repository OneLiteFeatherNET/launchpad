<script setup lang="ts">
import type { ActivityItem, BotStage } from '../types'
import { botDetailPath } from '../utils/urls'

const timeOptions = { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' } as const

/**
 * The newest sessions across all bots. Each entry links to its bot. The
 * address is the one the honeypot saw, so it is shown as an address, not as bot text.
 */
defineProps<{
  items: ActivityItem[]
  locale: string
  stageLabels: Record<BotStage, string>
  noneLabel: string
}>()
</script>

<template>
  <ol class="flex flex-col divide-y divide-outline-variant">
    <li
      v-for="item in items"
      :key="item.sessionId"
      class="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 py-3 text-body-medium"
    >
      <time
        :datetime="item.startedAt"
        class="text-label-large tabular-nums text-on-surface-variant"
      >
        {{ formatInstant(item.startedAt, locale, timeOptions) }}
      </time>
      <span class="min-w-0 break-all text-on-surface">
        <a
          :href="botDetailPath(locale, item.ip) ?? undefined"
          class="font-mono text-primary underline underline-offset-2"
        >{{ item.ip }}</a>
      </span>
      <span class="text-on-surface-variant">{{ item.country ?? noneLabel }}</span>
      <span class="text-on-surface-variant">
        {{ item.stage ? stageLabels[item.stage] : noneLabel }}
      </span>
    </li>
  </ol>
</template>
