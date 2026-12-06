<script setup lang="ts">
import { computed } from 'vue'
import { useThreatQuery } from '../composables/useThreatQuery'
import type { BotListQuery } from '../utils/botListController'
import type { QueryToken } from '../utils/parseQuery'
import type { BotFilterLabels } from '../utils/viewLabels'
import { appendQueryToken } from '../utils/facets'
import { BOT_SORTS, BOT_STAGES } from '../utils/contract'
import QueryChips from './QueryChips.vue'
import QueryError from './QueryError.vue'
import QueryField from './QueryField.vue'

/**
 * Query, stage, country and sort of the bot list. The page owns the state; this
 * component only reports the new query. The query field delegates its text to
 * the query composable, which turns it into the same tokens the chips show.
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

const query = useThreatQuery()
const tokens = computed(() => query.parsed.value.tokens)
const errors = computed(() => query.parsed.value.errors)
const showQuery = computed(() => tokens.value.length > 0 || errors.value.length > 0)

function onText(next: string) {
  patch(query.setText(next))
}

function onRemove(token: QueryToken) {
  patch(query.removeToken(token))
}

/** Adds a facet token to the query. False, and no change, when the token is not valid. */
function appendToken(token: string): boolean {
  const next = appendQueryToken(query.text.value, token)
  if (next === null) return false
  onText(next)
  return true
}

defineExpose({ appendToken })

function valueOf(event: Event): string {
  return (event.target as HTMLInputElement | HTMLSelectElement).value
}
</script>

<template>
  <form class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" role="search" @submit.prevent>
    <QueryField
      :model-value="query.text.value"
      :label="labels.search"
      :help="labels.query.help"
      @update:model-value="onText"
    />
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
    <div v-if="showQuery" class="flex flex-col gap-3 sm:col-span-2 lg:col-span-4">
      <QueryChips :tokens="tokens" :remove-label="labels.query.remove" @remove="onRemove" />
      <QueryError :errors="errors" :labels="labels.query.errors" />
    </div>
  </form>
</template>
