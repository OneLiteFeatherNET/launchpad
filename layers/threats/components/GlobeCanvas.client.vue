<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { GeoPath, GeoPermissibleObjects, GeoProjection } from 'd3-geo'
import type { GlobeArc, GlobeTarget } from '../utils/globeArcs'
import { GLOBE_TOKENS, globeColorSet, type GlobeColorSet, type GlobeToken } from '../utils/globeColors'
import { globeMotion } from '../utils/globeFallback'

/**
 * The globe on a 2D canvas: an orthographic projection (d3-geo) with the sphere,
 * a graticule and the land outline from world-atlas. Arcs are great circles
 * (d3.geoInterpolate); the back side is hidden by the projection's clip angle.
 * Client only, and loaded in its own chunk: the drawing code is imported here
 * and nowhere else. Colours come from the theme tokens and are read again when
 * the colour scheme changes. Any failure asks the parent for the list fallback.
 */
const props = defineProps<{
  arcs: GlobeArc[]
  target: GlobeTarget
  reducedMotion: boolean
}>()

const emit = defineEmits<{ fallback: [] }>()

/** Auto-rotation in degrees per second: a full turn takes about four minutes. */
const SPIN_DEG_PER_MS = 360 / 240_000
/** A travelling head crosses its arc in this many milliseconds, then starts again. */
const HEAD_PERIOD_MS = 2_400
/** Positions along an arc, from its source (0) to the target (1). */
const ARC_SHARES = Array.from({ length: 49 }, (_, step) => step / 48)

interface DrawnArc {
  weight: number
  opacity: number
  live: boolean
}

interface Drawing {
  geo: typeof import('d3-geo')
  projection: GeoProjection
  path: GeoPath
  sphere: GeoPermissibleObjects
  graticule: GeoPermissibleObjects
  land: GeoPermissibleObjects
}

const host = ref<HTMLElement | null>(null)
const canvas = ref<HTMLCanvasElement | null>(null)
let context: CanvasRenderingContext2D | null = null
let drawing: Drawing | null = null
let colors: GlobeColorSet | null = null
let size = { width: 0, height: 0 }
let spin = 0
let lastTime: number | null = null
let frame: number | null = null
let visible = true
let scheme: MediaQueryList | null = null
let themeObserver: MutationObserver | null = null
let resizeObserver: ResizeObserver | null = null
let viewObserver: IntersectionObserver | null = null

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

/** Loads the drawing code, the projection data and the land outline; one chunk. */
async function loadDrawing(): Promise<Drawing> {
  const [geo,
topology,
atlas] = await Promise.all([
    import('d3-geo'),
    import('topojson-client'),
    import('world-atlas/land-110m.json'),
  ])
  const data = atlas.default as unknown as { objects: { land: never } }
  const land = topology.feature(data as never, data.objects.land)
  const projection = geo.geoOrthographic().clipAngle(90)
  return {
    geo,
    projection,
    path: geo.geoPath(projection, context ?? undefined),
    sphere: { type: 'Sphere' },
    graticule: geo.geoGraticule10(),
    land,
  }
}

function resize(): void {
  if (!host.value || !canvas.value) return
  const rect = host.value.getBoundingClientRect()
  const ratio = Math.min(window.devicePixelRatio || 1, 2)
  size = { width: rect.width, height: rect.height }
  canvas.value.width = Math.round(rect.width * ratio)
  canvas.value.height = Math.round(rect.height * ratio)
  context?.setTransform(ratio, 0, 0, ratio, 0, 0)
  requestDraw()
}

