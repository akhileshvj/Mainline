<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { CAN_CONNECT, SINGLE_OUTPUT, type Design, type DesignNode, type NodeType, type Specs } from '../engine/types'
import type { StationView } from '../engine/sim'

const W = 980, H = 520, NW = 136, NH = 60
const props = defineProps<{ design: Design; views: Map<string, StationView>; specs: Specs; locked: boolean }>()
const selected = defineModel<string | null>('selected', { required: true })

const svg = ref<SVGSVGElement>()
const canvas = ref<HTMLCanvasElement>()
const byId = computed(() => new Map(props.design.nodes.map((n) => [n.id, n])))
const wire = ref<{ from: DesignNode; x: number; y: number } | null>(null)
let drag: { node: DesignNode; dx: number; dy: number } | null = null

const ICONS: Record<NodeType, string> = {
  client: 'M10 9a4 4 0 1 0 0-8 4 4 0 0 0 0 8M2 19c0-5 3-8 8-8s8 3 8 8',
  limiter: 'M2 2h16l-6 8v8l-4-3v-5z', lb: 'M2 10h6M8 10l8-7M8 10h9M8 10l8 7', server: 'M2 3h16v6H2zM2 11h16v6H2zM5 6h2M5 14h2',
  cache: 'M11 1 4 11h5l-1 8 8-11h-6z', queue: 'M2 4h4v12H2zM8 4h4v12H8zM14 4h4v12h-4z', worker: 'M10 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6M10 1v4M10 15v4M1 10h4M15 10h4M4 4l2 2M14 14l2 2M16 4l-2 2M6 14l-2 2',
  db: 'M3 4c0-4 14-4 14 0v12c0 4-14 4-14 0zM3 4c0 4 14 4 14 0M3 10c0 4 14 4 14 0',
}

function point(e: PointerEvent) {
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.value!.getScreenCTM()!.inverse())
  return { x: p.x, y: p.y }
}
function canLink(from: DesignNode, to: DesignNode) {
  return CAN_CONNECT[from.type].includes(to.type) && !props.design.edges.some((e) => e.from === from.id && e.to === to.id)
}
function link(from: DesignNode, to: DesignNode) {
  if (props.locked || !canLink(from, to)) return
  if (SINGLE_OUTPUT.includes(from.type)) unlinkAll(from.id)
  props.design.edges.push({ from: from.id, to: to.id })
}
function unlinkAll(id: string) { props.design.edges.splice(0, Infinity, ...props.design.edges.filter((e) => e.from !== id)) }
function unlink(from: string, to: string) {
  if (props.locked) return
  const i = props.design.edges.findIndex((e) => e.from === from && e.to === to)
  if (i >= 0) props.design.edges.splice(i, 1)
}
function place(n: DesignNode, x: number, y: number) {
  n.x = Math.min(W - NW / 2 - 14, Math.max(NW / 2 + 4, x))
  n.y = Math.min(H - NH / 2 - 4, Math.max(NH / 2 + 4, y))
}
function grab(e: PointerEvent, n: DesignNode) {
  selected.value = n.id
  if (props.locked) return
  const p = point(e)
  drag = { node: n, dx: n.x - p.x, dy: n.y - p.y }
  svg.value!.setPointerCapture(e.pointerId)
}
function startWire(e: PointerEvent, n: DesignNode) {
  if (props.locked) return
  wire.value = { from: n, ...point(e) }
  svg.value!.setPointerCapture(e.pointerId)
}
function move(e: PointerEvent) {
  const p = point(e)
  if (drag) place(drag.node, p.x + drag.dx, p.y + drag.dy)
  if (wire.value) { wire.value.x = p.x; wire.value.y = p.y }
}
function drop() {
  const w = wire.value
  if (w) {
    const to = props.design.nodes.find((n) => Math.abs(n.x - w.x) < NW / 2 + 12 && Math.abs(n.y - w.y) < NH / 2 + 12)
    if (to) link(w.from, to)
  }
  wire.value = null
  drag = null
}
function key(e: KeyboardEvent, n: DesignNode) {
  const step = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key]
  if (step && !props.locked) { place(n, n.x + step[0], n.y + step[1]); e.preventDefault() }
  if (e.key === 'Enter' || e.key === ' ') { selected.value = n.id; e.preventDefault() }
}
/** Numbers parts of the same kind, matching the names used in the inspector. */
function title(n: DesignNode) {
  const same = props.design.nodes.filter((m) => m.type === n.type)
  return props.specs[n.type].label + (same.length > 1 ? ` ${same.indexOf(n) + 1}` : '')
}
const curve = (a: { x: number; y: number }, b: { x: number; y: number }) => {
  const x1 = a.x + NW / 2, x2 = b.x - NW / 2, bend = Math.max(40, Math.abs(x2 - x1) / 2)
  return `M${x1} ${a.y}C${x1 + bend} ${a.y} ${x2 - bend} ${b.y} ${x2} ${b.y}`
}
function state(n: DesignNode) {
  const v = props.views.get(n.id)
  if (!v) return { text: '', level: 'ok', load: 0 }
  if (!v.alive) return { text: 'Off', level: 'off', load: 0 }
  if (n.type === 'cache') return { text: v.hitRate === null ? 'Empty' : `${Math.round(v.hitRate * 100)}% hits`, level: 'ok', load: v.hitRate ?? 0 }
  if (n.type === 'queue') return { text: `${v.waiting} waiting`, level: v.load > 1 ? 'full' : v.load > 0.4 ? 'busy' : 'ok', load: v.load }
  if (!Number.isFinite(props.specs[n.type].slots)) return { text: '', level: 'ok', load: 0 }
  return { text: v.waiting ? `${v.waiting} in line` : `${v.active} / ${props.specs[n.type].slots} busy`, level: v.load >= 1.5 ? 'full' : v.load >= 0.9 ? 'busy' : 'ok', load: v.load }
}

