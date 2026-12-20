<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { LEVELS } from './game/levels'
import { isOpen, maxXp, rank, xp } from './game/progress'
import MapView from './views/MapView.vue'
import LevelView from './views/LevelView.vue'
import ArcadeView from './views/ArcadeView.vue'
import SandboxView from './views/SandboxView.vue'

const hash = ref(location.hash)
const update = () => { hash.value = location.hash; window.scrollTo(0, 0) }
onMounted(() => addEventListener('hashchange', update))
onUnmounted(() => removeEventListener('hashchange', update))
const level = computed(() => {
  const id = hash.value.match(/^#\/stop\/(.+)$/)?.[1]
  return LEVELS.find((l) => l.id === id && isOpen(l.id))
})
</script>

<template>
  <header>
    <a class="brand" href="#/" aria-label="Mainline, back to the map">
      <svg viewBox="0 0 44 24" width="44" height="24" aria-hidden="true"><path d="M0 12h44" stroke="#7ea2ff" stroke-width="6" /><circle cx="22" cy="12" r="8" fill="#fff" stroke="#12262e" stroke-width="4" /></svg>
      Mainline
    </a>
    <nav><a href="#/">Map</a><a href="#/arcade">Arcade</a><a href="#/sandbox">Sandbox</a></nav>
    <p class="rank num"><b>{{ rank }}</b> <span>{{ xp }} / {{ maxXp }} XP</span></p>
  </header>
  <main>
    <LevelView v-if="level" :key="level.id" :level="level" />
    <SandboxView v-else-if="hash === '#/sandbox'" />
    <ArcadeView v-else-if="hash === '#/arcade'" />
    <MapView v-else />
  </main>
</template>

<style scoped>
header { display: flex; flex-wrap: wrap; align-items: center; gap: .4rem 1.5rem; padding: .6rem clamp(1rem, 3vw, 2.2rem); background: var(--ink); color: #fff; }
header a { color: #fff; text-decoration: none; }
.brand { display: flex; align-items: center; gap: .6rem; font: 700 1.6rem/1 var(--display); }
nav { display: flex; gap: .3rem; }
nav a { padding: .4rem .7rem; border-radius: 6px; font-weight: 600; }
nav a:hover { background: #ffffff22; }
.rank { margin-left: auto; white-space: nowrap; }
.rank span { opacity: .8; margin-left: .4rem; }
main { max-width: 1480px; margin: 0 auto; padding: clamp(1rem, 2.5vw, 2rem) clamp(1rem, 3vw, 2.2rem) 4rem; }
:focus-visible { outline-color: #fff; }
main :focus-visible { outline-color: var(--action); }
</style>
