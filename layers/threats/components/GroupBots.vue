<script setup lang="ts">
import { computed } from 'vue'
import M3Button from '../../base/components/M3Button.vue'
import type { BotStage, BotSummary } from '../types'
import type { ExpansionState } from '../utils/expansionState'
import { groupShowAllPath } from '../utils/groupLinks'
import { relativeTime } from '../utils/relativeTime'
import { GROUP_BOTS_SIZE, botDetailPath } from '../utils/urls'
import type { GroupLabels } from '../utils/viewLabels'
import BotText from './BotText.vue'

/**
 * The bots of one group, shown under its row: at most twenty, each as a
 * two-line item. The unavailable state offers a retry. "Show all" leads to the
 * bot list filtered to the group; the link is built only by groupShowAllPath.
 */
const props = defineProps<{
  expansion: ExpansionState
  by: 'asn' | 'country'
  groupKey: string
  locale: string
  now: number
  stageLabels: Record<BotStage, string>
  labels: GroupLabels
}>()

const emit = defineEmits<{ retry: [] }>()

const bots = computed<BotSummary[]>(() => props.expansion.bots.slice(0, GROUP_BOTS_SIZE))

const lastSeen = (bot: BotSummary) => relativeTime(
  bot.lastSeen,
  props.now,
  props.locale,
  props.labels.justNow,
)
</script>

<template>
  <div class="flex flex-col gap-3">
    <template v-if="groupKey === 'unknown'">
      <p class="text-body-medium text-on-surface-variant">{{ labels.unknownNote }}</p>
      <div>
        <M3Button variant="text" :href="groupShowAllPath(locale, by, groupKey)">
          {{ labels.showAll }}
        </M3Button>
      </div>
    </template>
    <p
      v-else-if="expansion.status === 'loading'"
      role="status"
      class="text-body-medium text-on-surface-variant"
    >
      {{ labels.loading }}
    </p>
    <div
      v-else-if="expansion.status === 'unavailable'"
      class="flex flex-wrap items-center gap-3"
    >
      <p class="text-body-medium text-on-surface-variant">{{ labels.unavailable }}</p>
      <M3Button v-if="expansion.canRetry" variant="tonal" @click="emit('retry')">
        {{ labels.retry }}
      </M3Button>
    </div>
    <template v-else-if="expansion.status === 'ready'">
      <p v-if="bots.length === 0" class="text-body-medium text-on-surface-variant">
        {{ labels.noBots }}
      </p>
      <ul v-else class="flex flex-col divide-y divide-outline-variant">
        <li v-for="bot in bots" :key="bot.ip" class="flex flex-col gap-1 py-2">
          <div class="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <a
              :href="botDetailPath(locale, bot.ip) ?? undefined"
              class="min-w-0 break-all font-mono text-body-large text-primary
                underline underline-offset-2"
            >{{ bot.ip }}</a>
            <time :datetime="bot.lastSeen" class="text-label-large text-on-surface-variant">
              {{ lastSeen(bot) }}
            </time>
          </div>
          <div class="flex min-w-0 flex-wrap gap-x-3 gap-y-1 text-body-medium text-on-surface">
            <BotText v-if="bot.asOrg !== null" :text="bot.asOrg" />
            <span v-else>{{ labels.none }}</span>
            <span>{{ bot.maxStage ? stageLabels[bot.maxStage] : labels.none }}</span>
            <span class="tabular-nums">{{ labels.sessions }}: {{ bot.sessions }}</span>
          </div>
        </li>
      </ul>
      <div>
        <M3Button variant="text" :href="groupShowAllPath(locale, by, groupKey)">
          {{ labels.showAll }}
        </M3Button>
      </div>
    </template>
  </div>
</template>
