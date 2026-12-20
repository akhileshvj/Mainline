<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, shallowRef, toRaw, watch } from 'vue'
import Board from './Board.vue'
import { Simulation, summarise, type Outcome, type StationView } from '../engine/sim'
import { SPECS, designCost, type Design, type NodeType } from '../engine/types'
import { explain, judge, startTrial, type SimLab, type TrialResult } from '../game/levels'

const props = defineProps<{ lab?: SimLab; start: Design; saved?: Design; parts: NodeType[]; maxRate: number }>()
const emit = defineEmits<{ save: [Design]; result: [TrialResult] }>()

const copy = (d: Design): Design => JSON.parse(JSON.stringify(d))
const design = ref<Design>(copy(props.saved ?? props.start))
const specs = props.lab?.specs ?? SPECS
const rate = ref(props.lab?.liveRate ?? 100)
const abuse = ref(0)
const playing = ref(true)
const testing = ref(false)
const speed = ref(1)
const selected = ref<string | null>(null)
const result = shallowRef<TrialResult | null>(null)
const views = shallowRef(new Map<string, StationView>())
const stats = shallowRef({ rps: 0, success: 1, p95: 0, any: false })
const bars = shallowRef<{ ok: number; bad: number }[]>([])
const seconds = ref(0)
const board = ref<InstanceType<typeof Board>>()

let sim: Simulation
let recent: Outcome[] = []
let frame = 0, last = 0, shown = 0

function freshLive() {
  sim = new Simulation(toRaw(design.value), { rate: () => rate.value, abuse: () => abuse.value }, specs, Math.floor(Math.random() * 1e9))
  sim.onHop = (a, b, x) => board.value?.hop(a, b, x)
  recent = []
}
freshLive()

function tick(now: number) {
  frame = requestAnimationFrame(tick)
  const elapsed = Math.min(100, now - last)
  last = now
  if (testing.value) {
    const end = props.lab!.seconds * 1000
    sim.advanceTo(Math.min(end, sim.now + elapsed * speed.value))
    if (sim.now >= end) finishTest()
  } else if (playing.value) {
    sim.advanceTo(sim.now + elapsed)
    for (const o of sim.outcomes) recent.push(o)
    sim.outcomes = []
  } else return
  if (now - shown > 120) { shown = now; show() }
}
function show() {
  views.value = new Map(sim.view().map((v) => [v.id, v]))
  seconds.value = sim.now / 1000
  const span = testing.value || result.value ? props.lab!.seconds * 1000 : 10000
  const from = testing.value || result.value ? 0 : Math.max(0, sim.now - span)
  if (!testing.value && !result.value) recent = recent.filter((o) => o.t >= from)
  const all = testing.value || result.value ? sim.outcomes : recent
  const bins = Array.from({ length: 50 }, () => ({ ok: 0, bad: 0 }))
  for (const o of all) {
    if (o.abusive) continue
    const b = bins[Math.min(49, Math.floor(((o.t - from) / span) * 50))]
    if (o.fail) b.bad++; else b.ok++
  }
  bars.value = bins
  const lately = all.filter((o) => o.t > sim.now - 2000)
  const s = summarise(lately)
  stats.value = { rps: s.total / Math.min(2, Math.max(0.1, sim.now / 1000)), success: s.success, p95: s.p95, any: s.total > 0 }
}
const peak = computed(() => Math.max(1, ...bars.value.map((b) => b.ok + b.bad)))

watch(design, () => {
  if (testing.value) return
  if (result.value) { result.value = null; freshLive() } else sim.setDesign(toRaw(design.value))
  emit('save', copy(design.value))
  show()
}, { deep: true })

function runTest() {
  result.value = null
  selected.value = null
  sim = startTrial(props.lab!, copy(design.value))
  sim.onHop = (a, b, x) => board.value?.hop(a, b, x)
  testing.value = true
}
function finishTest() {
  result.value = judge(props.lab!, design.value, sim)
  testing.value = false
  playing.value = false
  show()
  emit('result', result.value)
}
function togglePlay() {
  if (result.value) { result.value = null; freshLive() }
  playing.value = !playing.value
}
function stopTest() { testing.value = false; playing.value = true; freshLive() }
function reset() { selected.value = null; result.value = null; design.value = copy(props.start); playing.value = true; freshLive() }

