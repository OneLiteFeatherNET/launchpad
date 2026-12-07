<script setup lang="ts">
import { computed, defineAsyncComponent, onBeforeUnmount, onMounted, ref } from 'vue'
import type { ThreatEntry } from '../types'
import type { GlobeArc, GlobeTarget } from '../utils/globeArcs'
import type { GlobeMapState } from '../utils/globeState'
import { globeRenderMode } from '../utils/globeFallback'
import ThreatStatus from './ThreatStatus.vue'

/**
 * The globe section: heading, caption, the globe (or its list fallback), the text
 * summary and the credit slot. The canvas, and with it the drawing code, is
 * requested only when the section comes within 200 pixels of the viewport.
 * The summary is null until the figures are loaded in the browser, so the cached
 * HTML never carries a figure.
 */
const GlobeCanvas = defineAsyncComponent(() => import('./GlobeCanvas.client.vue'))

defineProps<{
  state: GlobeMapState
  arcs: GlobeArc[]
  target: GlobeTarget
  labels: {
    title: string
    caption: string
    empty: string
    unavailable: string
    retry: string
    canvas: string
    noscript: string
    listTitle: string
    none: string
  }
  summary: string | null
  countries: ThreatEntry[]
}>()

const emit = defineEmits<{ retry: [] }>()

const section = ref<HTMLElement | null>(null)
const loadRequested = ref(false)
const canvasMissing = ref(false)
const reducedMotion = ref(false)
const renderMode = computed(() => globeRenderMode({ canvas: !canvasMissing.value }))
let observer: IntersectionObserver | null = null
let motionQuery: MediaQueryList | null = null

const onMotionChange = () => { reducedMotion.value = motionQuery?.matches ?? false }

onMounted(() => {
  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  onMotionChange()
  motionQuery.addEventListener('change', onMotionChange)
  if (typeof IntersectionObserver === 'undefined' || !section.value) {
    loadRequested.value = true
    return
  }
  observer = new IntersectionObserver((entries) => {
    if (!entries.some(entry => entry.isIntersecting)) return
    loadRequested.value = true
    observer?.disconnect()
    observer = null
  }, { rootMargin: '200px 0px' })
  observer.observe(section.value)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  motionQuery?.removeEventListener('change', onMotionChange)
})
</script>

<template>
  <section ref="section" class="flex flex-col gap-4" aria-labelledby="threat-globe-title">
    <h2 id="threat-globe-title" class="text-title-large text-on-surface">{{ labels.title }}</h2>
    <p class="text-body-medium text-on-surface-variant">{{ labels.caption }}</p>

    <ThreatStatus
      v-if="state === 'unavailable'"
      kind="unavailable"
      :text="labels.unavailable"
      :retry-label="labels.retry"
      @retry="emit('retry')"
    />
    <template v-else>
      <div
        v-if="renderMode === 'canvas'"
        data-globe-host
        aria-hidden="true"
        class="relative aspect-square w-full max-w-[560px] self-center overflow-hidden"
      >
        <noscript>{{ labels.noscript }}</noscript>
        <GlobeCanvas
          v-if="loadRequested"
          :arcs="arcs"
          :target="target"
          :reduced-motion="reducedMotion"
          @fallback="canvasMissing = true"
        />
      </div>
      <div v-else class="flex flex-col gap-2 rounded-large bg-surface-container-low p-6">
        <p class="text-body-medium text-on-surface-variant">{{ labels.canvas }}</p>
        <h3 class="text-title-small text-on-surface">{{ labels.listTitle }}</h3>
        <ol v-if="countries.length > 0" class="list-decimal ps-6 text-body-medium text-on-surface">
          <li v-for="entry in countries" :key="entry.key">{{ entry.key }}: {{ entry.count }}</li>
        </ol>
        <p v-else class="text-body-medium text-on-surface-variant">{{ labels.none }}</p>
      </div>
      <p v-if="state === 'empty'" class="text-body-medium text-on-surface-variant">
        {{ labels.empty }}
      </p>
    </template>

    <p v-if="summary !== null" class="text-body-medium text-on-surface">{{ summary }}</p>
    <slot name="credit" />
  </section>
</template>
