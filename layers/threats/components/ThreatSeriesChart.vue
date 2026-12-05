<script setup lang="ts">
import { computed } from 'vue'
import type { ThreatSeriesPoint } from '../types'
import { seriesPath } from '../utils/seriesPath'

/**
 * Status pings and login attempts over time, as inline SVG. The chart is an
 * image with a label, and the same values sit in a visually hidden table.
 */
const props = defineProps<{
  points: ThreatSeriesPoint[]
  locale: string
  labels: {
    title: string
    statusPings: string
    logins: string
    time: string
    timeZoneNote: string
  }
}>()

const WIDTH = 320
const HEIGHT = 120

const shared = computed(() => Math.max(0, ...props.points.flatMap(p => [p.statusPings, p.logins])))
const box = computed(() => ({ width: WIDTH, height: HEIGHT, max: shared.value }))
const pings = computed(() => seriesPath(props.points.map(p => p.statusPings), box.value))
const logins = computed(() => seriesPath(props.points.map(p => p.logins), box.value))
const numbers = computed(() => new Intl.NumberFormat(props.locale))

const timeOptions = {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
} as const
const when = (value: string) => formatInstant(value, props.locale, timeOptions)
</script>

<template>
  <figure class="flex flex-col gap-2">
    <svg
      :viewBox="`0 0 ${WIDTH} ${HEIGHT}`"
      role="img"
      :aria-label="labels.title"
      class="h-40 w-full overflow-visible"
      preserveAspectRatio="none"
    >
      <line x1="0" :y1="HEIGHT" :x2="WIDTH" :y2="HEIGHT" class="stroke-outline-variant" />
      <path
        :d="pings.d"
        fill="none"
        stroke-width="2"
        class="stroke-primary"
        vector-effect="non-scaling-stroke"
      />
      <path
        :d="logins.d"
        fill="none"
        stroke-width="2"
        class="stroke-tertiary"
        vector-effect="non-scaling-stroke"
      />
    </svg>
    <figcaption
      class="flex flex-wrap items-center gap-x-4 gap-y-1 text-label-medium
        text-on-surface-variant"
    >
      <span class="inline-flex items-center gap-1">
        <span class="size-2 rounded-full bg-primary" aria-hidden="true" />
        {{ labels.statusPings }}
      </span>
      <span class="inline-flex items-center gap-1">
        <span class="size-2 rounded-full bg-tertiary" aria-hidden="true" />
        {{ labels.logins }}
      </span>
      <span>{{ labels.timeZoneNote }}</span>
    </figcaption>
    <table class="sr-only">
      <caption>{{ labels.title }}</caption>
      <thead>
        <tr>
          <th scope="col">{{ labels.time }}</th>
          <th scope="col">{{ labels.statusPings }}</th>
          <th scope="col">{{ labels.logins }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="point in points" :key="point.t">
          <td>{{ when(point.t) }}</td>
          <td>{{ numbers.format(point.statusPings) }}</td>
          <td>{{ numbers.format(point.logins) }}</td>
        </tr>
      </tbody>
    </table>
  </figure>
</template>
