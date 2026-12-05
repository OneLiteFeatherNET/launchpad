<script setup lang="ts">
import { computed } from 'vue'
import type { BotStage, GroupItem } from '../types'
import type { ExpansionState } from '../utils/expansionState'
import type { GroupLabels } from '../utils/viewLabels'
import GroupRow from './GroupRow.vue'

/**
 * The groups of one grouping, one row each. A document at the limit of groups
 * is marked truncated, and the note says so. The table shows when the document
 * was made, because the groups are a snapshot, not a live count.
 */
const props = defineProps<{
  groups: GroupItem[]
  by: 'asn' | 'country'
  locale: string
  now: number
  stageLabels: Record<BotStage, string>
  labels: GroupLabels
  /** The expansion of each group, by its key. A missing key is a closed row. */
  expansions: Record<string, ExpansionState>
  truncated: boolean
  generatedAt: string
}>()

const emit = defineEmits<{ toggle: [key: string], retry: [key: string] }>()

const CLOSED: ExpansionState = { open: false, status: 'idle', canRetry: true, bots: [] }

const expansionOf = (key: string): ExpansionState => props.expansions[key] ?? CLOSED

const generated = computed(() => new Intl.DateTimeFormat(props.locale, {
  dateStyle: 'medium',
  timeStyle: 'short',
  hourCycle: 'h23',
  timeZone: 'Europe/Berlin',
}).format(new Date(props.generatedAt)))
</script>

<template>
  <div class="flex flex-col gap-3">
    <p v-if="truncated" class="text-body-medium text-on-surface-variant">{{ labels.truncated }}</p>
    <table class="w-full border-collapse text-left text-body-medium">
      <thead>
        <tr class="border-b border-outline-variant text-label-large text-on-surface-variant">
          <th scope="col" class="py-3 pr-4 font-medium">{{ labels.group }}</th>
          <th scope="col" class="py-3 pr-4 text-right font-medium">{{ labels.bots }}</th>
          <th scope="col" class="hidden py-3 pr-4 text-right font-medium md:table-cell">
            {{ labels.sessions }}
          </th>
          <th scope="col" class="hidden py-3 pr-4 font-medium md:table-cell">
            {{ labels.firstSeen }}
          </th>
          <th scope="col" class="hidden py-3 pr-4 font-medium md:table-cell">
            {{ labels.lastSeen }}
          </th>
          <th scope="col" class="py-3 pr-4 font-medium">{{ labels.stage }}</th>
        </tr>
      </thead>
      <GroupRow
        v-for="(group, index) in groups"
        :key="group.key"
        :group="group"
        :index="index"
        :by="by"
        :locale="locale"
        :now="now"
        :stage-labels="stageLabels"
        :labels="labels"
        :expansion="expansionOf(group.key)"
        @toggle="emit('toggle', group.key)"
        @retry="emit('retry', group.key)"
      />
    </table>
    <p class="text-label-large text-on-surface-variant">
      {{ labels.generatedAt }}
      <time :datetime="generatedAt">{{ generated }}</time>
    </p>
  </div>
</template>
