<script setup lang="ts">
import SimPanel from '../components/SimPanel.vue'
import { progress } from '../game/progress'
import type { Design } from '../engine/types'

const start: Design = {
  nodes: [{ id: 'users', type: 'client', x: 80, y: 260 }, { id: 'lb-1', type: 'lb', x: 260, y: 260 }, { id: 'server-1', type: 'server', x: 460, y: 160 }, { id: 'server-2', type: 'server', x: 460, y: 360 }, { id: 'cache-1', type: 'cache', x: 660, y: 260 }, { id: 'db-1', type: 'db', x: 860, y: 260 }],
  edges: [{ from: 'users', to: 'lb-1' }, { from: 'lb-1', to: 'server-1' }, { from: 'lb-1', to: 'server-2' }, { from: 'server-1', to: 'cache-1' }, { from: 'server-2', to: 'cache-1' }, { from: 'cache-1', to: 'db-1' }],
}
</script>
<template>
  <h1>Sandbox</h1>
  <p class="lead">No goals and no budget. Raise the traffic, select a server and switch it off, and see what gives way first.</p>
  <SimPanel :start="start" :saved="progress.designs.sandbox" :parts="['limiter', 'lb', 'server', 'cache', 'queue', 'worker', 'db']" :max-rate="2000" @save="progress.designs.sandbox = $event" />
</template>
<style scoped>.lead { margin: .4rem 0 1.2rem; max-width: 65ch; }</style>
