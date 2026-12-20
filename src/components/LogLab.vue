<script setup lang="ts">
import { computed, ref } from 'vue'
import { hash32 } from '../engine/hash'
import Tasks from './Tasks.vue'
const emit = defineEmits<{ pass: [] }>()
const CUSTOMERS = ['Ada', 'Bo', 'Cy', 'Dee', 'Eve']
const COLORS: Record<string, string> = { Ada: '#1d4ed8', Bo: '#c2410c', Cy: '#0f7a54', Dee: '#86198f', Eve: '#0e7490' }
const partitions = ref<{ who: string; n: number }[][]>([[], [], []])
const offsets = ref([0, 0, 0])
const consumers = ref(1)
const sent = ref(0)
const replayed = ref(false)
const message = ref('')
const home = (who: string) => hash32(who) % 3
const owner = (p: number) => p % consumers.value
const colour = (who: string) => COLORS[who]
function send(who: string) {
  const p = home(who)
  partitions.value[p].push({ who, n: partitions.value[p].filter((e) => e.who === who).length + 1 })
  sent.value++
  message.value = `${who}'s event went to partition ${p + 1}. It always will, because the key is the customer.`
}
function burst() { for (let i = 0; i < 6; i++) send(CUSTOMERS[Math.floor(Math.random() * CUSTOMERS.length)]); message.value = '6 events added.' }
function read() {
  let read = 0
  for (let c = 0; c < consumers.value; c++) {
    const p = [0, 1, 2].find((i) => owner(i) === c && offsets.value[i] < partitions.value[i].length)
    if (p !== undefined) { offsets.value[p]++; read++ }
  }
  message.value = read ? `${read} ${read === 1 ? 'event' : 'events'} read this turn. The events are still in the log.` : 'Nothing new to read.'
}
function rewind() {
  if (offsets.value.some((o) => o > 0)) replayed.value = true
  offsets.value = [0, 0, 0]
  message.value = 'Offsets are back at the start. Every event can be read again.'
}
const order = computed(() => partitions.value.some((p) => Object.values(Object.groupBy(p, (e) => e.who)).some((l) => l!.length >= 3)))
const idle = ref(false)
function setConsumers(n: number) { consumers.value = n; if (n > 3) idle.value = true }
const lag = computed(() => partitions.value.reduce((s, p, i) => s + p.length - offsets.value[i], 0))
const tasks = computed(() => [
  { text: 'Send 3 events for one customer, and see them stay together and in order.', done: order.value },
  { text: 'Add consumers until one has nothing to do.', done: idle.value },
  { text: 'Read some events, then rewind and replay them.', done: replayed.value },
])
</script>
<template>
  <section class="panel">
    <Tasks :tasks="tasks" @pass="emit('pass')" />
    <div class="row"><span class="soft">Send an event for</span><button v-for="c in CUSTOMERS" :key="c" @click="send(c)">{{ c }}</button><button @click="burst">6 at random</button></div>
    <div class="parts">
      <div v-for="(p, i) in partitions" :key="i">
        <b>Partition {{ i + 1 }}</b> <span class="soft">read by consumer {{ owner(i) + 1 }}, offset {{ offsets[i] }}</span>
        <ol><li v-for="(e, j) in p" :key="j" :class="{ read: j < offsets[i], next: j === offsets[i] }" :style="{ '--c': colour(e.who) }">{{ e.who }} {{ e.n }}</li><li v-if="!p.length" class="none">empty</li></ol>
      </div>
    </div>
    <div class="row"><button class="primary" @click="read">Let consumers read</button><button @click="rewind">Rewind to the start</button><span class="soft num">{{ lag }} unread</span></div>
    <div class="row">
      <button aria-label="Remove a consumer" :disabled="consumers <= 1" @click="setConsumers(consumers - 1)">−</button><button aria-label="Add a consumer" :disabled="consumers >= 5" @click="setConsumers(consumers + 1)">+</button>
      <span v-for="c in consumers" :key="c" class="worker" :class="{ idle: c > 3 }">Consumer {{ c }}{{ c > 3 ? ': idle' : '' }}</span>
    </div>
    <p class="msg" role="status">{{ message || 'Filled cells have been read. The outlined cell is next.' }}</p>
  </section>
</template>
<style scoped>
.panel { display: grid; gap: 1rem; min-width: 0; } .parts { display: grid; gap: .9rem; min-width: 0; } .parts > div { min-width: 0; } ol { display: flex; gap: 4px; list-style: none; padding: .4rem 3px; margin: 0; overflow-x: auto; }
li { flex: none; padding: .35rem .6rem; border: 2px solid var(--c); color: var(--c); border-radius: 4px; font-weight: 600; white-space: nowrap; } .read { background: var(--c); color: #fff; } .next { outline: 3px solid var(--warn-fill); } .none { border: 2px dashed var(--rule); color: var(--soft); font-weight: 400; }
.worker { padding: .3rem .7rem; border-radius: 99px; background: var(--ink); color: #fff; } .idle { background: none; color: var(--soft); outline: 2px dashed var(--soft); } .msg { min-height: 1.7rem; }
</style>