/** One frame. `time` is the frame time in milliseconds; a static frame passes the same value. */
function draw(time: number): void {
  if (!context || !drawing || !colors) return
  const { geo, projection, path, sphere, graticule, land } = drawing
  const radius = Math.min(size.width, size.height) / 2 * 0.92
  projection
    .translate([size.width / 2, size.height / 2])
    .scale(radius)
    .rotate([-props.target.lon + spin, -props.target.lat])
  context.clearRect(0, 0, size.width, size.height)
  context.globalAlpha = 1
  context.beginPath()
  path(sphere)
  context.fillStyle = colors.globe
  context.fill()
  context.beginPath()
  path(graticule)
  context.strokeStyle = colors.grid
  context.globalAlpha = 0.18
  context.lineWidth = 0.5
  context.stroke()
  context.beginPath()
  path(land)
  context.fillStyle = colors.grid
  context.globalAlpha = 0.3
  context.fill()
  const target: [number, number] = [props.target.lon, props.target.lat]
  for (const arc of props.arcs) drawArc(arc, time, geo, projection, target)
  const honeypot = projection(target)
  if (honeypot !== null) {
    context.beginPath()
    context.arc(honeypot[0], honeypot[1], 3, 0, Math.PI * 2)
    context.fillStyle = colors.arc
    context.globalAlpha = 1
    context.fill()
  }
  context.globalAlpha = 1
}

function drawArc(
  arc: DrawnArc & { lat: number, lon: number },
  time: number,
  geo: typeof import('d3-geo'),
  projection: GeoProjection,
  target: [number, number],
): void {
  if (!context || !drawing || !colors) return
  const interpolate = geo.geoInterpolate([arc.lon, arc.lat], target)
  const animated = arc.live && globeMotion({ reducedMotion: props.reducedMotion }).animate
  const fraction = animated ? (time % HEAD_PERIOD_MS) / HEAD_PERIOD_MS : 1
  const coordinates = ARC_SHARES.map(share => interpolate(share * fraction))
  context.beginPath()
  drawing.path({ type: 'LineString', coordinates })
  context.strokeStyle = colors.arc
  context.globalAlpha = arc.opacity
  context.lineWidth = Math.min(2, 0.5 + arc.weight * 0.15)
  context.stroke()
  if (!animated) return
  const head = projection(interpolate(fraction))
  if (head === null) return
  context.beginPath()
  context.arc(head[0], head[1], 2.2, 0, Math.PI * 2)
  context.fillStyle = colors.arc
  context.globalAlpha = 1
  context.fill()
}

/** The loop runs only while the globe turns or a head travels, and only while it is in view. */
function needsLoop(): boolean {
  const { autoRotate } = globeMotion({ reducedMotion: props.reducedMotion })
  return visible && autoRotate && drawing !== null
}

function step(now: number): void {
  frame = null
  if (lastTime !== null && globeMotion({ reducedMotion: props.reducedMotion }).autoRotate) {
    spin += (now - lastTime) * SPIN_DEG_PER_MS
  }
  lastTime = now
  draw(now)
  if (needsLoop()) frame = requestAnimationFrame(step)
}

/** Draws now when nothing is animating; otherwise the running loop picks the change up. */
function requestDraw(): void {
  if (frame !== null) return
  if (needsLoop()) {
    lastTime = null
    frame = requestAnimationFrame(step)
  } else {
    draw(performance.now())
  }
}

function refreshColors(): void {
  colors = readColors()
  requestDraw()
}

onMounted(async () => {
  if (!canvas.value || !host.value) {
    emit('fallback')
    return
  }
  context = canvas.value.getContext('2d')
  if (!context) {
    emit('fallback')
    return
  }
  try {
    drawing = await loadDrawing()
    if (!canvas.value) return
    colors = readColors()
    resize()
    scheme = window.matchMedia('(prefers-color-scheme: dark)')
    scheme.addEventListener('change', refreshColors)
    themeObserver = new MutationObserver(refreshColors)
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(host.value)
    viewObserver = new IntersectionObserver((entries) => {
      visible = entries.some(entry => entry.isIntersecting)
      requestDraw()
    })
    viewObserver.observe(host.value)
    requestDraw()
  } catch {
    drawing = null
    emit('fallback')
  }
})

watch(() => props.arcs, requestDraw)
watch(() => props.reducedMotion, requestDraw)

onBeforeUnmount(() => {
  if (frame !== null) cancelAnimationFrame(frame)
  frame = null
  scheme?.removeEventListener('change', refreshColors)
  themeObserver?.disconnect()
  resizeObserver?.disconnect()
  viewObserver?.disconnect()
  drawing = null
  context = null
})
</script>

<template>
  <div ref="host" class="h-full w-full">
    <canvas ref="canvas" class="h-full w-full" />
  </div>
</template>
