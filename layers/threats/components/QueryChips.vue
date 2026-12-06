<script setup lang="ts">
import M3Chip from '../../base/components/M3Chip.vue'
import type { QueryToken } from '../utils/parseQuery'

/** One removable chip per valid token. Removing a chip reports its token. */
defineProps<{
  tokens: readonly QueryToken[]
  removeLabel: string
}>()

const emit = defineEmits<{ remove: [token: QueryToken] }>()
</script>

<template>
  <ul v-if="tokens.length > 0" class="flex flex-wrap gap-2">
    <li v-for="token in tokens" :key="token.start">
      <M3Chip
        kind="assist"
        :label="token.raw"
        :aria-label="`${removeLabel}: ${token.raw}`"
        @click="emit('remove', token)"
      />
    </li>
  </ul>
</template>
