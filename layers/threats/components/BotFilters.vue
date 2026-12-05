<script setup lang="ts">
import type { BotListQuery } from '../utils/botListController'
import type { BotFilterLabels } from '../utils/viewLabels'
import { BOT_SORTS, BOT_STAGES } from '../utils/contract'

/**
 * Stage, country, search and sort of the bot list. The page owns the state; this
 * component only reports the new query.
 */
const props = withDefaults(defineProps<{
  modelValue: BotListQuery
  labels: BotFilterLabels
  /** False where the order is fixed, such as the overview feed. */
  withSort?: boolean
}>(), { withSort: true })

const emit = defineEmits<{ 'update:modelValue': [value: BotListQuery] }>()

const FIELD = 'rounded-small border border-outline bg-surface px-3 py-2 text-body-large text-on-surface'
const LABEL = 'text-label-large text-on-surface-variant'

function patch(part: Partial<BotListQuery>) {
  emit('update:modelValue', { ...props.modelValue, ...part })
}

function valueOf(event: Event): string {
  return (event.target as HTMLInputElement | HTMLSelectElement).value
}
</script>

<template>
  <form class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" role="search" @submit.prevent>
    <div class="flex flex-col gap-1">
      <label for="threat-bot-search" :class="LABEL">{{ labels.search }}</label>
      <input
        id="threat-bot-search"
        type="search"
        maxlength="64"
        autocomplete="off"
        :value="modelValue.q"
        :class="FIELD"
        @input="patch({ q: valueOf($event) })"
      >
    </div>
    <div class="flex flex-col gap-1">
      <label for="threat-bot-stage" :class="LABEL">{{ labels.stage }}</label>
      <select
        id="threat-bot-stage"
        :value="modelValue.stage"
        :class="FIELD"
        @change="patch({ stage: valueOf($event) as BotListQuery['stage'] })"
      >
        <option value="">{{ labels.anyStage }}</option>
        <option v-for="stage in BOT_STAGES" :key="stage" :value="stage">
          {{ labels.stageNames[stage] }}
        </option>
      </select>
    </div>
    <div class="flex flex-col gap-1">
      <label for="threat-bot-country" :class="LABEL">{{ labels.country }}</label>
      <input
        id="threat-bot-country"
        type="text"
        maxlength="2"
        autocomplete="off"
        :value="modelValue.country"
        :class="[FIELD, 'uppercase']"
        @input="patch({ country: valueOf($event) })"
      >
    </div>
    <div v-if="withSort" class="flex flex-col gap-1">
      <label for="threat-bot-sort" :class="LABEL">{{ labels.sort }}</label>
      <select
        id="threat-bot-sort"
        :value="modelValue.sort"
        :class="FIELD"
        @change="patch({ sort: valueOf($event) as BotListQuery['sort'] })"
      >
        <option v-for="sort in BOT_SORTS" :key="sort" :value="sort">
          {{ labels.sortNames[sort] }}
        </option>
      </select>
    </div>
  </form>
</template>
