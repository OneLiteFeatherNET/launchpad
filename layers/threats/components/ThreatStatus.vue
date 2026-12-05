<script setup lang="ts">
/**
 * The loading, empty, unavailable and not-found states. Each says in plain words
 * what is the case. A failed request is never shown as a zero.
 */
defineProps<{
  kind: 'loading' | 'empty' | 'unavailable' | 'not-found'
  text: string
  retryLabel?: string
  actionLabel?: string
  actionTo?: string
}>()

const emit = defineEmits<{ retry: [] }>()
</script>

<template>
  <div
    v-if="kind === 'loading'"
    role="status"
    class="flex items-center gap-3 rounded-large bg-surface-container-low p-6
      text-body-large text-on-surface-variant"
  >
    <span class="size-4 animate-pulse rounded-full bg-primary" aria-hidden="true" />
    <p>{{ text }}</p>
  </div>
  <div
    v-else
    class="flex flex-col items-start gap-3 rounded-large bg-surface-container-low p-6"
  >
    <p class="text-body-large text-on-surface">{{ text }}</p>
    <M3Button
      v-if="kind === 'unavailable' && retryLabel"
      variant="tonal"
      @click="emit('retry')"
    >
      {{ retryLabel }}
    </M3Button>
    <a
      v-if="actionTo && actionLabel"
      :href="actionTo"
      class="text-label-large text-primary underline underline-offset-2"
    >
      {{ actionLabel }}
    </a>
  </div>
</template>
