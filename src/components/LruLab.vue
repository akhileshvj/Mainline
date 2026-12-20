<script setup lang="ts">
import { ref } from 'vue'
import { LRU } from '../engine/lru'
const emit = defineEmits<{ pass: [] }>()
const ITEMS = ['🍎 apple', '🍌 banana', '🍇 grape', '🥝 kiwi', '🍋 lemon', '🥭 mango', '🍐 pear', '🍓 berry']
const cache = new LRU<string, true>(4)
const slots = ref<string[]>([])       // fixed positions, so the screen never gives the order away
const log = ref<{ item: string; note: string }[]>([])
const asking = ref<string | null>(null)
const streak = ref(0)
const message = ref('')
const passed = ref(false)

/** Runs requests that need no decision, then stops when something must be evicted. */
function advance() {
  for (let safety = 0; safety < 20; safety++) {
    const inside = slots.value.length === 4 && Math.random() < 0.6 && log.value[0]?.note !== 'hit' || safety < 1 && slots.value.length === 4
    const pool = inside ? slots.value : ITEMS.filter((i) => !slots.value.includes(i))
    const item = pool[Math.floor(Math.random() * pool.length)]
    if (cache.get(item)) { log.value.unshift({ item, note: 'hit' }); continue }
    if (cache.size < 4) { cache.set(item, true); slots.value.push(item); log.value.unshift({ item, note: 'stored' }); continue }
    asking.value = item
    return
  }
}
function evict(choice: string) {
  const item = asking.value
  if (!item) return
  const correct = cache.keys().at(-1)!
  if (choice === correct) {
    streak.value++
    message.value = `Right. ${choice} had waited the longest.`
    if (streak.value >= 5 && !passed.value) { passed.value = true; emit('pass') }
  } else {
    streak.value = 0
    message.value = `Not that one. ${correct} had waited the longest, so it goes.`
  }
  cache.set(item, true)
  slots.value[slots.value.indexOf(correct)] = item
  log.value.unshift({ item, note: `replaced ${correct}` })
  asking.value = null
  advance()
}
advance()
</script>
<template>
  <section class="panel lru">
    <p class="ask"><b>{{ asking }}</b> was requested, but the cache is full. Which item should go?</p>
    <div class="slots"><button v-for="s in slots" :key="s" @click="evict(s)">{{ s }}</button></div>
    <p role="status" class="msg">{{ message || 'Read the request history to see which was used longest ago.' }}</p>
    <p><b>{{ passed ? 'Passed. Keep playing if you like.' : `${streak} of 5 in a row` }}</b></p>
    <h3>Requests, newest first</h3>
    <ol><li v-for="(l, i) in log.slice(0, 14)" :key="log.length - i"><b>{{ l.item }}</b> <span class="soft">{{ l.note }}</span></li></ol>
  </section>
</template>
<style scoped>
.lru { display: grid; gap: .8rem; } .ask { font-size: 1.2rem; }
.slots { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: .7rem; } .slots button { min-height: 5rem; font-size: 1.15rem; }
.msg { min-height: 1.6rem; } ol { list-style: none; padding: 0; columns: 2 220px; }
</style>
