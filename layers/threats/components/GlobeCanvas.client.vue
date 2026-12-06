<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { GlobeInstance } from 'globe.gl'
import type { GlobeArc, GlobeTarget } from '../utils/globeArcs'
import { GLOBE_TOKENS, globeColorSet, withAlpha, type GlobeColorSet, type GlobeToken } from '../utils/globeColors'
import { globeMotion } from '../utils/globeFallback'

/**
 * The canvas of the globe. Client only; the library is imported here and nowhere
 * else, so it is a chunk of its own. Colours come from the theme tokens and are
 * read again when the colour scheme changes. Any failure asks the parent for the
 * list fallback.
 */
const props = defineProps<{
  arcs: GlobeArc[]
  target: GlobeTarget
  reducedMotion: boolean
}>()

const emit = defineEmits<{ fallback: [] }>()
const host = ref<HTMLElement | null>(null)
let globe: GlobeInstance | null = null
let colors: GlobeColorSet | null = null
let scheme: MediaQueryList | null = null
let themeObserver: MutationObserver | null = null

/** The arc as globe.gl hands it back to the accessors. */
interface DrawnArc {
  weight: number
  opacity: number
}

function webglAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('webgl2') ?? canvas.getContext('webgl')
    if (!context) return false
    context.getExtension('WEBGL_lose_context')?.loseContext()
    return true
  } catch {
    return false
  }
}

/** The token values as the browser resolves them for this colour scheme. */
function readColors(): GlobeColorSet {
  const probe = document.createElement('span')
  probe.hidden = true
  host.value?.append(probe)
  const values = Object.fromEntries(GLOBE_TOKENS.map((token) => {
    probe.style.color = `var(--color-${token})`
    return [token, getComputedStyle(probe).color]
  })) as Record<GlobeToken, string>
  probe.remove()
  return globeColorSet(values)
}

function drawArcs(): void {
  if (!globe || !colors) return
  const arcColor = colors.arc
  globe
    .arcsData(props.arcs.map(arc => ({
      startLat: arc.lat,
      startLng: arc.lon,
      endLat: props.target.lat,
      endLng: props.target.lon,
      weight: arc.weight,
      opacity: arc.opacity,
    })))
    .arcColor((datum: object) => {
      const { opacity } = datum as DrawnArc
      return [withAlpha(arcColor, opacity * 0.3), withAlpha(arcColor, opacity)]
    })
    .arcStroke((datum: object) => Math.min(2, 0.3 + (datum as DrawnArc).weight * 0.2))
}

function applyMotion(): void {
  if (!globe) return
  const motion = globeMotion({ reducedMotion: props.reducedMotion })
  globe.controls().autoRotate = motion.autoRotate
  globe.arcDashAnimateTime(motion.animate ? 2000 : 0)
}

function refreshColors(): void {
  if (!globe) return
  colors = readColors()
  globe.pointsData([{ lat: props.target.lat, lng: props.target.lon }])
    .pointColor(() => colors?.arc ?? '')
    .pointAltitude(0.01)
    .atmosphereColor(colors.grid)
  drawArcs()
}

onMounted(async () => {
  if (!host.value || !webglAvailable()) {
    emit('fallback')
    return
  }
  try {
    const { default: Globe } = await import('globe.gl')
    if (!host.value) return
    globe = new Globe(host.value)
      .width(host.value.clientWidth)
      .height(host.value.clientHeight)
      .backgroundColor('rgba(0, 0, 0, 0)')
      .arcDashLength(0.4)
      .arcDashGap(0.2)
      .arcAltitudeAutoScale(0.3)
      .pointOfView({ lat: props.target.lat, lng: props.target.lon, altitude: 2 }, 0)
    refreshColors()
    applyMotion()
    scheme = window.matchMedia('(prefers-color-scheme: dark)')
    scheme.addEventListener('change', refreshColors)
    themeObserver = new MutationObserver(refreshColors)
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  } catch {
    globe = null
    emit('fallback')
  }
})

watch(() => props.arcs, drawArcs)
watch(() => props.reducedMotion, applyMotion)

onBeforeUnmount(() => {
  scheme?.removeEventListener('change', refreshColors)
  themeObserver?.disconnect()
  globe?._destructor()
  globe = null
})
</script>

<template>
  <div ref="host" class="h-full w-full" />
</template>
