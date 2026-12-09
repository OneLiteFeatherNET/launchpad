<script setup lang="ts">
import { computed } from 'vue'

/** Totals as tiles. A null value is shown as "not available", never as a zero. */
const props = defineProps<{
  /** note: an optional line under the value, such as the age of a current count. */
  tiles: Array<{ key: string, label: string, value: number | null, note?: string }>
  locale: string
  notAvailable: string
}>()

const numbers = computed(() => new Intl.NumberFormat(props.locale))
</script>

<template>
  <ul class="grid grid-cols-2 gap-3 md:grid-cols-4">
    <li
      v-for="tile in tiles"
      :key="tile.key"
      class="flex flex-col gap-1 rounded-large bg-surface-container-low p-4"
    >
      <p class="text-label-large text-on-surface-variant">{{ tile.label }}</p>
      <p v-if="tile.value === null" class="text-body-large text-on-surface-variant">
        {{ notAvailable }}
      </p>
      <p v-else class="text-headline-small tabular-nums text-on-surface">
        {{ numbers.format(tile.value) }}
      </p>
      <p v-if="tile.note && tile.value !== null" class="text-label-medium text-on-surface-variant">
        {{ tile.note }}
      </p>
    </li>
  </ul>
</template>
