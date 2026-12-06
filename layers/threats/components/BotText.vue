<script setup lang="ts">
import { computed } from 'vue'
import { displayText } from '../utils/displayText'

/**
 * The one place a value a bot sent is rendered. Interpolation only: the text is
 * escaped, never parsed as markup and never turned into a link. Control and
 * bidirectional characters are shown in visible form, and long values wrap
 * inside their container.
 *
 * An empty string is a value the bot sent, so it is not shown as a gap: with an
 * `emptyLabel` the label is shown instead, styled apart from a name. A null or
 * missing value shows nothing.
 */
const props = defineProps<{
  text: string | null | undefined
  emptyLabel?: string
}>()

const shown = computed(() => (typeof props.text === 'string' && props.text !== ''
  ? displayText(props.text)
  : null))
const showEmpty = computed(() => props.text === '' && props.emptyLabel !== undefined)
</script>

<template>
  <span v-if="shown !== null" class="min-w-0 break-words">{{ shown }}</span>
  <span v-else-if="showEmpty" class="min-w-0 italic text-on-surface-variant">{{ emptyLabel }}</span>
</template>
