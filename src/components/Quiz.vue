<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Question } from '../game/levels'
const props = defineProps<{ questions: Question[] }>()
const emit = defineEmits<{ perfect: [] }>()
const picked = ref<(number | null)[]>(props.questions.map(() => null))
const right = computed(() => props.questions.filter((q, i) => picked.value[i] === q.answer).length)
const finished = computed(() => picked.value.every((p) => p !== null))
function pick(q: number, option: number) {
  if (picked.value[q] !== null) return
  picked.value[q] = option
  if (finished.value && right.value === props.questions.length) emit('perfect')
}
function retry() { picked.value = props.questions.map(() => null) }
</script>
<template>
  <section class="panel">
    <h2>Quick check</h2>
    <div v-for="(q, i) in questions" :key="q.ask" class="q" role="group" :aria-label="q.ask">
      <p><b>{{ q.ask }}</b></p>
      <button v-for="(o, j) in q.options" :key="o" :aria-disabled="picked[i] !== null"
        :class="{ right: picked[i] !== null && j === q.answer, wrong: picked[i] === j && j !== q.answer }" @click="pick(i, j)">
        {{ o }}<span v-if="picked[i] !== null && j === q.answer"> ✓</span><span v-else-if="picked[i] === j"> ✗</span>
      </button>
      <p v-if="picked[i] !== null" role="status">{{ q.why }}</p>
    </div>
    <p v-if="finished" class="row"><b>{{ right }} of {{ questions.length }} right.</b> <button v-if="right < questions.length" @click="retry">Try again</button><span v-else>Quiz star earned.</span></p>
  </section>
</template>
<style scoped>
.q { display: grid; gap: .45rem; margin: .9rem 0 1.4rem; justify-items: start; } .q p { max-width: 68ch; }
button { text-align: left; justify-content: flex-start; border-color: var(--rule); font-weight: 400; } [aria-disabled='true'] { cursor: default; }
.right { border-color: var(--good); background: #e2f4ec !important; font-weight: 600; } .wrong { border-color: var(--bad); background: #ffe6e2 !important; }
</style>
