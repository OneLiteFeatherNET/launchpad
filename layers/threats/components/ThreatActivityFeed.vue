<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import type { BotStage, BotSummary } from '../types'
import type { BotListQuery } from '../utils/botListController'
import type { BotFilterLabels, BotTableLabels } from '../utils/viewLabels'
import BotFilters from './BotFilters.vue'
import BotTable from './BotTable.vue'

/**
 * The newest sessions across all bots: one row per address, in the order of the
 * feed (last seen, newest first). The filters are the bot list's own; the sort
 * is fixed, and there is no pagination. The page owns the filter state.
 */
const props = defineProps<{
  items: BotSummary[]
  locale: string
  filters: BotListQuery
  filterLabels: BotFilterLabels
  tableLabels: BotTableLabels
  stageLabels: Record<BotStage, string>
}>()

const emit = defineEmits<{ 'update:filters': [value: BotListQuery] }>()

const now = ref(0)
onMounted(() => { now.value = Date.now() })
watch(() => props.items, () => { now.value = Date.now() })
</script>

<template>
  <div class="flex flex-col gap-6">
    <BotFilters
      :model-value="filters"
      :labels="filterLabels"
      :with-sort="false"
      @update:model-value="emit('update:filters', $event)"
    />
    <BotTable
      :bots="items"
      :locale="locale"
      :now="now"
      :stage-labels="stageLabels"
      :labels="tableLabels"
      :sortable="false"
    />
  </div>
</template>