// Moving dots are drawn on a canvas. They show a sample of real hops, slowed down enough to see.
interface Dot { from: string; to: string; born: number; abusive: boolean }
let dots: Dot[] = []
let frame = 0
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const TRAVEL = 480
let lastDot = 0
function hop(from: string, to: string, abusive: boolean) {
  const now = performance.now()
  if (calm || dots.length > 220 || (now - lastDot < 4 && Math.random() > 0.12)) return
  lastDot = now
  dots.push({ from, to, born: now + Math.random() * 60, abusive })
}
function paint(now: number) {
  frame = requestAnimationFrame(paint)
  const c = canvas.value
  if (!c) return
  const scale = (c.clientWidth * devicePixelRatio) / W
  const w = Math.round(W * scale), h = Math.round(H * scale)
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h }
  const g = c.getContext('2d')!
  g.setTransform(scale, 0, 0, scale, 0, 0)
  g.clearRect(0, 0, W, H)
  dots = dots.filter((d) => now - d.born < TRAVEL)
  for (const d of dots) {
    const a = byId.value.get(d.from), b = byId.value.get(d.to)
    const t = (now - d.born) / TRAVEL
    if (!a || !b || t < 0) continue
    const x1 = a.x + NW / 2, x2 = b.x - NW / 2, bend = Math.max(40, Math.abs(x2 - x1) / 2), u = 1 - t
    const x = u * u * u * x1 + 3 * u * u * t * (x1 + bend) + 3 * u * t * t * (x2 - bend) + t * t * t * x2
    const y = u * u * u * a.y + 3 * u * u * t * a.y + 3 * u * t * t * b.y + t * t * t * b.y
    g.fillStyle = d.abusive ? '#b9281c' : '#1d4ed8'
    g.beginPath()
    if (d.abusive) g.rect(x - 4, y - 4, 8, 8); else g.arc(x, y, 4, 0, 7)
    g.fill()
  }
}
onMounted(() => { frame = requestAnimationFrame(paint) })
onUnmounted(() => cancelAnimationFrame(frame))
defineExpose({ hop, link, unlink, canLink })
</script>

