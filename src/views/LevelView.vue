<script setup lang="ts">
import { computed } from 'vue'
import { LEVELS, LINES, type Level } from '../game/levels'
import { award, isOpen, progress, starsFor } from '../game/progress'
import SimPanel from '../components/SimPanel.vue'
import LruLab from '../components/LruLab.vue'
import RingLab from '../components/RingLab.vue'
import BloomLab from '../components/BloomLab.vue'
import PubSubLab from '../components/PubSubLab.vue'
import LogLab from '../components/LogLab.vue'
import IndexLab from '../components/IndexLab.vue'
import QuorumLab from '../components/QuorumLab.vue'
import ShardLab from '../components/ShardLab.vue'
import CodeLab from '../components/CodeLab.vue'
import SortLab from '../components/SortLab.vue'
import Quiz from '../components/Quiz.vue'
import Stars from '../components/Stars.vue'

const props = defineProps<{ level: Level }>()
const line = computed(() => LINES.find((l) => l.id === props.level.line)!)
const index = LEVELS.indexOf(props.level)
const next = LEVELS[index + 1]
const stars = computed(() => starsFor(props.level.id))
const WIDGETS = { lru: LruLab, ring: RingLab, bloom: BloomLab, pubsub: PubSubLab, log: LogLab, index: IndexLab, quorum: QuorumLab, shard: ShardLab }
</script>

<template>
  <div class="stop" :style="{ '--line': line.color }">
    <header>
      <div><h1>{{ level.station }}</h1><p>{{ level.concept }}</p></div>
      <Stars :stars="stars" :sim="level.lab.kind === 'sim'" />
    </header>
    <div class="cols">
      <article>
        <p class="story">{{ level.story }}</p>
        <dl><template v-for="i in level.ideas" :key="i.term"><dt>{{ i.term }}</dt><dd>{{ i.text }}</dd></template></dl>
        <h3>In real systems</h3>
        <p>{{ level.realWorld }}</p>
      </article>
      <div class="lab">
        <div class="task">
          <h2>{{ level.lab.task }}</h2>
          <template v-if="level.lab.kind === 'sim'">
            <p>
              Goal: {{ level.lab.goal.success * 100 }}% of requests succeed, 95% of answers within {{ level.lab.goal.p95 }} ms, for ${{ level.lab.goal.budget }} or less.
              Thrift star: ${{ level.lab.thrifty }} or less.
            </p>
            <details><summary>Show a hint</summary><p>{{ level.lab.hint }}</p></details>
          </template>
        </div>
        <SimPanel v-if="level.lab.kind === 'sim'" :lab="level.lab" :start="level.lab.start" :saved="progress.designs[level.id]" :parts="level.lab.parts" :max-rate="1200"
          @save="progress.designs[level.id] = $event" @result="$event.passed && award(level.id, { lab: true, thrifty: level.lab.kind === 'sim' && $event.cost <= level.lab.thrifty })" />
        <CodeLab v-else-if="level.lab.kind === 'code'" :lab="level.lab" @pass="award(level.id, { lab: true })" />
        <SortLab v-else-if="level.lab.kind === 'sort'" :lab="level.lab" @pass="award(level.id, { lab: true })" />
        <component :is="WIDGETS[level.lab.kind]" v-else @pass="award(level.id, { lab: true })" />
        <Quiz :questions="level.quiz" @perfect="award(level.id, { quiz: true })" />
        <div class="row">
          <a v-if="next && stars.lab && isOpen(next.id)" class="button primary" :href="`#/stop/${next.id}`">Next stop: {{ next.station }}</a>
          <a class="button" href="#/">Back to the map</a>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
header { display: flex; flex-wrap: wrap; gap: .5rem 2rem; justify-content: space-between; align-items: end; padding-bottom: .8rem; margin-bottom: 1.3rem; border-bottom: 8px solid var(--line); }
header p { font-size: 1.15rem; }
.cols { display: grid; grid-template-columns: minmax(280px, 350px) minmax(0, 1fr); gap: 2rem; align-items: start; }
.story { font-size: 1.15rem; } dl { margin: 1.2rem 0; } dt { font: 700 1.25rem/1.2 var(--display); margin-top: .9rem; } h3 { margin-bottom: .2rem; }
.lab { display: grid; gap: 1.3rem; min-width: 0; } .task { display: grid; gap: .35rem; } summary { cursor: pointer; font-weight: 600; width: fit-content; }
@media (max-width: 980px) { .cols { grid-template-columns: minmax(0, 1fr); } }
</style>
