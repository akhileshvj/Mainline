<script setup lang="ts">
import { computed, ref } from 'vue'
import { shuffle } from '../game/shuffle'
import Tasks from './Tasks.vue'
const emit = defineEmits<{ pass: [] }>()
const SIZE = 100, LIMIT = 7 // 2^7 = 128, so seven looks are always enough for 100 rows
const deal = () => { let n = 100; return Array.from({ length: SIZE }, () => (n += 3 + Math.floor(Math.random() * 15))) }
const sorted = ref(deal())
const table = ref(shuffle(sorted.value))
const target = ref(0)
const mode = ref<'table' | 'index'>('table')
const flipped = ref<Set<number>>(new Set())
const found = ref(false)
const done = ref({ scan: false, index: false })
const message = ref('')
const rows = computed(() => (mode.value === 'table' ? table.value : sorted.value))
const goal = computed(() => sorted.value[target.value])
function fresh(m = mode.value) {
  mode.value = m
  sorted.value = deal()
  table.value = shuffle(sorted.value)
  target.value = Math.floor(Math.random() * SIZE)
  flipped.value = new Set()
  found.value = false
  message.value = m === 'table' ? 'The rows are in no useful order. Click to look, or scan from the start.' : `The index is sorted, smallest first. Find it in ${LIMIT} looks or fewer.`
}
function look(i: number) {
  if (found.value || flipped.value.has(i)) return
  flipped.value.add(i)
  const v = rows.value[i], n = flipped.value.size
  if (v === goal.value) {
    found.value = true
    message.value = `Found it after ${n} ${n === 1 ? 'look' : 'looks'}.`
    if (mode.value === 'table') done.value.scan = true
    else if (n <= LIMIT) done.value.index = true
    else message.value += ` It can be done in ${LIMIT}. Try the middle of what is left each time.`
  } else if (mode.value === 'index') message.value = `${v} is too ${v < goal.value ? 'small, so look further right' : 'big, so look further left'}. Looks used: ${n}.`
  else message.value = `${v} tells you nothing about where ${goal.value} is. Looks used: ${n}.`
}
function scan() { for (let i = 0; i < SIZE && !found.value; i++) look(i) }
/** In the index, cards that can no longer be the answer are dimmed. */
const ruledOut = (i: number) => mode.value === 'index' && [...flipped.value].some((f) => (rows.value[f] < goal.value ? i < f : rows.value[f] > goal.value ? i > f : false))
fresh()
const tasks = computed(() => [
  { text: 'Find the user in the unsorted table. Scanning is fine.', done: done.value.scan },
  { text: `Find a user in the sorted index within ${LIMIT} looks.`, done: done.value.index },
])
</script>
<template>
  <section class="panel">
    <Tasks :tasks="tasks" @pass="emit('pass')" />
    <div class="row"><button :aria-pressed="mode === 'table'" @click="fresh('table')">Unsorted table</button><button :aria-pressed="mode === 'index'" @click="fresh('index')">Sorted index</button>
      <button v-if="mode === 'table'" :disabled="found" @click="scan">Scan from the start</button><button v-if="found" class="primary" @click="fresh()">New round</button></div>
    <p class="goal">Find user <b class="num">{{ goal }}</b></p>
    <p class="msg" role="status">{{ message }}</p>
    <div class="cards"><button v-for="(v, i) in rows" :key="i" class="num" :class="{ open: flipped.has(i), hit: flipped.has(i) && v === goal, out: ruledOut(i) }" :aria-label="flipped.has(i) ? `Row ${i + 1}: ${v}` : `Look at row ${i + 1}`" @click="look(i)">{{ flipped.has(i) ? v : '' }}</button></div>
  </section>
</template>
<style scoped>
.panel { display: grid; gap: .9rem; } [aria-pressed='true'] { background: var(--ink) !important; color: #fff; } .goal { font-size: 1.2rem; } .goal b { font: 700 1.9rem/1 var(--display); } .msg { min-height: 1.7rem; }
.cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(50px, 1fr)); gap: 5px; } .cards button { min-height: 40px; padding: 0; border-color: #8fa3a7; background: #d3dfdd; } .cards .open { background: #fff; } .cards .hit { background: var(--good); color: #fff; border-color: var(--good); } .cards .out:not(.open) { opacity: .35; }
</style>
