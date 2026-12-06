<script setup lang="ts">
/**
 * The one query field of the bot list and the overview feed. The text is the
 * page's state; the field only reports what the visitor types.
 */
defineProps<{
  modelValue: string
  label: string
  help: string
}>()

const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

const FIELD = 'rounded-small border border-outline bg-surface px-3 py-2 text-body-large text-on-surface'
const LABEL = 'text-label-large text-on-surface-variant'
</script>

<template>
  <div class="flex flex-col gap-1 sm:col-span-2 lg:col-span-4">
    <label for="threat-bot-search" :class="LABEL">{{ label }}</label>
    <input
      id="threat-bot-search"
      type="search"
      maxlength="256"
      autocomplete="off"
      aria-describedby="threat-bot-search-help"
      :value="modelValue"
      :class="FIELD"
      @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
    >
    <p id="threat-bot-search-help" class="text-body-small text-on-surface-variant">{{ help }}</p>
  </div>
</template>