function add(type: NodeType) {
  let i = 1
  while (design.value.nodes.some((n) => n.id === `${type}-${i}`)) i++
  let x = 380, y = 60
  while (design.value.nodes.some((n) => Math.abs(n.x - x) < 142 && Math.abs(n.y - y) < 66)) { y += 76; if (y > 480) { y = 60; x += 155; if (x > 900) { x = 400 + Math.random() * 400; y = 60 + Math.random() * 380; break } } }
  design.value.nodes.push({ id: `${type}-${i}`, type, x, y })
  selected.value = `${type}-${i}`
}
/** Lines parts up in the order requests visit them, one column per kind. */
function tidy() {
  const order: NodeType[] = ['client', 'limiter', 'lb', 'server', 'queue', 'worker', 'cache', 'db']
  const columns = order.map((t) => design.value.nodes.filter((n) => n.type === t)).filter((c) => c.length)
  columns.forEach((column, i) => column.forEach((n, j) => {
    n.x = columns.length > 1 ? 80 + (i * 810) / (columns.length - 1) : 80
    n.y = (520 * (j + 0.5)) / column.length
  }))
}
const node = computed(() => design.value.nodes.find((n) => n.id === selected.value))
const name = (id: string) => {
  const n = design.value.nodes.find((m) => m.id === id)!
  const same = design.value.nodes.filter((m) => m.type === n.type)
  return specs[n.type].label + (same.length > 1 ? ` ${same.indexOf(n) + 1}` : '')
}
const outgoing = computed(() => design.value.edges.filter((e) => e.from === selected.value))
const targets = computed(() => (node.value && board.value ? design.value.nodes.filter((n) => board.value!.canLink(node.value!, n)) : []))
function removeNode() {
  const id = selected.value
  design.value.edges = design.value.edges.filter((e) => e.from !== id && e.to !== id)
  design.value.nodes = design.value.nodes.filter((n) => n.id !== id)
  selected.value = null
}
const isOff = computed(() => views.value.get(selected.value ?? '')?.alive === false)
function toggleNode() { if (isOff.value) sim.revive(selected.value!); else sim.kill(selected.value!); show() }
const cost = computed(() => designCost(design.value, specs))

onMounted(() => { last = performance.now(); frame = requestAnimationFrame(tick); show() })
onUnmounted(() => cancelAnimationFrame(frame))
</script>

