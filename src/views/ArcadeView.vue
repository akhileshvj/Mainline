<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue'
import { LEVELS } from '../game/levels'
import { INCIDENTS } from '../game/incidents'
import { best, progress } from '../game/progress'
import { shuffle } from '../game/shuffle'

const game = ref<'menu' | 'rush' | 'oncall' | 'over'>('menu')
const last = ref<{ game: 'rush' | 'oncall'; score: number; record: boolean } | null>(null)
const score = ref(0)

// Name that idea: 60 seconds, and a streak is worth more.
const SECONDS = 60
const left = ref(SECONDS)
const streak = ref(0)
const round = ref<{ clue: string; options: string[]; answer: string } | null>(null)
const note = ref('')
let queue: typeof LEVELS = []
let timer = 0
const ideas = LEVELS.filter((l) => l.id !== 'launch-day')
function deal() {
  if (!queue.length) queue = shuffle(ideas)
  const l = queue.pop()!
  round.value = { clue: l.clue, answer: l.concept, options: shuffle([l.concept, ...shuffle(ideas.filter((x) => x !== l)).slice(0, 3).map((x) => x.concept)]) }
}
function startRush() {
  game.value = 'rush'; score.value = 0; streak.value = 0; note.value = ''; queue = []
  deal()
  const ends = Date.now() + SECONDS * 1000
  left.value = SECONDS
  timer = window.setInterval(() => { left.value = Math.max(0, Math.ceil((ends - Date.now()) / 1000)); if (!left.value) finish('rush') }, 200)
}
function answer(o: string) {
  const r = round.value!
  if (o === r.answer) { streak.value++; const points = 10 + Math.min(4, streak.value - 1) * 5; score.value += points; note.value = `+${points}` }
  else { streak.value = 0; note.value = `That was: ${r.answer}` }
  deal()
}

// On call: three mistakes and the shift is over.
const lives = ref(3)
const shift = ref<typeof INCIDENTS>([])
const at = ref(0)
const order = ref<number[]>([])
const chosen = ref<number | null>(null)
const incident = computed(() => shift.value[at.value])
function startCall() { game.value = 'oncall'; score.value = 0; lives.value = 3; shift.value = shuffle(INCIDENTS); at.value = 0; chosen.value = null; order.value = shuffle([0, 1, 2]) }
function act(i: number) {
  if (chosen.value !== null) return
  chosen.value = i
  if (i === incident.value.answer) score.value++; else lives.value--
}
function nextIncident() {
  if (!lives.value || at.value + 1 >= shift.value.length) return finish('oncall')
  at.value++; chosen.value = null; order.value = shuffle([0, 1, 2])
}

function finish(g: 'rush' | 'oncall') { clearInterval(timer); last.value = { game: g, score: score.value, record: best(g, score.value) }; game.value = 'over' }
function quit() { clearInterval(timer); game.value = 'menu' }
onUnmounted(() => clearInterval(timer))
</script>

<template>
  <div class="arcade">
    <template v-if="game === 'menu' || game === 'over'">
      <h1>Arcade</h1>
      <p v-if="game === 'over' && last" class="panel score" role="status"><b>{{ last.game === 'rush' ? `${last.score} points` : `${last.score} of ${INCIDENTS.length} incidents solved` }}</b> {{ last.record ? 'A new personal best.' : '' }}</p>
      <div class="games">
        <section class="panel"><h2>Name that idea</h2><p>Read the clue and pick the idea it describes. You have 60 seconds, and a streak is worth extra points.</p><p class="soft num">Best: {{ progress.best.rush ?? 0 }} points</p><button class="primary" @click="startRush">Play Name that idea</button></section>
        <section class="panel"><h2>On call</h2><p>Your pager goes off. Read the signs and choose the fix. Three mistakes end your shift.</p><p class="soft num">Best: {{ progress.best.oncall ?? 0 }} of {{ INCIDENTS.length }} incidents</p><button class="primary" @click="startCall">Play On call</button></section>
      </div>
    </template>

    <section v-else-if="game === 'rush' && round" class="panel play">
      <div class="row num top"><b>{{ left }} s</b><b>{{ score }} points</b><span>Streak: {{ streak }}</span><button class="quiet" @click="quit">Stop</button></div>
      <div class="time"><i :style="{ width: `${(left / SECONDS) * 100}%` }" /></div>
      <h2 class="clue">{{ round.clue }}</h2>
      <div class="options"><button v-for="o in round.options" :key="o" @click="answer(o)">{{ o }}</button></div>
      <p class="note" role="status">{{ note }}</p>
    </section>

    <section v-else-if="incident" class="panel play">
      <div class="row num top"><b>Incident {{ at + 1 }} of {{ shift.length }}</b><span>{{ score }} solved</span><span>Mistakes left: {{ lives }}</span><button class="quiet" @click="quit">Stop</button></div>
      <h2 class="clue">{{ incident.title }}</h2>
      <ul><li v-for="s in incident.signs" :key="s">{{ s }}</li></ul>
      <div class="options"><button v-for="i in order" :key="i" :aria-disabled="chosen !== null" :class="{ right: chosen !== null && i === incident.answer, wrong: chosen === i && i !== incident.answer }" @click="act(i)">{{ incident.actions[i] }}</button></div>
      <div v-if="chosen !== null" role="status" class="why"><p><b :class="chosen === incident.answer ? 'good' : 'bad'">{{ chosen === incident.answer ? 'Solved.' : 'That did not help.' }}</b> {{ incident.why }}</p><button class="primary" @click="nextIncident">{{ lives && at + 1 < shift.length ? 'Next incident' : 'End the shift' }}</button></div>
    </section>
  </div>
</template>

<style scoped>
.arcade { display: grid; gap: 1.2rem; max-width: 980px; margin: 0 auto; } .games { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr)); gap: 1.2rem; } .games section { display: grid; gap: .7rem; align-content: start; justify-items: start; } .score { font-size: 1.2rem; }
.play { display: grid; gap: 1.1rem; } .top { gap: 1.6rem; } .top .quiet { margin-left: auto; } .clue { font-size: clamp(1.6rem, 3.5vw, 2.2rem); min-height: 2.2em; } .options { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr)); gap: .7rem; } .options button { min-height: 3.6rem; }
.time { height: 10px; background: var(--ground); } .time i { display: block; height: 100%; background: var(--action); transition: width .2s linear; } .note { min-height: 1.7rem; font-weight: 600; } .play ul { padding-left: 1.2rem; font-size: 1.1rem; } .why { display: grid; gap: .7rem; justify-items: start; }
.right { background: #e2f4ec !important; border-color: var(--good); } .wrong { background: #ffe6e2 !important; border-color: var(--bad); }
</style>
