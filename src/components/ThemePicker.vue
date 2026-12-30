<template>
  <v-menu v-model="isOpen" :close-on-content-click="false" location="bottom end" offset="8">
    <template #activator="{ props: menuProps }">
      <v-btn
        v-bind="menuProps"
        :aria-label="`切換主題，目前是${settings.selectedTheme.name}`"
        class="picker-btn"
      >
        <theme-icon class="picker-btn-icon" :icon="settings.selectedTheme.icon" />
        <span class="picker-btn-text">主題</span>
      </v-btn>
    </template>

    <div aria-label="主題" class="picker" role="group">
      <button
        v-for="theme in THEMES"
        :key="theme.id"
        :aria-busy="theme.id === loadingId"
        :aria-pressed="theme.id === settings.selectedThemeId"
        class="tile"
        type="button"
        @click="onThemeClick(theme)"
      >
        <span class="tile-icon" :style="{ background: theme.palettes.light.colors.background }">
          <theme-icon :icon="theme.icon" />
        </span>
        {{ theme.name }}
      </button>

      <p v-if="failedName" class="picker-error" role="alert">
        「{{ failedName }}」載入失敗，請確認網路，重新整理後再試一次
      </p>
    </div>
  </v-menu>
</template>

<script setup>
import { ref } from 'vue'
import ThemeIcon from '@/components/ThemeIcon.vue'
import { THEMES } from '@/constants/themes'
import { useSettingsStore } from '@/stores/settings'
import { loadFonts } from '@/utils/loadFonts'

const settings = useSettingsStore()

const isOpen = ref(false)
// 正在下載的主題 id
const loadingId = ref('')
// 下載失敗的主題名稱
const failedName = ref('')

// 選單不會關掉，可以連續試好幾個
const onThemeClick = async (theme) => {
  loadingId.value = theme.id
  failedName.value = ''

  try {
    // 先下載好再換，才不會看到空白的畫面
    await Promise.all([theme.load(), loadFonts(theme.fonts)])
    // 下載的時候可能又選了別的
    if (loadingId.value === theme.id) settings.selectedThemeId = theme.id
  } catch {
    if (loadingId.value === theme.id) failedName.value = theme.name
  } finally {
    if (loadingId.value === theme.id) loadingId.value = ''
  }
}
</script>

<style scoped>
.picker-btn {
  font-family: var(--v-font-heading);
  font-weight: var(--heading-weight);
}

.picker-btn-icon {
  width: 28px;
  height: 28px;
}

.picker-btn-text {
  margin-left: 6px;
}

.picker {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 4px;
  width: min(480px, 100vw - 24px);
  padding: 10px;
  border-radius: 14px;
  /* 選單不跟著主題換顏色，在哪個主題上面都看得清楚 */
  background: #fff;
  color: #1c1b1f;
  box-shadow: 0 12px 32px rgb(0 0 0 / 0.35);
}

.tile {
  display: grid;
  gap: 6px;
  justify-items: center;
  padding: 8px 0;
  border: 0;
  border-radius: 10px;
  background: none;
  color: inherit;
  cursor: pointer;
  font-family: var(--v-font-body);
  font-size: clamp(0.75rem, 3.4vw, 0.9375rem);
  line-height: 1.3;
  white-space: nowrap;
}

.tile:hover {
  background: #ededf0;
}

.tile:focus-visible {
  outline: 3px solid #1c1b1f;
  outline-offset: -3px;
}

.tile[aria-pressed='true'] {
  background: #1c1b1f;
  color: #fff;
  font-weight: 700;
}

.tile-icon {
  display: grid;
  place-items: center;
  width: min(100% - 8px, 72px);
  aspect-ratio: 1;
  border-radius: 16px;
  box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.14);
}

.tile-icon svg {
  width: 72%;
}

.tile[aria-busy='true'] .tile-icon {
  animation: tile-loading 0.8s ease-in-out infinite alternate;
}

@keyframes tile-loading {
  to {
    opacity: 0.35;
  }
}

.picker-error {
  grid-column: 1 / -1;
  margin: 4px 6px;
  color: #b3001b;
  font-family: var(--v-font-body);
}

/* 手機只放圖示 */
@media (max-width: 600px) {
  .picker-btn {
    min-width: 44px;
    padding-inline: 0;
  }

  .picker-btn-text {
    display: none;
  }
}

@media (prefers-color-scheme: dark) {
  .picker {
    background: #2a292e;
    color: #f2f0f5;
  }

  .tile:hover {
    background: #3b3a40;
  }

  .tile:focus-visible {
    outline-color: #f2f0f5;
  }

  .tile[aria-pressed='true'] {
    background: #f2f0f5;
    color: #1c1b1f;
  }

  .picker-error {
    color: #ffb4ab;
  }
}
</style>
