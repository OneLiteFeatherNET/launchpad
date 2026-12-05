<script setup lang="ts">
import { computed } from 'vue'
import M3Button from '../../base/components/M3Button.vue'
import type { BotStage, GroupItem } from '../types'
import type { ExpansionState } from '../utils/expansionState'
import { relativeTime } from '../utils/relativeTime'
import type { GroupLabels } from '../utils/viewLabels'
import BotText from './BotText.vue'
import GroupBots from './GroupBots.vue'

/**
 * One group of the table: a row with its figures, and a second row that holds
 * the group's bots. The disclosure button opens the second row; it has
 * aria-expanded and aria-controls, and toggles on Enter and on Space.
 */
const props = defineProps<{
  group: GroupItem
  /** Position in the table; names the expansion row, so no key reaches an id. */
  index: number
  by: 'asn' | 'country'
  locale: string
  now: number
  stageLabels: Record<BotStage, string>
  labels: GroupLabels
  expansion: ExpansionState
}>()

const emit = defineEmits<{ toggle: [], retry: [] }>()

const expandId = computed(() => `group-bots-${props.index}`)

const title = computed(() => {
  if (props.group.key === 'unknown') return props.labels.unknown
  return props.by === 'asn' ? `AS ${props.group.key}` : props.group.key
})

const stage = computed(() => (
  props.group.maxStage ? props.stageLabels[props.group.maxStage] : props.labels.none
))
const firstSeen = computed(() => relativeTime(
  props.group.firstSeen,
  props.now,
  props.locale,
  props.labels.justNow,
))
const lastSeen = computed(() => relativeTime(
  props.group.lastSeen,
  props.now,
  props.locale,
  props.labels.justNow,
))

function onKeydown(event: KeyboardEvent) {
  if (event.key !== 'Enter' && event.key !== ' ') return
  event.preventDefault()
  emit('toggle')
}

function onKeyup(event: KeyboardEvent) {
  if (event.key === ' ') event.preventDefault()
}
</script>

<template>
  <tbody class="border-b border-outline-variant">
    <tr class="align-top">
      <th scope="row" class="py-3 pr-4 text-left font-normal">
        <div class="flex flex-col gap-1">
          <span class="font-mono text-title-small text-on-surface">{{ title }}</span>
          <BotText
            v-if="by === 'asn' && group.asOrg !== null"
            :text="group.asOrg"
            class="text-on-surface-variant"
          />
          <M3Button
            variant="text"
            class="self-start"
            :aria-expanded="expansion.open ? 'true' : 'false'"
            :aria-controls="expandId"
            @click="emit('toggle')"
            @keydown="onKeydown"
            @keyup="onKeyup"
          >
            {{ labels.expand }}
          </M3Button>
        </div>
      </th>
      <td class="py-3 pr-4 text-right tabular-nums text-on-surface">{{ group.bots }}</td>
      <td class="hidden py-3 pr-4 text-right tabular-nums text-on-surface md:table-cell">
        {{ group.sessions }}
      </td>
      <td class="hidden py-3 pr-4 md:table-cell">
        <time :datetime="group.firstSeen" class="text-on-surface-variant">{{ firstSeen }}</time>
      </td>
      <td class="hidden py-3 pr-4 md:table-cell">
        <time :datetime="group.lastSeen" class="text-on-surface-variant">{{ lastSeen }}</time>
      </td>
      <td class="py-3 pr-4 text-on-surface">{{ stage }}</td>
    </tr>
    <tr :id="expandId" :hidden="!expansion.open">
      <td colspan="6" class="pb-4 pl-4">
        <GroupBots
          v-if="expansion.open"
          :expansion="expansion"
          :by="by"
          :group-key="group.key"
          :locale="locale"
          :now="now"
          :stage-labels="stageLabels"
          :labels="labels"
          @retry="emit('retry')"
        />
      </td>
    </tr>
  </tbody>
</template>
