<script setup lang="ts">
import { computed } from 'vue'
import { displayText } from '../utils/displayText'

/**
 * The one place a value a bot sent is rendered. Interpolation only: the text is
 * escaped, never parsed as markup and never turned into a link. Control and
 * bidirectional characters are shown in visible form, and long values wrap
 * inside their container.
 */
const props = defineProps<{
  text: string | null | undefined
}>()

const shown = computed(() => (typeof props.text === 'string' ? displayText(props.text) : null))
</script>

<template>
  <span v-if="shown !== null" class="min-w-0 break-words">{{ shown }}</span>
</template>
