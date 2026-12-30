<template>
  <v-container class="settings-page">
    <section class="sheet">
      <h1 class="sheet-title">設定</h1>

      <div class="sheet-body">
        <v-radio-group v-model="settings.selectedAlarmId" hide-details label="時間到的鈴聲">
          <div v-for="alarm in ALARMS" :key="alarm.id" class="alarm">
            <v-radio color="accent" :label="alarm.name" :value="alarm.id"></v-radio>

            <v-btn
              :aria-label="`${playingId === alarm.id ? '停止' : '試聽'}「${alarm.name}」`"
              color="accent"
              :prepend-icon="playingId === alarm.id ? 'mdi-stop' : 'mdi-volume-high'"
              variant="tonal"
              @click="onPreviewClick(alarm)"
            >
              {{ playingId === alarm.id ? '停止' : '試聽' }}
            </v-btn>
          </div>
        </v-radio-group>
      </div>
    </section>
  </v-container>
</template>

<script setup>
import { onUnmounted, ref } from 'vue'
import { ALARMS } from '@/constants/alarms'
import { useSettingsStore } from '@/stores/settings'

const settings = useSettingsStore()

// 正在試聽的鈴聲 id，0 代表沒有在播放
const playingId = ref(0)
const audio = new Audio()
audio.addEventListener('ended', () => {
  playingId.value = 0
})

// 再按一次同一個鈴聲就停止
const onPreviewClick = (alarm) => {
  audio.pause()

  if (playingId.value === alarm.id) {
    playingId.value = 0
    return
  }

  audio.src = alarm.file
  audio.play()
  playingId.value = alarm.id
}

// 離開設定頁就不要再播了
onUnmounted(() => {
  audio.pause()
})
</script>

<route lang="yaml">
meta:
  title: 設定
</route>

<style scoped>
.settings-page {
  max-width: 640px;
  padding-block: 16px 40px;
}

.alarm {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 64px;
}

.alarm + .alarm {
  border-top: 1px solid rgb(var(--v-theme-rule));
}
</style>
