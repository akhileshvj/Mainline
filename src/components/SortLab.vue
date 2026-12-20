<script setup lang="ts">
import { computed, ref } from 'vue'
import type { SortLab } from '../game/levels'
import { shuffle } from '../game/shuffle'
const props = defineProps<{ lab: SortLab }>()
const emit = defineEmits<{ pass: [] }>()
const need = Math.ceil(props.lab.cards.length * 0.8)
const deck = ref(shuffle(props.lab.cards))
const answers = ref<number[]>([])
const picked = ref<number | null>(null)
const card = computed(() => deck.value[answers.value.length])
const score = computed(() => answers.value.filter((a, i) => a === deck.value[i].pile).length)
function pick(pile: number) { if (picked.value === null) picked.value = pile }
function next() {
  answers.value.push(picked.value!)
  picked.value = null
  if (!card.value && score.value >= need) emit('pass')
}
function again() { deck.value = shuffle(props.lab.cards); answers.value = [] }
</script>
<template>
  <section class="panel">
    <p class="soft num">{{ Math.min(answers.length + 1, deck.length) }} of {{ deck.length }}. You need {{ need }} right.</p>
    <template v-if="card">
      <p class="card">{{ card.text }}</p>
      <div class="piles"><button v-for="(p, i) in lab.piles" :key="p" :aria-disabled="picked !== null" :class="{ right: picked !== null && i === card.pile, wrong: picked === i && i !== card.pile }" @click="pick(i)">{{ p }}</button></div>
      <div class="why" role="status"><template v-if="picked !== null"><p><b :class="picked === card.pile ? 'good' : 'bad'">{{ picked === card.pile ? 'Right.' : 'Not quite.' }}</b> {{ card.why }}</p><button class="primary" @click="next">{{ answers.length + 1 < deck.length ? 'Next card' : 'See the result' }}</button></template></div>
    </template>
    <div v-else role="status" class="end">
      <h3 :class="score >= need ? 'good' : 'bad'">{{ score >= need ? 'Passed' : 'Not yet' }}: {{ score }} of {{ deck.length }}</h3>
      <ul><template v-for="(c, i) in deck" :key="c.text"><li v-if="answers[i] !== c.pile"><b>{{ c.text }}</b> belongs in {{ lab.piles[c.pile] }}. {{ c.why }}</li></template></ul>
      <button @click="again">Play again</button>
    </div>
  </section>
</template>
<style scoped>
.panel { display: grid; gap: 1rem; } .card { display: grid; place-items: center; min-height: 7rem; padding: 1rem; text-align: center; font-size: 1.3rem; font-weight: 600; background: var(--board); border: 2px solid var(--ink); border-radius: 8px; overflow-wrap: anywhere; }
.piles { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 170px), 1fr)); gap: .6rem; } .piles button { min-height: 3.2rem; }
.right { background: #e2f4ec !important; border-color: var(--good); } .wrong { background: #ffe6e2 !important; border-color: var(--bad); } .why { min-height: 6.5rem; display: grid; gap: .7rem; justify-items: start; align-content: start; } ul { padding-left: 1.2rem; margin: .6rem 0 1rem; }
</style>
