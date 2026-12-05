<script setup lang="ts">
import M3Chip from '../../base/components/M3Chip.vue'
import type { GroupToggleLabels } from '../utils/viewLabels'

/**
 * Chooses how the groups are keyed: by AS or by country. Each option is a
 * filter chip that reports its state through aria-pressed. Enter and Space
 * select the option, as a click does; selecting it again changes nothing.
 */
type Axis = 'asn' | 'country'

defineProps<{
  modelValue: Axis
  labels: GroupToggleLabels
}>()

const emit = defineEmits<{ 'update:modelValue': [value: Axis] }>()

const OPTIONS: readonly Axis[] = ['asn', 'country']

function onKeydown(event: KeyboardEvent, option: Axis) {
  if (event.key !== 'Enter' && event.key !== ' ') return
  event.preventDefault()
  emit('update:modelValue', option)
}

function onKeyup(event: KeyboardEvent) {
  if (event.key === ' ') event.preventDefault()
}
</script>

<template>
  <div class="flex flex-wrap items-center gap-2" role="group" :aria-label="labels.label">
    <M3Chip
      v-for="option in OPTIONS"
      :key="option"
      kind="filter"
      :selected="modelValue === option"
      :label="labels[option]"
      @click="emit('update:modelValue', option)"
      @keydown="onKeydown($event, option)"
      @keyup="onKeyup"
    />
  </div>
</template>
