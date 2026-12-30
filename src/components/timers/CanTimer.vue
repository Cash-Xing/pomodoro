<template>
  <div class="shop" :style="{ '--shelf': `${shelfTop}px` }">
    <canvas ref="canvas" aria-hidden="true" class="can"></canvas>

    <!-- 貼在層架上的價格牌，箭頭指著罐頭上的刻度 -->
    <div class="tag">
      <div class="tag-name">
        <span>{{ state }}</span>
        <h1>{{ round.task }}</h1>
      </div>

      <div :aria-label="timeLabel" class="time" role="timer">{{ clock }}</div>
    </div>
  </div>
</template>

<script setup>
import { usePreferredDark, useResizeObserver } from '@vueuse/core'
import { computed, onMounted, onUnmounted, ref, useTemplateRef, watch } from 'vue'
import { roundProps, useRound } from '@/composables/useRound'
import { useSettingsStore } from '@/stores/settings'
import { createCanScene } from '@/utils/canScene'
import { loadFonts } from '@/utils/loadFonts'

const props = defineProps(roundProps)

const settings = useSettingsStore()

const { clock, ended, finishRound, getProgress, isStatic, round, timeLabel } = useRound(props, {
  endTime: 1900,
  settleTime: 1600,
  onFrame: (duration) => {
    if (width > 0) scene?.update(duration, getProgress())
  },
  onEnd: () => scene?.open(isStatic.value),
  onReset: () => reset(!isStatic.value),
})

const canvas = useTemplateRef('canvas')
const isDark = usePreferredDark()

const state = computed(() => {
  if (props.paused) return '暫停中'
  if (ended.value) return props.stopped ? '全部完成' : '時間到'
  if (props.stopped) return '等一下開始'
  return round.value.isBreak ? '休息中' : '專心工作中'
})

// 層架前緣的位置，價格牌貼在下面
const shelfTop = ref(0)

let scene
onMounted(async () => {
  try {
    scene = createCanScene(canvas.value, (top) => {
      shelfTop.value = canvas.value.offsetTop + top
    })
    scene.setDark(isDark.value)
  } catch {
    // 瀏覽器不能用 WebGL 時，還是看得到價格牌上的時間
    shelfTop.value = canvas.value.clientHeight * 0.4
    return
  }

  // 重新整理時，字型表可能比罐頭晚下載好
  await loadFonts(settings.selectedTheme.fonts)
  scene.applyFonts()
})
onUnmounted(() => scene?.dispose())

const reset = (isDropping) => {
  if (width === 0) return
  scene?.reset({
    isBreak: round.value.isBreak,
    doneCount: round.value.doneTasks.length,
    progress: getProgress(),
    isDropping,
  })
}

let width = 0
useResizeObserver(canvas, () => {
  const isFirst = width === 0
  width = canvas.value.clientWidth
  if (width === 0) return
  scene?.resize()
  if (isFirst) reset(false)
})

watch(isDark, () => {
  scene?.setDark(isDark.value)
  scene?.update(0, getProgress())
})

defineExpose({ finishRound })
</script>

<style scoped>
.shop {
  /* 價格牌的高度，其他的地方都給罐頭 */
  --tag: clamp(62px, 15cqh, 116px);

  position: relative;
  width: 100%;
  height: 100%;
  font-family: var(--v-font-heading);
}

/* 層架前緣大約在畫面的 83%，下面要放得下價格牌 */
.can {
  position: absolute;
  top: -60px;
  left: 0;
  width: 100%;
  height: calc((100cqh - var(--tag) - 8px) / 0.83 + 60px);
}

.tag {
  position: absolute;
  top: var(--shelf);
  left: 50%;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 24px;
  align-items: center;
  width: min(620px, 92cqw);
  height: var(--tag);
  padding: 0 24px;
  border-radius: 0 0 8px 8px;
  background: #fff;
  color: #3a1604;
  box-shadow: 0 10px 18px -8px rgb(60 20 0 / 0.5);
  transform: translateX(-50%);
}

.tag::before {
  position: absolute;
  top: -21px;
  left: 50%;
  border: 14px solid transparent;
  border-top: 0;
  border-bottom: 21px solid #1e1d22;
  content: '';
  transform: translateX(-50%);
}

.tag-name span {
  display: block;
  font-size: max(14px, var(--tag) * 0.19);
  line-height: 1.25;
}

.tag-name h1 {
  overflow: hidden;
  font-size: max(19px, var(--tag) * 0.32);
  font-weight: 400;
  letter-spacing: 0.04em;
  line-height: 1.25;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.time {
  color: #c3231a;
  font-family: var(--font-number);
  font-size: calc(var(--tag) * 0.66);
  font-variant-numeric: tabular-nums;
  line-height: 1;
}

/* 直的畫面，價格牌改成上下排 */
@container stage (aspect-ratio < 1) {
  .shop {
    --tag: clamp(108px, 25cqh, 176px);
  }

  .tag {
    grid-template-columns: minmax(0, 1fr);
    gap: 0;
    align-content: center;
    justify-items: center;
    width: min(360px, 86cqw);
    padding: 0 16px;
    text-align: center;
  }

  .tag-name {
    width: 100%;
  }

  .tag-name span {
    font-size: max(14px, var(--tag) * 0.11);
  }

  .tag-name h1 {
    display: -webkit-box;
    font-size: max(18px, var(--tag) * 0.165);
    overflow-wrap: anywhere;
    white-space: normal;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }

  .time {
    margin-top: 0.08em;
    font-size: calc(var(--tag) * 0.37);
  }
}

@media (prefers-color-scheme: dark) {
  .tag {
    background: #eee4d6;
  }

  .tag::before {
    border-bottom-color: #eee4d6;
  }
}
</style>
