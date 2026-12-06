<script setup lang="ts">
import { computed } from 'vue'
import { ariaSortOf, type SortHeader, type SortState } from '../utils/sortHeaders'

/**
 * A sortable column header of the bot table. The button sits inside the header
 * cell; the cell carries `aria-sort`, and the arrow is decoration only.
 */
const props = defineProps<{
  header: SortHeader
  label: string
  state: SortState
}>()

const emit = defineEmits<{ activate: [header: SortHeader] }>()

const direction = computed(() => ariaSortOf(props.state, props.header))
const arrow = computed(() => {
  if (direction.value === 'ascending') return '▲'
  if (direction.value === 'descending') return '▼'
  return ''
})
</script>

<template>
  <th scope="col" class="py-3 pr-4 text-left font-medium" :aria-sort="direction">
    <button
      type="button"
      class="inline-flex items-center gap-1 text-left text-label-large
        text-on-surface-variant hover:text-on-surface"
      @click="emit('activate', header)"
    >
      {{ label }}
      <span aria-hidden="true" class="tabular-nums">{{ arrow }}</span>
    </button>
  </th>
</template>
