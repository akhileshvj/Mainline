<script setup lang="ts">
import { computed, ref } from 'vue'
import { HashRing, hash32, moduloLookup } from '../engine/hash'
const emit = defineEmits<{ pass: [] }>()
const NAMES = ['A', 'B', 'C', 'D', 'E', 'F', 'G']
const COLORS = ['#1d4ed8', '#c2410c', '#0f8a5f', '#86198f', '#a16207', '#0e7490', '#be123c']
const KEYS = Array.from({ length: 240 }, (_, i) => `item-${i}`)
const servers = ref(['A', 'B', 'C', 'D'])
const method = ref<'modulo' | 'ring'>('modulo')
const virtual = ref(false)
const moved = ref<number | null>(null)
const done = ref({ modulo: false, ring: false, even: false })

const ring = computed(() => new HashRing(servers.value, virtual.value ? 60 : 1))
const owner = (k: string) => (method.value === 'modulo' ? moduloLookup(servers.value, k) : ring.value.lookup(k))
const owners = computed(() => KEYS.map(owner))
const counts = computed(() => servers.value.map((s) => ({ s, n: owners.value.filter((o) => o === s).length })))
const spread = computed(() => Math.max(...counts.value.map((c) => c.n)) / (KEYS.length / servers.value.length))
const color = (s: string) => COLORS[NAMES.indexOf(s)]
const spot = (at: number, r: number) => { const a = (at / 2 ** 32) * 2 * Math.PI - Math.PI / 2; return { x: 200 + r * Math.cos(a), y: 200 + r * Math.sin(a) } }

function check() { if (Object.values(done.value).every(Boolean)) emit('pass') }
function change(list: string[]) {
  const before = owners.value
  servers.value = list
  moved.value = owners.value.filter((o, i) => o !== before[i]).length / KEYS.length
  done.value[method.value] = true
  check()
}
const add = () => change([...servers.value, NAMES.find((n) => !servers.value.includes(n))!].sort())
const remove = (s: string) => change(servers.value.filter((x) => x !== s))
function setMethod(m: 'modulo' | 'ring') { method.value = m; moved.value = null }
function toggleVirtual() { virtual.value = !virtual.value; moved.value = null; if (virtual.value && method.value === 'ring') { done.value.even = true; check() } }
</script>
<template>
  <section class="panel">
    <ol class="tasks">
      <li :class="{ good: done.modulo }">{{ done.modulo ? '✓' : '1.' }} With modulo, add or remove a server. How many items move?</li>
      <li :class="{ good: done.ring }">{{ done.ring ? '✓' : '2.' }} Switch to the hash ring and do the same.</li>
      <li :class="{ good: done.even }">{{ done.even ? '✓' : '3.' }} On the ring, turn on virtual nodes and watch the load even out.</li>
    </ol>
    <div class="row">
      <button :aria-pressed="method === 'modulo'" @click="setMethod('modulo')">Modulo</button>
      <button :aria-pressed="method === 'ring'" @click="setMethod('ring')">Hash ring</button>
      <button :disabled="method !== 'ring'" :aria-pressed="virtual" @click="toggleVirtual">Virtual nodes</button>
      <button class="primary" :disabled="servers.length >= NAMES.length" @click="add">Add a server</button>
    </div>
    <div class="cols">
      <svg viewBox="0 0 400 400" role="img" aria-label="240 items around a ring, coloured by the server that holds them">
        <circle cx="200" cy="200" r="150" fill="none" stroke="var(--rule)" stroke-width="2" />
        <circle v-for="(k, i) in KEYS" :key="k" :cx="spot(hash32(k), 150 - (i % 3) * 13).x" :cy="spot(hash32(k), 150 - (i % 3) * 13).y" r="4.5" :fill="color(owners[i])" />
        <template v-if="method === 'ring'">
          <g v-for="(p, i) in ring.points" :key="i">
            <line :x1="spot(p.at, 160).x" :y1="spot(p.at, 160).y" :x2="spot(p.at, 174).x" :y2="spot(p.at, 174).y" :stroke="color(p.server)" :stroke-width="virtual ? 2 : 6" />
            <text v-if="!virtual" :x="spot(p.at, 188).x" :y="spot(p.at, 188).y + 6" text-anchor="middle" :fill="color(p.server)">{{ p.server }}</text>
          </g>
        </template>
      </svg>
      <div>
        <p class="moved" role="status"><template v-if="moved !== null"><b>{{ Math.round(moved * 100) }}%</b> of items moved</template><template v-else>Each dot is an item, coloured by its server.</template></p>
        <ul><li v-for="c in counts" :key="c.s" class="num">
          <b :style="{ color: color(c.s) }">{{ c.s }}</b><span class="bar"><i :style="{ width: `${(c.n / KEYS.length) * 100}%`, background: color(c.s) }" /></span>{{ c.n }}
          <button :disabled="servers.length <= 2" :aria-label="`Remove server ${c.s}`" @click="remove(c.s)">Remove</button>
        </li></ul>
        <p class="soft">The busiest server holds {{ spread.toFixed(1) }} times its fair share.</p>
        <p v-if="Object.values(done).every(Boolean)" class="good"><b>Passed.</b></p>
      </div>
    </div>
  </section>
</template>
<style scoped>
.panel { display: grid; gap: 1rem; } .tasks, ul { list-style: none; padding: 0; } [aria-pressed='true'] { background: var(--ink); color: #fff; } [aria-pressed='true']:hover { background: var(--ink) !important; }
.cols { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap: 1.5rem; align-items: center; } svg { width: 100%; max-width: 440px; } text { font: 700 20px var(--display); }
.moved { font-size: 1.2rem; min-height: 3.4rem; } .moved b { font: 700 2.6rem/1 var(--display); } li.num { display: flex; align-items: center; gap: .7rem; margin: .35rem 0; }
.bar { flex: 1; height: 14px; background: var(--ground); } .bar i { display: block; height: 100%; transition: width .3s; } li button { min-height: 2.2rem; padding: .1rem .6rem; }
</style>
