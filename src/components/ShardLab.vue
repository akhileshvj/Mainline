<script setup lang="ts">
import { computed, ref } from 'vue'
import { KEYS, PIECES, makeOrders, measure } from '../game/shards'
import Tasks from './Tasks.vue'
const emit = defineEmits<{ pass: [] }>()
const star = ref(false)
const choice = ref('day')
const orders = computed(() => makeOrders(star.value))
const key = computed(() => KEYS.find((k) => k.id === choice.value)!)
const result = computed(() => measure(orders.value, key.value))
const loads = computed(() => result.value.loads)
const hottest = computed(() => result.value.hottest)
const spread = computed(() => result.value.together)
const good = computed(() => result.value.good)
const done = ref({ key: false, star: false })
function choose(id: string) { choice.value = id; judge() }
function judge() { if (good.value) { if (star.value) done.value.star = true; else if (choice.value === 'customer') done.value.key = true } }
function toggleStar() { star.value = !star.value; judge() }
const tasks = computed(() => [
  { text: 'Find the simplest key with even load where one customer\'s orders are all on one shard.', done: done.value.key },
  { text: 'Let the celebrity in, then fix the hot shard.', done: done.value.star },
])
</script>
<template>
  <section class="panel">
    <Tasks :tasks="tasks" @pass="emit('pass')" />
    <div><h3>Shard key</h3><div class="row keys"><button v-for="k in KEYS" :key="k.id" :aria-pressed="choice === k.id" @click="choose(k.id)">{{ k.label }}</button></div></div>
    <label><input type="checkbox" :checked="star" @change="toggleStar" /> A celebrity customer places 45% of all orders</label>
    <div class="bars"><div v-for="(n, i) in loads" :key="i" class="num"><span>Shard {{ i + 1 }}</span><span class="bar"><i :class="{ hot: n > 650 }" :style="{ width: `${(n / orders.length) * 100}%` }" /></span><span>{{ n }}</span></div></div>
    <ul role="status">
      <li><b :class="hottest <= 1.3 ? 'good' : 'bad'">{{ hottest <= 1.3 ? '✓' : '✗' }}</b> The busiest shard has {{ hottest.toFixed(1) }} times its fair share (aim for 1.3 or less)</li>
      <li><b :class="spread ? 'good' : 'bad'">{{ spread ? '✓' : '✗' }}</b> {{ spread ? 'An ordinary customer\'s orders are on one shard' : 'Finding one customer\'s orders means asking several shards' }}</li>
    </ul>
    <p v-if="choice === 'day'">Every order today has the same date, so they all land together.</p>
    <p v-else-if="choice === 'country'">There are few countries and one of them is huge, so the load is lopsided.</p>
    <p v-else-if="choice === 'order'">The load is even, but each customer is scattered everywhere.</p>
    <p v-else-if="choice === 'salted'">The celebrity's orders are spread over {{ PIECES }} different keys. Reading that one customer now means asking several shards, which is a fair price for the few who need it.</p>
    <p v-else-if="star">One customer is one key, and one key cannot be split. That shard is stuck with all of it.</p>
    <p v-else>There are many customers of similar size, so they spread out well.</p>
  </section>
</template>
<style scoped>
.panel { display: grid; gap: 1rem; } .keys { margin-top: .5rem; } [aria-pressed='true'] { background: var(--ink) !important; color: #fff; } .bars { display: grid; gap: .5rem; } .bars > div { display: grid; grid-template-columns: 4.5rem 1fr 3.5rem; gap: .7rem; align-items: center; } .bar { height: 26px; background: var(--ground); } .bar i { display: block; height: 100%; background: var(--good); transition: width .3s; } .hot { background: var(--bad) !important; } ul { list-style: none; padding: 0; }
</style>
