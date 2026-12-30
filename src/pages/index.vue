<template>
  <div class="home">
    <div class="stage">
      <!-- 每個主題都是一個元件，收一樣的資料，所以倒數中也可以直接換 -->
      <component
        :is="scene"
        v-if="scene"
        ref="board"
        :done-tasks="doneTasks"
        :is-break="time.isBreakTime"
        :next-tasks="nextTasks"
        :paused="status === STATUS.PAUSE"
        :stopped="status === STATUS.STOP"
        :task="task"
        :time-left="time.timeLeft"
        :total="time.total"
      />

      <p v-else-if="isLoadFailed">這個主題載入失敗，請重新整理再試一次</p>
    </div>

    <div class="controls">
      <!--
        開始按鈕停用條件
        1. 倒數中
        2. 沒有目前事項也沒有未完成事項
      -->
      <v-btn
        :class="{ 'is-pressed': status === STATUS.COUNTING }"
        color="primary"
        :disabled="
          status === STATUS.COUNTING || (list.currentItem.length === 0 && list.items.length === 0)
        "
        prepend-icon="mdi-play"
        size="large"
        variant="flat"
        @click="onStartClick"
      >
        開始
      </v-btn>
      <!--
        暫停按鈕停用條件
        1. 不是倒數中，因為只有倒數中才能暫停
      -->
      <v-btn
        :class="{ 'is-pressed': status === STATUS.PAUSE }"
        color="primary"
        :disabled="status !== STATUS.COUNTING"
        prepend-icon="mdi-pause"
        size="large"
        variant="flat"
        @click="onPauseClick"
      >
        暫停
      </v-btn>
      <!--
        跳過按鈕停用條件
        1. 目前沒有事項，因為有事項才能跳過
      -->
      <v-btn
        :disabled="list.currentItem.length === 0"
        prepend-icon="mdi-skip-next"
        size="large"
        variant="outlined"
        @click="finish"
      >
        跳過
      </v-btn>
    </div>

    <p v-if="list.currentItem.length === 0 && list.items.length === 0" class="hint">
      <router-link to="/list">先新增一個事項</router-link>，就可以開始倒數
    </p>
  </div>
</template>

<script setup>
import { useWebNotification } from '@vueuse/core'
import {
  computed,
  onActivated,
  onDeactivated,
  onUnmounted,
  ref,
  shallowRef,
  useTemplateRef,
  watch,
} from 'vue'
import { useListStore } from '@/stores/list'
import { useSettingsStore } from '@/stores/settings'
import { useTimeStore } from '@/stores/time'

const list = useListStore()
const settings = useSettingsStore()
const time = useTimeStore()

const board = useTemplateRef('board')

// 目前主題的倒數畫面
const scene = shallowRef(null)
const isLoadFailed = ref(false)

const isActive = ref(true)
onActivated(() => {
  isActive.value = true
})
onDeactivated(() => {
  isActive.value = false
})

watch(
  [() => settings.selectedTheme, isActive],
  async ([theme]) => {
    // 在其他頁面換主題時，等回到首頁再換
    if (!isActive.value) return
    try {
      const { default: component } = await theme.load()
      // 下載的時候可能又換成別的主題
      if (theme === settings.selectedTheme) scene.value = component
    } catch {
      isLoadFailed.value = true
    }
  },
  { immediate: true },
)

// 倒數狀態碼
const STATUS = {
  STOP: 0,
  COUNTING: 1,
  PAUSE: 2,
}
// 目前倒數狀態
const status = ref(STATUS.STOP)
// 計時器
let timer

// 目前事項，還沒開始時先顯示等一下要做的
const task = computed(() => {
  if (list.currentItem) return list.currentItem
  if (time.isBreakTime) return '休息一下'
  return list.items[0]?.text || '沒有事項'
})
// 接下來的事項，第一項已經當成目前事項時就不用再列一次
const nextTasks = computed(() => {
  const texts = list.items.map((item) => item.text)
  return list.currentItem || time.isBreakTime ? texts : texts.slice(1)
})
const doneTasks = computed(() => list.finishedItems.map((item) => item.text))

const { show } = useWebNotification({
  title: '事項完成',
  icon: new URL('@/assets/icon.png', import.meta.url).href,
})

// 點開始按鈕時
const onStartClick = () => {
  startTimer()
}

