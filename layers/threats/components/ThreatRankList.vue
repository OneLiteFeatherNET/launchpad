<script setup lang="ts">
import { computed } from 'vue'
import type { ThreatEntry } from '../types'
import { rankBars } from '../utils/rankBars'
import BotText from './BotText.vue'

/**
 * A ranking as a list with bars. `botText` is set for values a bot sent (brands,
 * commands, protocol versions, payload kinds); those go through BotText. The
 * catch-all entry is always shown with `otherLabel`.
 */
const props = defineProps<{
  title: string
  entries: ThreatEntry[]
  botText: boolean
  otherLabel: string
  emptyLabel: string
  locale?: string
}>()

const bars = computed(() => rankBars(props.entries))
const numbers = computed(() => new Intl.NumberFormat(props.locale))
</script>

<template>
  <section class="flex flex-col gap-3">
    <h3 class="text-title-medium text-on-surface">{{ title }}</h3>
    <p
      v-if="bars.length === 0"
      class="text-body-medium text-on-surface-variant"
    >{{ emptyLabel }}</p>
    <ol v-else class="flex flex-col gap-3">
      <li
        v-for="bar in bars"
        :key="bar.key"
        class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1"
      >
        <span class="min-w-0 text-body-medium text-on-surface">
          <template v-if="bar.key === 'other'">{{ otherLabel }}</template>
          <BotText v-else-if="botText" :text="bar.key" />
          <template v-else>{{ bar.key }}</template>
        </span>
        <span class="text-label-large tabular-nums text-on-surface-variant">
          {{ numbers.format(bar.count) }}
        </span>
        <span
          class="col-span-2 block h-2 overflow-hidden rounded-full
            bg-surface-container-highest"
          aria-hidden="true"
        >
          <span
            class="block h-full rounded-full bg-primary"
            :style="{ width: `${bar.percent}%` }"
          />
        </span>
      </li>
    </ol>
  </section>
</template>
