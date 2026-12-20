<script setup lang="ts">
import { computed, ref } from 'vue'
import { shuffle } from '../game/shuffle'
import Tasks from './Tasks.vue'
const emit = defineEmits<{ pass: [] }>()
const N = 5
const nodes = ref(Array.from({ length: N }, (_, id) => ({ id, version: 1, alive: true })))
const w = ref(2), r = ref(1)
const latest = ref(1)
const asked = ref<number[]>([])
const fresh = ref(0)
const message = ref('')
const done = ref({ stale: false, overlap: false, refused: false })
const overlap = computed(() => r.value + w.value > N)
const alive = () => shuffle(nodes.value.filter((n) => n.alive))

function write() {
  const up = alive()
  if (up.length < w.value) { asked.value = []; message.value = `Write refused. It needs ${w.value} copies, but only ${up.length} are up.`; done.value.refused = true; return false }
  latest.value++
  const chosen = up.slice(0, w.value)
  for (const n of chosen) n.version = latest.value
  asked.value = chosen.map((n) => n.id)
  message.value = `Version ${latest.value} saved on ${w.value} ${w.value === 1 ? 'copy' : 'copies'}. The others have not heard yet.`
  return true
}
function read() {
  const up = alive()
  if (up.length < r.value) { asked.value = []; message.value = `Read refused. It needs ${r.value} copies, but only ${up.length} are up.`; done.value.refused = true; return }
  const chosen = up.slice(0, r.value)
  asked.value = chosen.map((n) => n.id)
  const got = Math.max(...chosen.map((n) => n.version))
  if (got < latest.value) { done.value.stale = true; fresh.value = 0; message.value = `Stale. You got version ${got}, but the latest is ${latest.value}.` }
  else { if (overlap.value) fresh.value++; if (fresh.value >= 5) done.value.overlap = true; message.value = `Up to date: version ${got}.` }
}
function both() { if (write()) read() }
function resize() { fresh.value = 0; asked.value = []; nodes.value.forEach((n) => { n.version = latest.value }); message.value = 'All copies have caught up, so you can test the new setting fairly.' }
const tasks = computed(() => [
  { text: 'Get a stale read.', done: done.value.stale },
  { text: `Change W and R so they must overlap, then get 5 fresh reads in a row (${Math.min(5, fresh.value)} of 5).`, done: done.value.overlap },
  { text: 'Switch off machines until a read or write is refused.', done: done.value.refused },
])
</script>
<template>
  <section class="panel">
    <Tasks :tasks="tasks" @pass="emit('pass')" />
    <div class="row sliders">
      <label>Copies per write (W) <input v-model.number="w" type="range" min="1" :max="N" @change="resize" /> <b>{{ w }}</b></label>
      <label>Copies per read (R) <input v-model.number="r" type="range" min="1" :max="N" @change="resize" /> <b>{{ r }}</b></label>
    </div>
    <p>R + W = {{ r + w }}, and there are {{ N }} copies. <b :class="overlap ? 'good' : 'bad'">{{ overlap ? 'Every read must meet the latest write.' : 'A read can miss the latest write.' }}</b></p>
    <div class="nodes"><div v-for="n in nodes" :key="n.id" :class="{ off: !n.alive, asked: asked.includes(n.id) }">
      <b>Copy {{ n.id + 1 }}</b><span class="v num">v{{ n.version }}</span><span>{{ !n.alive ? 'Off' : n.version === latest ? 'Up to date' : 'Behind' }}</span><button @click="n.alive = !n.alive">{{ n.alive ? 'Switch off' : 'Switch on' }}</button>
    </div></div>
    <div class="row"><button @click="write">Write</button><button @click="read">Read</button><button class="primary" @click="both">Write, then read</button></div>
    <p class="msg" role="status">{{ message || 'Outlined copies took part in the last action.' }}</p>
  </section>
</template>
<style scoped>
.panel { display: grid; gap: 1rem; } .sliders label { display: flex; align-items: center; gap: .6rem; margin-right: 1.2rem; } input { accent-color: var(--action); }
.nodes { display: grid; grid-template-columns: repeat(auto-fit, minmax(118px, 1fr)); gap: .7rem; } .nodes > div { display: grid; gap: .2rem; justify-items: center; padding: .8rem .4rem; border: 2px solid var(--rule); border-radius: 8px; background: var(--board); } .nodes .asked { border-color: var(--action); box-shadow: 0 0 0 2px var(--action); } .nodes .off { background: #d5dcdc; border-style: dashed; } .v { font: 700 2rem/1.1 var(--display); } .nodes button { min-height: 2.2rem; padding: .1rem .6rem; margin-top: .3rem; } .msg { min-height: 1.7rem; }
</style>
