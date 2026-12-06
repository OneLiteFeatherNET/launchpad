<script setup lang="ts">
/**
 * How the rows are kept current: "Live" while the stream is connected, and a
 * notice while they are polled. Nothing is shown when neither applies.
 */
defineProps<{
  live: boolean
  polling: boolean
  labels: { live: string, polling: string }
}>()
</script>

<template>
  <p
    v-if="live"
    role="status"
    class="inline-flex items-center gap-2 rounded-full bg-tertiary px-3 py-1
      text-label-large text-on-tertiary"
  >
    <span class="size-2 rounded-full bg-primary" aria-hidden="true" />
    {{ labels.live }}
  </p>
  <p v-else-if="polling" class="text-body-medium text-on-surface-variant">
    {{ labels.polling }}
  </p>
</template>
