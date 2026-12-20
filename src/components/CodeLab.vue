<script setup lang="ts">
import { computed, reactive, shallowRef, watch } from 'vue'
import { runCode, splitCode, type CodeLab, type CodeResult } from '../engine/code'
const props = defineProps<{ lab: CodeLab }>()
const emit = defineEmits<{ pass: [] }>()
const parts = splitCode(props.lab.code)
const picks = reactive<Record<string, number>>(Object.fromEntries(Object.keys(props.lab.slots).map((k) => [k, -1])))
const ready = computed(() => Object.values(picks).every((p) => p >= 0))
const result = shallowRef<CodeResult | null>(null)
watch(picks, () => { result.value = null })
function run() {
  result.value = runCode(props.lab, { ...picks })
  if (result.value.passed) emit('pass')
}
const number = (slot: string) => parts.filter((p) => p.slot).findIndex((p) => p.text === slot) + 1
</script>
<template>
  <section class="panel">
    <details><summary>Helper code you can use</summary><pre>{{ lab.given }}</pre></details>
    <pre class="code"><template v-for="(p, i) in parts" :key="i"><select v-if="p.slot" v-model="picks[p.text]" :class="{ empty: picks[p.text] < 0 }" :aria-label="`Gap ${number(p.text)}`"><option :value="-1" disabled>choose…</option><option v-for="(o, j) in lab.slots[p.text].options" :key="o" :value="j">{{ o || '(nothing)' }}</option></select><template v-else>{{ p.text }}</template></template></pre>
    <div class="row"><button class="primary" :disabled="!ready" @click="run">Run the code</button><span v-if="!ready" class="soft">Fill every gap first.</span></div>
    <div aria-live="polite">
      <div v-if="result" class="out" :class="result.passed ? 'pass' : 'fail'">
        <h3>{{ result.passed ? 'Passed' : 'Not yet' }}</h3>
        <ul><li v-for="c in result.checks" :key="c.label"><b :class="c.ok ? 'good' : 'bad'">{{ c.ok ? '✓' : '✗' }}</b> {{ c.label }}</li></ul>
        <p v-if="result.error" class="bad">The code stopped with an error: {{ result.error }}</p>
        <template v-if="result.log.length"><h3>Output</h3><pre>{{ result.log.join('\n') }}</pre></template>
      </div>
    </div>
  </section>
</template>
<style scoped>
.panel { display: grid; gap: 1rem; min-width: 0; } summary { cursor: pointer; font-weight: 600; width: fit-content; }
pre { margin: .4rem 0 0; padding: .9rem 1rem; overflow-x: auto; background: var(--board); border: 1px solid var(--rule); border-radius: 6px; font: .95rem/1.6 ui-monospace, Menlo, Consolas, monospace; }
.code { margin: 0; background: var(--ink); color: #e9f0f0; border: 0; line-height: 2.1; }
select { font: inherit; line-height: 1.4; padding: .15rem .3rem; border: 2px solid #7ea2ff; border-radius: 5px; background: #fff; color: var(--ink); max-width: min(100%, 34rem); } .empty { background: #fff1cf; border-color: var(--warn-fill); }
ul { list-style: none; padding: 0; margin: .3rem 0 .8rem; } .out { border-left: 6px solid var(--bad); padding-left: 1rem; } .out.pass { border-color: var(--good); }
</style>
