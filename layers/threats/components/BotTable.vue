<script setup lang="ts">
import { computed } from 'vue'
import type { BotStage, BotSummary } from '../types'
import type { BotTableLabels } from '../utils/viewLabels'
import { relativeTime } from '../utils/relativeTime'
import { DEFAULT_SORT_STATE, type SortHeader, type SortState } from '../utils/sortHeaders'
import { botDetailPath } from '../utils/urls'
import BotSortHeader from './BotSortHeader.vue'
import BotText from './BotText.vue'

/**
 * The bot list: one row per source address. A wide screen gets a table; a
 * narrow one gets a list of two-line items. Both are built from the same row
 * model, so they show the same bots in the same order. A username or a client
 * brand is bot text, so it goes through BotText; an empty username is shown
 * with the empty-name label.
 */
const props = withDefaults(defineProps<{
  bots: BotSummary[]
  locale: string
  now: number
  stageLabels: Record<BotStage, string>
  sort?: SortState
  /** False for a fixed order, such as the overview feed: the headers are plain text. */
  sortable?: boolean
  labels: BotTableLabels
}>(), {
  sort: () => DEFAULT_SORT_STATE,
  sortable: true,
})

const emit = defineEmits<{ sort: [header: SortHeader] }>()

interface BotRow {
  bot: BotSummary
  stage: string
  firstSeen: string
  lastSeen: string
}

const rows = computed<BotRow[]>(() => props.bots.map(bot => ({
  bot,
  stage: bot.maxStage ? props.stageLabels[bot.maxStage] : props.labels.none,
  firstSeen: relativeTime(bot.firstSeen, props.now, props.locale, props.labels.justNow),
  lastSeen: relativeTime(bot.lastSeen, props.now, props.locale, props.labels.justNow),
})))

const columns = computed<Array<{ label: string, sort?: SortHeader }>>(() => [
  { label: props.labels.ip },
  { label: props.labels.stage },
  { label: props.labels.brand },
  { label: props.labels.sessions, sort: 'sessions' },
  { label: props.labels.firstSeen, sort: 'firstSeen' },
  { label: props.labels.lastSeen, sort: 'lastSeen' },
])
</script>

<template>
  <div>
    <div class="hidden md:block">
      <table class="w-full border-collapse text-left text-body-medium">
        <thead>
          <tr class="border-b border-outline-variant">
            <template v-for="column in columns" :key="column.label">
              <BotSortHeader
                v-if="column.sort && sortable"
                :header="column.sort"
                :label="column.label"
                :state="sort"
                @activate="emit('sort', $event)"
              />
              <th v-else scope="col" class="py-3 pr-4 font-medium text-on-surface-variant">
                {{ column.label }}
              </th>
            </template>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="row in rows"
            :key="row.bot.ip"
            class="border-b border-outline-variant align-top"
          >
            <td class="py-3 pr-4">
              <a
                :href="botDetailPath(locale, row.bot.ip) ?? undefined"
                class="break-all font-mono text-title-small text-primary
                  underline underline-offset-2"
              >
                {{ row.bot.ip }}<span class="sr-only"> ({{ labels.open }})</span>
              </a>
              <div class="mt-1 flex flex-wrap gap-x-2 gap-y-1 text-on-surface-variant">
                <BotText v-if="row.bot.asOrg !== null" :text="row.bot.asOrg" />
                <span v-else>{{ labels.none }}</span>
                <span>{{ row.bot.country ?? labels.none }}</span>
              </div>
              <p
                class="mt-1 flex min-w-0 flex-wrap gap-x-2 text-body-small text-on-surface-variant"
              >
                <span>{{ labels.loginsAs }}:</span>
                <span v-if="row.bot.usernames.length === 0">{{ labels.none }}</span>
                <BotText
                  v-for="(name, index) in row.bot.usernames"
                  :key="index"
                  :text="name"
                  :empty-label="labels.emptyName"
                />
              </p>
            </td>
            <td class="py-3 pr-4 text-on-surface">{{ row.stage }}</td>
            <td class="py-3 pr-4 text-on-surface">
              <BotText v-if="row.bot.lastBrand !== null" :text="row.bot.lastBrand" />
              <span v-else>{{ labels.none }}</span>
            </td>
            <td class="py-3 pr-4 tabular-nums text-on-surface">{{ row.bot.sessions }}</td>
            <td class="py-3 pr-4">
              <time :datetime="row.bot.firstSeen" class="text-on-surface-variant">
                {{ row.firstSeen }}
              </time>
            </td>
            <td class="py-3 pr-4">
              <time :datetime="row.bot.lastSeen" class="text-on-surface-variant">
                {{ row.lastSeen }}
              </time>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <ul class="flex flex-col divide-y divide-outline-variant md:hidden">
      <li v-for="row in rows" :key="row.bot.ip" class="flex flex-col gap-2 py-4">
        <div class="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <a
            :href="botDetailPath(locale, row.bot.ip) ?? undefined"
            class="min-w-0 break-all font-mono text-title-small text-primary
              underline underline-offset-2"
          >
            {{ row.bot.ip }}<span class="sr-only"> ({{ labels.open }})</span>
          </a>
          <time :datetime="row.bot.lastSeen" class="text-label-large text-on-surface-variant">
            {{ row.lastSeen }}
          </time>
        </div>
        <div class="flex min-w-0 flex-wrap gap-x-3 gap-y-1 text-body-medium text-on-surface">
          <BotText v-if="row.bot.asOrg !== null" :text="row.bot.asOrg" />
          <span v-else>{{ labels.none }}</span>
          <span>{{ row.bot.country ?? labels.none }}</span>
          <span>{{ labels.stage }}: {{ row.stage }}</span>
          <span class="tabular-nums">{{ labels.sessions }}: {{ row.bot.sessions }}</span>
          <span class="flex min-w-0 flex-wrap gap-x-2 text-body-small">
            <span>{{ labels.loginsAs }}:</span>
            <span v-if="row.bot.usernames.length === 0">{{ labels.none }}</span>
            <BotText
              v-for="(name, index) in row.bot.usernames"
              :key="index"
              :text="name"
              :empty-label="labels.emptyName"
            />
          </span>
        </div>
      </li>
    </ul>
  </div>
</template>
