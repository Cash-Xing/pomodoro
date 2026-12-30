import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { ALARMS } from '@/constants/alarms'
import { THEMES } from '@/constants/themes'

export const useSettingsStore = defineStore(
  'settings',
  () => {
    // 使用者選擇的鈴聲 id
    const selectedAlarmId = ref(1)

    // 動態取得使用者選擇的鈴聲
    const selectedAlarm = computed(() => {
      return ALARMS.find((alarm) => alarm.id === selectedAlarmId.value)
    })

    // 使用者選擇的主題 id
    const selectedThemeId = ref(THEMES[0].id)

    // 動態取得使用者選擇的主題，找不到就用第一個
    const selectedTheme = computed(() => {
      return THEMES.find((theme) => theme.id === selectedThemeId.value) ?? THEMES[0]
    })

    return {
      selectedAlarmId,
      selectedAlarm,
      selectedThemeId,
      selectedTheme,
    }
  },
  {
    persist: {
      key: 'pomodoro-settings',
    },
  },
)
