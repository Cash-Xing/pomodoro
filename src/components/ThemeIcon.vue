<template>
  <svg aria-hidden="true" class="theme-icon" viewBox="0 0 48 48">
    <path
      v-for="(part, idx) in icon"
      :key="idx"
      :d="part.path"
      :fill="part.width ? 'none' : part.color"
      :stroke="part.width ? part.color : 'none'"
      stroke-linecap="round"
      stroke-linejoin="round"
      :stroke-width="part.width"
    />
  </svg>
</template>

<script setup>
defineProps({
  // constants/themeIcons.js 裡的圖
  icon: { type: Array, required: true },
})
</script>

<style scoped>
.theme-icon {
  display: block;
}
</style>
