<script setup lang="ts">
import { computed, ref } from 'vue'
import Tasks from './Tasks.vue'
const emit = defineEmits<{ pass: [] }>()
const TOPICS = ['orders', 'refunds']
interface Service { name: string; topics: string[]; online: boolean; inbox: string[]; held: string[]; missed: number }
const services = ref<Service[]>(['Email', 'Stock', 'Analytics'].map((name) => ({ name, topics: [], online: true, inbox: [], held: [], missed: 0 })))
const durable = ref(false)
const count = ref(0)
const last = ref('')
const flash = ref<{ id: number; topic: string } | null>(null)
const done = ref({ copies: false, lost: false, kept: false })

function toggle(s: Service, t: string) { s.topics = s.topics.includes(t) ? s.topics.filter((x) => x !== t) : [...s.topics, t] }
function publish(topic: string) {
  const id = ++count.value
  const event = `${topic === 'orders' ? 'Order' : 'Refund'} #${id}`
  const interested = services.value.filter((s) => s.topics.includes(topic))
  let got = 0
  for (const s of interested) {
    if (s.online) { s.inbox.unshift(event); got++ } else if (durable.value) s.held.push(event)
    else { s.missed++; done.value.lost = true }
  }
  if (got >= 2) done.value.copies = true
  last.value = interested.length ? `${event} went to ${interested.length} ${interested.length === 1 ? 'subscriber' : 'subscribers'}.` : `${event} was published, but nobody is subscribed to ${topic}. The publisher does not notice.`
  flash.value = { id, topic }
}
function power(s: Service) {
  s.online = !s.online
  if (s.online && s.held.length) {
    last.value = `${s.name} is back and received ${s.held.length} saved ${s.held.length === 1 ? 'event' : 'events'}.`
    s.inbox.unshift(...s.held.splice(0).reverse())
    done.value.kept = true
  } else if (s.online && s.missed) last.value = `${s.name} is back. Anything sent while it was away is gone.`
}
const tasks = computed(() => [
  { text: 'Subscribe two services to the same topic and publish, so both get a copy.', done: done.value.copies },
  { text: 'Switch a subscriber off and publish. Its event is lost.', done: done.value.lost },
  { text: 'Turn on durable subscriptions. Switch a subscriber off, publish, then bring it back.', done: done.value.kept },
])
const y = (i: number) => 60 + i * 100
</script>
<template>
  <section class="panel">
    <Tasks :tasks="tasks" @pass="emit('pass')" />
    <div class="row"><button v-for="t in TOPICS" :key="t" class="primary" @click="publish(t)">Publish to {{ t }}</button><label><input v-model="durable" type="checkbox" /> Durable subscriptions</label></div>
    <p class="last" role="status">{{ last || 'The shop publishes events. Choose who listens below.' }}</p>
    <svg viewBox="0 0 640 320" role="img" aria-label="The shop publishes to topics, and topics deliver to subscribed services">
      <g v-for="(t, i) in TOPICS" :key="t">
        <path :d="`M120 160L270 ${110 + i * 100}`" />
        <g v-for="(s, j) in services" :key="s.name"><path v-if="s.topics.includes(t)" :d="`M370 ${110 + i * 100}L510 ${y(j)}`" :class="{ off: !s.online }" /></g>
      </g>
      <g v-if="flash" :key="flash.id" class="dots">
        <circle r="8"><animateMotion dur=".4s" fill="freeze" :path="`M120 160L270 ${110 + TOPICS.indexOf(flash.topic) * 100}`" /></circle>
      </g>
      <rect x="10" y="132" width="110" height="56" rx="7" /><text x="65" y="166">Shop</text>
      <g v-for="(t, i) in TOPICS" :key="t"><rect x="270" :y="84 + i * 100" width="100" height="52" rx="26" class="topic" :class="{ hot: flash?.topic === t }" /><text x="320" :y="116 + i * 100" class="light">{{ t }}</text></g>
      <g v-for="(s, j) in services" :key="s.name" :class="{ down: !s.online }"><rect x="510" :y="y(j) - 30" width="120" height="60" rx="7" /><text x="570" :y="y(j) - 3">{{ s.name }}</text><text x="570" :y="y(j) + 18" class="small">{{ s.online ? `${s.inbox.length} received` : s.held.length ? `off, ${s.held.length} waiting` : 'off' }}</text></g>
    </svg>
    <div class="services">
      <div v-for="s in services" :key="s.name">
        <h3>{{ s.name }}</h3>
        <label v-for="t in TOPICS" :key="t"><input type="checkbox" :checked="s.topics.includes(t)" @change="toggle(s, t)" /> Subscribe to {{ t }}</label>
        <button @click="power(s)">{{ s.online ? 'Switch off' : 'Bring back' }}</button>
        <p class="soft num">{{ s.inbox.slice(0, 3).join(', ') || 'Nothing received yet' }}<template v-if="s.missed">. Lost: {{ s.missed }}</template></p>
      </div>
    </div>
  </section>
</template>
<style scoped>
.panel { display: grid; gap: 1rem; } .last { min-height: 1.7rem; } svg { width: 100%; max-width: 760px; } path { stroke: #8fa3a7; stroke-width: 3; fill: none; } path.off { stroke-dasharray: 6 6; }
rect { fill: #fff; stroke: var(--ink); stroke-width: 2; } .topic { fill: var(--ink); } .hot { fill: var(--action); } text { text-anchor: middle; font: 600 17px Barlow, sans-serif; fill: var(--ink); } .light { fill: #fff; } .small { font: 14px Barlow, sans-serif; } .down rect { fill: #d5dcdc; stroke-dasharray: 6 5; } .dots circle { fill: var(--action); }
.services { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 1.2rem; } .services > div { display: grid; gap: .3rem; align-content: start; justify-items: start; }
</style>
