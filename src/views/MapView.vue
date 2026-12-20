<script setup lang="ts">
import { computed } from 'vue'
import { LEVELS, LINES, PLANNED } from '../game/levels'
import { isOpen, progress, resetProgress, starsFor } from '../game/progress'

const stops = computed(() => LEVELS.map((l) => {
  const stars = starsFor(l.id)
  return { ...l, open: isOpen(l.id), passed: stars.lab, count: Object.values(stars).filter(Boolean).length, max: l.lab.kind === 'sim' ? 3 : 2 }
}))
const lines = computed(() => LINES.map((l) => { const list = stops.value.filter((s) => s.line === l.id); return { ...l, stops: list, passed: list.filter((s) => s.passed).length } }))
const passed = computed(() => stops.value.filter((s) => s.passed).length)
const next = computed(() => stops.value.find((s) => s.open && !s.passed))
function reset() { if (confirm('Erase all stars, scores and saved designs?')) resetProgress() }
</script>

<template>
  <section class="intro">
    <div>
      <h1>Build it. Break it. Learn why.</h1>
      <p>{{ LEVELS.length }} stops, from your first class to a system that survives launch day. Start on any line you like.</p>
    </div>
    <a v-if="next" class="button primary" :href="`#/stop/${next.id}`">{{ passed ? 'Continue' : 'Start' }}: {{ next.station }}</a>
    <a v-else class="button primary" href="#/arcade">Every stop passed. Try the arcade</a>
  </section>

  <div class="panel map">
    <section v-for="l in lines" :key="l.id" :style="{ '--line': l.color }" class="line">
      <h2><span>{{ l.name }}</span> <small class="num">{{ l.passed }} of {{ l.stops.length }}</small></h2>
      <ol>
        <li v-for="s in l.stops" :key="s.id" :class="{ passed: s.passed, here: s.id === next?.id, locked: !s.open }">
          <component :is="s.open ? 'a' : 'div'" :href="s.open ? `#/stop/${s.id}` : undefined">
            <i class="dot" aria-hidden="true">{{ s.passed ? '✓' : '' }}</i>
            <span class="text"><b>{{ s.station }}</b><span>{{ s.concept }}</span>
              <span v-if="s.open" class="stars" :aria-label="`${s.count} of ${s.max} stars`">{{ '★'.repeat(s.count) + '☆'.repeat(s.max - s.count) }}</span><span v-else>Locked</span></span>
          </component>
        </li>
      </ol>
    </section>
    <p class="soft final">To open the final exam, pass One goes down, Remember it and One loud user.</p>
  </div>

  <section class="below">
    <div><h2>Ideas for later</h2><p class="soft">Not built yet: {{ PLANNED.join(', ') }}.</p></div>
    <div>
      <h2>Settings</h2>
      <label><input v-model="progress.unlockAll" type="checkbox" /> Open every stop (useful for demos)</label>
      <button class="quiet" @click="reset">Erase my progress</button>
    </div>
  </section>
</template>

<style scoped>
.intro { display: flex; flex-wrap: wrap; gap: 1rem 2rem; align-items: end; justify-content: space-between; margin-bottom: 1.4rem; }
.intro p { margin-top: .5rem; font-size: 1.15rem; max-width: 52ch; }
.map { display: grid; gap: 1.7rem; padding: clamp(1rem, 2.4vw, 2rem); }
.line { display: grid; grid-template-columns: 165px minmax(0, 1fr); gap: 1rem; }
.line h2 { font-size: 1.45rem; padding-left: .7rem; border-left: 8px solid var(--line); align-self: start; } .line small { display: block; font: 400 .95rem/1.5 Barlow, sans-serif; color: var(--soft); }
ol { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); list-style: none; padding: 0; }
li { position: relative; } li + li::before { content: ''; position: absolute; z-index: 0; top: 10px; left: calc(-50% + 15px); width: calc(100% - 30px); height: 10px; background: var(--line); }
li a, li div { position: relative; display: grid; justify-items: center; gap: .4rem; padding: 0 .35rem; color: var(--ink); text-decoration: none; text-align: center; border-radius: 6px; }
.dot { display: grid; place-items: center; width: 30px; height: 30px; border-radius: 50%; border: 5px solid var(--ink); background: #fff; font: 700 14px/1 Barlow, sans-serif; color: #fff; } .passed .dot { background: var(--line); } .locked .dot { border-color: #8b9b9f; }
.here .dot { box-shadow: 0 0 0 4px #fff, 0 0 0 8px var(--line); } .text { display: grid; font-size: .95rem; line-height: 1.3; color: var(--soft); margin-top: .25rem; } .text b { font: 700 1.25rem/1.1 var(--display); color: var(--ink); } .locked .text b { color: #5d6f74; } a:hover b { text-decoration: underline; } .stars { color: var(--warn); }
.final { border-top: 1px solid var(--rule); padding-top: .9rem; }
.below { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr)); gap: 2rem; margin-top: 2rem; } .below h2 { margin-bottom: .4rem; } .below label { display: block; } .below button { padding-left: 0; }
@media (max-width: 900px) {
  .line { grid-template-columns: minmax(0, 1fr); } ol { grid-template-columns: minmax(0, 1fr); }
  li { padding-bottom: 1.1rem; } li + li::before { top: auto; bottom: calc(100% - 4px); left: 10px; width: 10px; height: calc(100% - 22px); }
  li a, li div { grid-template-columns: 30px 1fr; justify-items: start; text-align: left; padding: 0; gap: .9rem; } .text { margin: 0; }
}
</style>
