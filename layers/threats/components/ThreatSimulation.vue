<script setup lang="ts">
import { computed } from 'vue'
import { formatInstant } from '../../base/utils/formatDate'
import type { SimulationInteractionKey, ThreatSimulation } from '../types'
import { simulationAgeLabel, simulationCurve } from '../utils/simulation'
import ThreatStatTiles from './ThreatStatTiles.vue'

/**
 * The simulated server: the generated players the honeypot shows bots, how many
 * there are now and at the peak, how that moved over the range, and how bots
 * reacted. Renders nothing when there is no simulation. No generated name is shown.
 */
const props = defineProps<{
  simulation: ThreatSimulation | null
  generatedAt: string
  /** The render time, passed in so the age label does not read the clock itself. */
  now: number
  locale: string
  labels: {
    title: string
    caption: string
    playersNow: string
    playersPeak: string
    noCurrentValue: string
    ageJustNow: string
    ageMinutes: (minutes: number) => string
    curve: string
    time: string
    players: string
    noSample: string
    interactionsTitle: string
    interactions: Record<SimulationInteractionKey, string>
  }
}>()

const WIDTH = 320
const HEIGHT = 120

const numbers = computed(() => new Intl.NumberFormat(props.locale))

const curve = computed(() => {
  const simulation = props.simulation
  if (!simulation) return ''
  const samples = simulation.points.map(point => point.players ?? 0)
  const max = Math.max(0, simulation.playersPeak, ...samples)
  return simulationCurve(simulation.points, { width: WIDTH, height: HEIGHT, max })
})

const tiles = computed(() => {
  const simulation = props.simulation
  if (!simulation) return []
  const note = simulation.playersNow === null
    ? undefined
    : simulationAgeLabel(props.generatedAt, props.now, {
      justNow: props.labels.ageJustNow,
      minutes: props.labels.ageMinutes,
    })
  return [
    { key: 'playersNow', label: props.labels.playersNow, value: simulation.playersNow, note }, { key: 'playersPeak', label: props.labels.playersPeak, value: simulation.playersPeak },
  ]
})

const timeOptions = {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
} as const

const rows = computed(() => (props.simulation?.points ?? []).map(point => ({
  t: point.t,
  time: formatInstant(point.t, props.locale, timeOptions),
  players: point.players === null ? props.labels.noSample : numbers.value.format(point.players),
})))

const interactions = computed(() => (props.simulation?.interactions ?? []).map(entry => ({
  key: entry.key,
  label: props.labels.interactions[entry.key],
  count: numbers.value.format(entry.count),
})))
</script>

<template>
  <section v-if="simulation" class="flex flex-col gap-4" aria-labelledby="threat-simulation">
    <div class="flex flex-col gap-1">
      <h2 id="threat-simulation" class="text-title-large text-on-surface">
        {{ labels.title }}
      </h2>
      <p class="text-body-medium text-on-surface-variant">{{ labels.caption }}</p>
    </div>

    <ThreatStatTiles
      :tiles="tiles"
      :locale="locale"
      :not-available="labels.noCurrentValue"
    />

    <figure v-if="rows.length" class="flex flex-col gap-2">
      <svg
        :viewBox="`0 0 ${WIDTH} ${HEIGHT}`"
        role="img"
        :aria-label="labels.curve"
        class="h-40 w-full overflow-visible"
        preserveAspectRatio="none"
      >
        <line x1="0" :y1="HEIGHT" :x2="WIDTH" :y2="HEIGHT" class="stroke-outline-variant" />
        <path
          :d="curve"
          fill="none"
          stroke-width="2"
          class="stroke-primary"
          vector-effect="non-scaling-stroke"
        />
      </svg>
      <table class="sr-only">
        <caption>{{ labels.curve }}</caption>
        <thead>
          <tr>
            <th scope="col">{{ labels.time }}</th>
            <th scope="col">{{ labels.players }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.t">
            <td>{{ row.time }}</td>
            <td>{{ row.players }}</td>
          </tr>
        </tbody>
      </table>
    </figure>

    <div class="flex flex-col gap-2">
      <h3 class="text-title-medium text-on-surface">{{ labels.interactionsTitle }}</h3>
      <ul class="flex flex-col gap-2">
        <li
          v-for="item in interactions"
          :key="item.key"
          data-interaction
          class="flex items-baseline justify-between gap-4 text-body-large text-on-surface"
        >
          <span>{{ item.label }}</span>
          <span class="tabular-nums">{{ item.count }}</span>
        </li>
      </ul>
    </div>
  </section>
</template>