<template>
  <section class="sim">
    <div class="row parts">
      <span class="soft">Add</span>
      <button v-for="p in parts" :key="p" :disabled="testing" :title="specs[p].about" @click="add(p)">{{ specs[p].label }} <span class="soft num">${{ specs[p].cost }}</span></button>
      <button class="quiet reset" :disabled="testing" @click="tidy">Tidy up</button>
      <button class="quiet" :disabled="testing" @click="reset">Start over</button>
    </div>

    <Board ref="board" v-model:selected="selected" :design="design" :views="views" :specs="specs" :locked="testing" />

    <div v-if="node && !testing" class="inspect panel">
      <p><b>{{ name(node.id) }}.</b> {{ specs[node.type].about }}</p>
      <div class="row">
        <button v-for="e in outgoing" :key="e.to" @click="board!.unlink(e.from, e.to)">Disconnect {{ name(e.to) }}</button>
        <button v-for="t in targets" :key="t.id" @click="board!.link(node!, t)">Connect to {{ name(t.id) }}</button>
        <template v-if="node.type !== 'client'">
          <button v-if="!result" @click="toggleNode">{{ isOff ? 'Switch on' : 'Switch off' }}</button>
          <button @click="removeNode">Remove</button>
        </template>
      </div>
    </div>
    <p v-else-if="!testing" class="soft tip">Drag from a blue dot to connect two parts. Click a line to remove it. Select a part for more options.<template v-if="parts.includes('limiter')"> Red squares come from the loud user.</template></p>

    <div class="controls panel">
      <dl class="num">
        <div><dt>Requests</dt><dd>{{ Math.round(stats.rps) }}/s</dd></div>
        <div><dt>Succeeding</dt><dd :class="stats.any ? (stats.success >= 0.98 ? 'good' : 'bad') : ''">{{ stats.any ? `${Math.floor(stats.success * 100)}%` : '–' }}</dd></div>
        <div><dt title="95% of answers arrive within this time">95% within</dt><dd>{{ stats.any && stats.success ? `${Math.round(stats.p95)} ms` : '–' }}</dd></div>
        <div><dt>Cost</dt><dd :class="lab && cost > lab.goal.budget ? 'bad' : ''">${{ cost }}<small v-if="lab"> / {{ lab.goal.budget }}</small></dd></div>
      </dl>
      <div class="chart">
        <svg viewBox="0 0 200 46" preserveAspectRatio="none" role="img" aria-label="Requests over time: green succeeded, red failed">
          <g v-for="(b, i) in bars" :key="i">
            <rect :x="i * 4" :y="46 - (b.ok / peak) * 46" width="3" :height="(b.ok / peak) * 46" fill="var(--good)" />
            <rect :x="i * 4" :y="46 - ((b.ok + b.bad) / peak) * 46" width="3" :height="(b.bad / peak) * 46" fill="var(--bad)" />
          </g>
        </svg>
        <small class="soft"><i class="sw ok" />succeeded <i class="sw no" />failed</small>
      </div>
      <div class="row act">
        <template v-if="testing">
          <b class="num">{{ seconds.toFixed(0) }} / {{ lab!.seconds }} s</b>
          <button @click="speed = speed === 1 ? 4 : 1">{{ speed === 1 ? 'Speed up 4x' : 'Normal speed' }}</button>
          <button @click="stopTest">Stop</button>
        </template>
        <template v-else>
          <button @click="togglePlay">{{ playing ? 'Pause' : 'Play' }}</button>
          <button v-if="lab" class="primary" @click="runTest">Run the test</button>
        </template>
      </div>
    </div>
    <div v-if="!testing" class="row sliders">
      <label>Practice traffic <input v-model.number="rate" type="range" min="0" :max="maxRate" step="10" /> <b class="num">{{ rate }}/s</b></label>
      <label v-if="parts.includes('limiter')">One loud user <input v-model.number="abuse" type="range" min="0" max="1000" step="50" /> <b class="num">{{ abuse }}/s</b></label>
    </div>

    <div aria-live="polite">
      <div v-if="result" class="panel result" :class="result.passed ? 'pass' : 'fail'">
        <h2>{{ result.passed ? 'Passed' : 'Not yet' }}</h2>
        <p>{{ result.passed ? (result.cost <= lab!.thrifty ? 'And on a tight budget. You earned the thrift star.' : `It can be done for $${lab!.thrifty}. Want the thrift star?`) : explain(result) }}</p>
        <ul><li v-for="c in result.checks" :key="c.label"><b :class="c.ok ? 'good' : 'bad'">{{ c.ok ? '✓' : '✗' }} {{ c.value }}</b> {{ c.label }}</li></ul>
      </div>
    </div>
  </section>
</template>

<style scoped>
.sim { display: grid; gap: .8rem; min-width: 0; }
.parts button { min-height: 2.3rem; padding: .2rem .7rem; } .reset { margin-left: auto; }
.inspect { display: grid; gap: .7rem; } .tip { min-height: 1.6rem; }
.controls { display: grid; grid-template-columns: auto minmax(140px, 1fr) auto; gap: 1rem 1.6rem; align-items: center; }
dl { display: flex; flex-wrap: wrap; gap: .6rem 1.5rem; } dl > div { min-width: 5.2rem; } dt { color: var(--soft); font-size: .92rem; } dd { font: 700 1.6rem/1.1 var(--display); } dd small { font-size: 1.1rem; color: var(--soft); }
.chart svg { display: block; width: 100%; height: 46px; background: var(--board); } .sw { display: inline-block; width: 10px; height: 10px; margin-right: .3rem; } .ok { background: var(--good); } .no { background: var(--bad); margin-left: .8rem; }
.sliders { gap: .4rem 2rem; } .sliders label { display: flex; align-items: center; gap: .6rem; } .sliders b { min-width: 4.5rem; } input[type='range'] { accent-color: var(--action); width: 170px; }
.result { border-width: 2px; } .pass { border-color: var(--good); } .fail { border-color: var(--bad); } .result p { margin: .3rem 0 .7rem; } ul { list-style: none; padding: 0; } li b { display: inline-block; min-width: 6.5rem; }
@media (max-width: 1000px) { .controls { grid-template-columns: 1fr; } }
</style>