<template>
  <div class="scroll"><div class="board">
    <svg ref="svg" :viewBox="`0 0 ${W} ${H}`" role="group" aria-label="System diagram" @pointermove="move" @pointerup="drop" @pointercancel="drop" @pointerdown.self="selected = null">
      <g v-for="e in design.edges" :key="e.from + '>' + e.to" class="edge" :class="{ fixed: locked }" @click="unlink(e.from, e.to)">
        <template v-if="byId.get(e.from) && byId.get(e.to)">
          <path :d="curve(byId.get(e.from)!, byId.get(e.to)!)" class="hit"><title>Click to remove this line</title></path>
          <path :d="curve(byId.get(e.from)!, byId.get(e.to)!)" class="wire" />
        </template>
      </g>
      <path v-if="wire" :d="curve(wire.from, { x: wire.x + NW / 2, y: wire.y })" class="wire pending" />
      <g v-for="n in design.nodes" :key="n.id" :transform="`translate(${n.x - NW / 2} ${n.y - NH / 2})`" class="node"
        :class="[state(n).level, { selected: selected === n.id, target: wire && canLink(wire.from, n) }]" tabindex="0" role="button"
        :aria-label="`${title(n)}. ${state(n).text}`" @pointerdown.prevent="grab($event, n)" @keydown="key($event, n)">
        <rect :width="NW" :height="NH" rx="7" class="body" />
        <path :d="ICONS[n.type]" transform="translate(9 9) scale(.85)" class="icon" />
        <text x="32" y="23" class="label">{{ title(n) }}</text>
        <text x="10" y="42" class="status">{{ state(n).text }}</text>
        <template v-if="state(n).text">
          <rect x="10" y="48" :width="NW - 20" height="5" rx="2.5" fill="#dfe7e6" />
          <rect x="10" y="48" :width="Math.min(1, state(n).load) * (NW - 20)" height="5" rx="2.5" class="meter" />
        </template>
        <g v-if="CAN_CONNECT[n.type].length && !locked" class="port" @pointerdown.stop.prevent="startWire($event, n)">
          <circle :cx="NW" :cy="NH / 2" r="17" fill="transparent" /><circle :cx="NW" :cy="NH / 2" r="7" class="dot"><title>Drag to connect</title></circle>
        </g>
      </g>
    </svg>
    <canvas ref="canvas" aria-hidden="true" />
  </div></div>
</template>

<style scoped>
.scroll { overflow-x: auto; border: 1px solid var(--rule); border-radius: 8px; background: var(--board); }
.board { position: relative; min-width: 680px; }
svg { display: block; width: 100%; touch-action: pan-x pan-y; user-select: none; }
canvas { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.wire { fill: none; stroke: #8fa3a7; stroke-width: 3; } .pending { stroke: var(--action); stroke-dasharray: 7 6; }
.hit { fill: none; stroke: transparent; stroke-width: 18; } .edge { cursor: pointer; } .edge.fixed { cursor: default; pointer-events: none; }
.edge:hover .wire { stroke: var(--bad); }
.node { cursor: grab; outline: none; touch-action: none; } .body { fill: #fff; stroke: var(--ink); stroke-width: 2; }
.node:focus-visible .body, .selected .body { stroke: var(--action); stroke-width: 4; }
.target .body { fill: #dbe6ff; stroke: var(--action); }
.icon { fill: none; stroke: var(--ink); stroke-width: 2; stroke-linejoin: round; stroke-linecap: round; }
.label { font: 600 14px Barlow, sans-serif; fill: var(--ink); } .status { font: 13px Barlow, sans-serif; fill: var(--soft); font-variant-numeric: tabular-nums; }
.meter { fill: var(--good); } .busy .meter { fill: var(--warn-fill); } .full .meter { fill: var(--bad); }
.busy .body { fill: #fff6df; } .full .body { fill: #ffe6e2; stroke: var(--bad); } .off .body { fill: #d5dcdc; stroke-dasharray: 6 5; } .off .label { text-decoration: line-through; }
.port { cursor: crosshair; } .dot { fill: #fff; stroke: var(--action); stroke-width: 3; } .port:hover .dot { fill: var(--action); }
</style>
