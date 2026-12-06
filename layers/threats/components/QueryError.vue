<script setup lang="ts">
import type { QueryErrorReason, QueryError as ParseError } from '../utils/parseQuery'

/** Inline errors for tokens that were not sent. The text is interpolated, never HTML. */
defineProps<{
  errors: readonly ParseError[]
  labels: Record<QueryErrorReason, string>
}>()
</script>

<template>
  <ul v-if="errors.length > 0" class="flex flex-col gap-1">
    <li v-for="error in errors" :key="error.start" class="text-body-medium text-error">
      {{ labels[error.reason] }}: {{ error.raw }}
    </li>
  </ul>
</template>
