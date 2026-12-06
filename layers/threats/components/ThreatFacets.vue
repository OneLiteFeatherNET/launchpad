<script setup lang="ts">
import M3Button from '../../base/components/M3Button.vue'
import type { FacetBy, FacetSection } from '../utils/facets'
import type { FacetLabels } from '../utils/viewLabels'
import BotText from './BotText.vue'

/**
 * The facets of the overview and the bot list: the top countries, networks and
 * versions and the stages. A row with a token emits it, and the page adds it to
 * the query. A row without a token is disabled. Labels come from the page.
 */
defineProps<{
  sections: FacetSection[]
  labels: FacetLabels
}>()

const emit = defineEmits<{
  select: [token: string]
  retry: [by: FacetBy]
}>()

function choose(token: string | null) {
  if (token !== null) emit('select', token)
}
</script>

<template>
  <section class="flex flex-col gap-4" aria-labelledby="threat-facets">
    <h2 id="threat-facets" class="text-title-large text-on-surface">{{ labels.title }}</h2>
    <p class="text-body-medium text-on-surface-variant">{{ labels.description }}</p>
    <div class="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
      <section v-for="section in sections" :key="section.by" class="flex min-w-0 flex-col gap-2">
        <h3 class="text-title-small text-on-surface">{{ section.title }}</h3>
        <p
          v-if="section.state === 'loading'"
          role="status"
          class="text-body-medium text-on-surface-variant"
        >
          {{ labels.loading }}
        </p>
        <div v-else-if="section.state === 'unavailable'" class="flex flex-wrap items-center gap-2">
          <p class="text-body-medium text-on-surface-variant">{{ labels.unavailable }}</p>
          <M3Button
            v-if="section.by !== 'stage'"
            variant="tonal"
            @click="emit('retry', section.by)"
          >
            {{ labels.retry }}
          </M3Button>
        </div>
        <p v-else-if="section.rows.length === 0" class="text-body-medium text-on-surface-variant">
          {{ labels.empty }}
        </p>
        <ul v-else class="flex flex-col gap-1">
          <li v-for="row in section.rows" :key="row.key">
            <M3Button
              variant="text"
              class="w-full min-w-0 !h-auto whitespace-normal py-2 !justify-between text-left"
              :disabled="row.token === null"
              @click="choose(row.token)"
            >
              <span class="flex min-w-0 flex-col items-start text-left">
                <span class="min-w-0 whitespace-normal break-words font-mono">{{ row.title }}</span>
                <BotText v-if="row.detail !== null" :text="row.detail" class="text-body-small" />
              </span>
              <span
                v-if="row.bots !== null"
                class="tabular-nums text-label-large text-on-surface-variant"
              >
                {{ row.bots }}
              </span>
            </M3Button>
          </li>
        </ul>
      </section>
    </div>
  </section>
</template>
