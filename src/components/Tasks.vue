<script setup lang="ts">
import { computed, watch } from 'vue'
const props = defineProps<{ tasks: { text: string; done: boolean }[] }>()
const emit = defineEmits<{ pass: [] }>()
const all = computed(() => props.tasks.every((t) => t.done))
watch(all, (now) => { if (now) emit('pass') })
</script>
<template>
  <div role="status">
    <ol><li v-for="(t, i) in tasks" :key="t.text" :class="{ good: t.done }">{{ t.done ? '✓' : `${i + 1}.` }} {{ t.text }}</li></ol>
    <p v-if="all" class="good"><b>Passed.</b></p>
  </div>
</template>
<style scoped>ol { list-style: none; padding: 0; }</style>
