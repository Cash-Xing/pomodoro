<template>
  <v-app :class="{ 'app--home': route.path === '/' }" :theme="themeName">
    <v-app-bar class="app-bar" flat>
      <v-container class="d-flex align-center">
        <v-app-bar-title class="app-title">番茄鐘</v-app-bar-title>

        <v-btn
          v-for="link in links"
          :key="link.to"
          class="nav-btn"
          :prepend-icon="link.icon"
          :to="link.to"
        >
          {{ link.text }}
        </v-btn>

        <theme-picker />
      </v-container>
    </v-app-bar>

    <v-main>
      <!-- Component 代表目前應該顯示的頁面元件 -->
      <router-view v-slot="{ Component }">
        <!--
          keep-alive 被包住的內容不會被銷毀
          include 指定要保留的元件名稱
        -->
        <!-- component 動態元件，用 is 定義顯示什麼元件 -->
        <keep-alive include="index">
          <component :is="Component" />
        </keep-alive>
      </router-view>
    </v-main>

    <v-footer app class="app-footer justify-center">
      <a
        href="https://www.flaticon.com/free-icons/pomodoro-technique"
        title="pomodoro technique icons"
      >
        Pomodoro technique icons created by Magnific - Flaticon
      </a>
    </v-footer>
  </v-app>
</template>

<script setup>
import { computed, watch, watchEffect } from 'vue'
import { useRoute } from 'vue-router'
import { useTheme } from 'vuetify'
import ThemePicker from '@/components/ThemePicker.vue'
import { useSettingsStore } from '@/stores/settings'
import { useTimeStore } from '@/stores/time'
import { loadFonts } from '@/utils/loadFonts'

const route = useRoute()
const settings = useSettingsStore()
const time = useTimeStore()
const theme = useTheme()

// 換主題時只換顏色，四組顏色的名稱不變，所以倒數不會中斷
watch(
  () => settings.selectedTheme,
  ({ id, fonts, palettes }) => {
    for (const [name, { colors, variables }] of Object.entries(palettes)) {
      Object.assign(theme.themes.value[name].colors, colors)
      Object.assign(theme.themes.value[name].variables, variables)
    }
    // styles/looks.css 用 data-look 切換字型和形狀
    document.documentElement.dataset.look = id
    loadFonts(fonts)
  },
  { immediate: true },
)

// 工作和休息用不同的顏色，深色淺色一樣跟著系統
const themeName = computed(() => {
  const isDark = theme.current.value.dark
  if (time.isBreakTime) return isDark ? 'breakDark' : 'breakLight'
  return isDark ? 'dark' : 'light'
})

// 手機狀態列跟背景同一個顏色
watchEffect(() => {
  document.querySelector('meta[name="theme-color"]').content =
    theme.computedThemes.value[themeName.value].colors.background
})

const links = [
  { icon: 'mdi-home', to: '/', text: '首頁' },
  { icon: 'mdi-format-list-checkbox', to: '/list', text: '事項' },
  { icon: 'mdi-cog', to: '/settings', text: '設定' },
]
</script>

<style scoped>
.app-bar {
  background: rgb(var(--v-theme-background));
  color: rgb(var(--v-theme-on-background));
}

/* 首頁的畫面會延伸到選單後面 */
.app--home .app-bar {
  background: transparent;
}

.app-title {
  font-family: var(--v-font-heading);
  font-size: 1.75rem;
  font-weight: var(--heading-weight);
}

.nav-btn {
  font-family: var(--v-font-heading);
  font-weight: var(--heading-weight);
}

.nav-btn.v-btn--active {
  background: rgb(var(--v-theme-primary));
  color: rgb(var(--v-theme-on-primary));
}

.nav-btn.v-btn--active :deep(.v-btn__overlay) {
  opacity: 0;
}

.app-footer {
  padding-block: 8px;
  background: var(--footer-color, rgb(var(--v-theme-background)));
  color: var(--footer-text, rgb(var(--v-theme-on-background)));
  font-size: 0.75rem;
}

.app-footer a {
  color: inherit;
  text-underline-offset: 3px;
}

/* 手機放不下圖示加文字 */
@media (max-width: 600px) {
  .nav-btn :deep(.v-btn__prepend) {
    display: none;
  }
}

@media (max-width: 400px) {
  .nav-btn {
    min-width: 0;
    padding-inline: 10px;
  }
}
</style>
