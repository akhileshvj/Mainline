<script setup lang="ts">
import { computed, ref } from 'vue'
import { BloomFilter } from '../engine/hash'
const emit = defineEmits<{ pass: [] }>()
const SIZE = 32
const IDEAS = ['ada', 'linus', 'grace', 'alan', 'margaret', 'dennis', 'barbara', 'ken', 'radia', 'tim', 'frances', 'john', 'hedy', 'guido', 'shafi', 'bjarne', 'karen', 'james', 'sophie', 'brian']
const added = ref<string[]>([])
const word = ref('ada')
const answer = ref<{ word: string; maybe: boolean; truth: boolean } | null>(null)
const done = ref({ add: false, no: false, lie: false })
const filter = computed(() => { const f = new BloomFilter(SIZE, 3); added.value.forEach((w) => f.add(w)); return f })
const clean = computed(() => word.value.trim().toLowerCase())
const lit = computed(() => (clean.value ? filter.value.positions(clean.value) : []))
const on = computed(() => filter.value.bits.filter(Boolean).length)
const all = computed(() => Object.values(done.value).every(Boolean))

function settle() { if (all.value) emit('pass') }
function add(w = clean.value) {
  if (!w || added.value.includes(w)) return
  added.value.push(w)
  answer.value = null
  if (added.value.length >= 4) done.value.add = true
  settle()
}
function check(w = clean.value) {
  if (!w) return
  word.value = w
  const maybe = filter.value.mightContain(w)
  const truth = added.value.includes(w)
  answer.value = { word: w, maybe, truth }
  if (!maybe) done.value.no = true
  if (maybe && !truth) done.value.lie = true
  settle()
}
</script>
<template>
  <section class="panel">
    <ol>
      <li :class="{ good: done.add }">{{ done.add ? '✓' : '1.' }} Add at least 4 usernames.</li>
      <li :class="{ good: done.no }">{{ done.no ? '✓' : '2.' }} Check one you did not add, and get a "definitely not".</li>
      <li :class="{ good: done.lie }">{{ done.lie ? '✓' : '3.' }} Find a false positive: "probably" for a name you never added. More names make this easier.</li>
    </ol>
    <form class="row" @submit.prevent="check()">
      <label>Username <input v-model="word" maxlength="24" autocomplete="off" /></label>
      <button type="button" @click="add()">Add</button><button class="primary">Check</button>
    </form>
    <div class="bits" role="img" :aria-label="`${on} of ${SIZE} bits are on`"><span v-for="(b, i) in filter.bits" :key="i" :class="{ on: b, lit: lit.includes(i) }">{{ b ? 1 : 0 }}</span></div>
    <p class="soft">{{ on }} of {{ SIZE }} bits are on. Outlined: the bits "{{ clean || '…' }}" uses.</p>
    <p class="answer" role="status">
      <template v-if="answer"><b>{{ answer.maybe ? 'Probably added.' : 'Definitely not added.' }}</b>
        {{ !answer.maybe ? `At least one of the bits for "${answer.word}" is off.` : answer.truth ? `Correct, "${answer.word}" is in there.` : `But you never added "${answer.word}". Other names switched on its bits: a false positive.` }}</template>
    </p>
    <div><h3>Try a name</h3><div class="row names"><button v-for="n in IDEAS" :key="n" :class="{ in: added.includes(n) }" @click="check(n)">{{ n }}<span v-if="added.includes(n)"> (added)</span></button></div></div>
    <p v-if="all" class="good"><b>Passed.</b></p>
  </section>
</template>
<style scoped>
.panel { display: grid; gap: 1rem; } ol { list-style: none; padding: 0; } input { min-height: 2.5rem; padding: .3rem .6rem; border: 1.5px solid var(--ink); border-radius: 6px; width: 11rem; margin-left: .4rem; }
.bits { display: grid; grid-template-columns: repeat(auto-fill, minmax(36px, 1fr)); gap: 5px; } .bits span { display: grid; place-items: center; height: 38px; border-radius: 4px; background: var(--ground); font-weight: 600; border: 3px solid transparent; }
.bits .on { background: var(--ink); color: #fff; } .bits .lit { border-color: var(--warn-fill); } .answer { font-size: 1.15rem; min-height: 3.3rem; } h3 { margin-bottom: .5rem; }
.names button { min-height: 2.3rem; padding: .1rem .7rem; font-weight: 400; } .in { border-color: var(--good); color: var(--good); }
</style>