// 開始倒數
const startTimer = () => {
  // 有兩種狀況
  // 1. 停止開始
  // 2. 暫停繼續
  // 停止開始的時候，要去把未完成的第一項變成目前事項
  // 如果是休息時間，就用休息當目前事項
  if (status.value === STATUS.STOP && list.currentItem === '') {
    if (time.isBreakTime) {
      list.startBreak()
    } else {
      list.startNextItem()
    }
  }

  status.value = STATUS.COUNTING

  // 計算結束時間
  // Date.now() 取得 1970/1/1 00:00 到目前的毫秒數
  // 結束時間 = 目前毫秒數 + 倒數剩餘毫秒數 = 目前毫秒數 + 剩餘秒數 * 1000
  const endTime = Date.now() + time.timeLeft * 1000

  timer = setInterval(() => {
    time.updateTimeLeft(endTime)
    if (time.timeLeft <= 0) {
      finish()
    }
  }, 250)
}

const finish = () => {
  clearInterval(timer)
  status.value = STATUS.STOP

  // 播放這一輪結束的動畫
  board.value?.finishRound()

  const audio = new Audio()
  audio.src = settings.selectedAlarm.file
  audio.play()

  show({ body: list.currentItem })

  // 休息不用放入已完成
  if (!time.isBreakTime) {
    list.finishCurrentItem()
  }
  list.clearCurrentItem()

  // 休息完一定要繼續事項
  // 工作完還有未完成才需要休息
  if (time.isBreakTime || list.items.length > 0) {
    time.toggleBreak()
  }
  time.resetTimeLeft()

  // 如果還有未完成事項，繼續倒數
  if (list.items.length > 0) {
    startTimer()
  }
}

const onPauseClick = () => {
  clearInterval(timer)
  status.value = STATUS.PAUSE
}
</script>

<route lang="yaml">
meta:
  title: 首頁
</route>

<style scoped>
/* 高度固定是一個螢幕，並且延伸到選單和頁尾後面，馬路、煙和蒸氣才不會被切斷 */
.home {
  position: relative;
  display: grid;
  grid-template: minmax(0, 1fr) auto auto / minmax(0, 1fr);
  height: 100dvh;
  min-height: 440px;
  margin-block: calc(-1 * var(--v-layout-top)) calc(-1 * var(--v-layout-bottom));
  padding-block: var(--v-layout-top) var(--v-layout-bottom);
  overflow: clip;
}

/* 倒數畫面用這個區塊的大小來決定自己的大小，單位是 cqw 和 cqh */
.stage {
  container: stage / size;
  isolation: isolate;
  display: grid;
  place-items: center;
  animation: stage-in 0.3s;
}

@keyframes stage-in {
  from {
    opacity: 0;
  }
}

.controls {
  z-index: 1;
  display: flex;
  justify-content: center;
  gap: 12px;
  padding: 12px 16px 20px;
}

.controls .v-btn {
  border-radius: var(--button-radius);
  font-family: var(--v-font-heading);
  font-size: 1.25rem;
  font-weight: var(--heading-weight);
}

.controls .v-btn--variant-outlined,
.controls .v-btn--disabled {
  border: 1.5px solid currentColor;
  background: var(--control-color, transparent) !important;
  color: var(--control-text, rgb(var(--v-theme-on-background))) !important;
  opacity: 1;
}

/* 停用的按鈕淡一點，文字還是要看得清楚 */
.controls .v-btn--disabled {
  border-color: transparent;
  box-shadow: inset 0 0 0 1.5px color-mix(in srgb, currentColor 35%, transparent);
}

.controls .v-btn--disabled :deep(.v-btn__content),
.controls .v-btn--disabled :deep(.v-btn__prepend) {
  opacity: 0.72;
}

.controls .v-btn--disabled :deep(.v-btn__overlay) {
  opacity: 0;
}

.hint {
  z-index: 1;
  justify-self: center;
  margin: 0;
  padding: 0 16px 20px;
  text-align: center;
}

.hint a {
  color: inherit;
  font-weight: 700;
  text-underline-offset: 4px;
}

@media (max-width: 400px) {
  .controls {
    gap: 8px;
    padding-inline: 8px;
  }

  .controls .v-btn {
    min-width: 0;
    padding-inline: 12px;
    font-size: 1.125rem;
  }
}

/* 手機橫放時高度很小，按鈕放到畫面右邊 */
@media (max-height: 520px) and (orientation: landscape) {
  .home {
    grid-template: minmax(0, 1fr) auto / minmax(0, 1fr) auto;
    min-height: 300px;
  }

  .stage {
    grid-row: 1 / -1;
  }

  .controls {
    flex-direction: column;
    align-self: center;
  }

  .hint {
    width: 160px;
  }
}
</style>
