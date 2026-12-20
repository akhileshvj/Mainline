<script setup lang="ts">
import type { Stars } from '../game/progress'
defineProps<{ stars: Stars; sim: boolean }>()
</script>
<template>
  <ul>
    <li :class="{ on: stars.lab }">{{ stars.lab ? '★' : '☆' }} Passed</li>
    <li v-if="sim" :class="{ on: stars.thrifty }">{{ stars.thrifty ? '★' : '☆' }} Thrifty</li>
    <li :class="{ on: stars.quiz }">{{ stars.quiz ? '★' : '☆' }} Quiz</li>
  </ul>
</template>
<style scoped>
ul { display: flex; gap: .9rem; list-style: none; padding: 0; color: var(--soft); white-space: nowrap; }
.on { color: var(--good); font-weight: 600; }
</style>
