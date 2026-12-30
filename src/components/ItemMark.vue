<template>
  <paper-hole
    v-if="settings.selectedThemeId === 'poke'"
    :number="number"
    :open="done"
    :tomato="done"
  />

  <!-- 形狀和顏色寫在 styles/looks.css，每個主題不一樣 -->
  <span v-else class="mark" :class="{ 'mark--done': done }">
    <template v-if="text">{{ text }}</template>
    <v-icon v-else icon="mdi-check-bold" size="1.15em" />
  </span>
</template>

<script setup>
import { computed } from 'vue'
import PaperHole from '@/components/PaperHole.vue'
import { useSettingsStore } from '@/stores/settings'

const props = defineProps({
  // 第幾個事項
  number: { type: Number, required: true },
  // 完成了沒
  done: Boolean,
})

const settings = useSettingsStore()

const text = computed(() => {
  const { getMark } = settings.selectedTheme
  if (getMark) return getMark(props.number, props.done)
  return props.done ? '' : String(props.number)
})
</script>
