<template>
  <div class="cup" :class="{ 'cup--empty': ended }">
    <canvas ref="canvas" aria-hidden="true" class="drink"></canvas>

    <!-- 杯子上的標籤貼紙 -->
    <div class="sticker">
      <div class="sticker-top">
        <strong>{{ paused ? '暫停中' : '番茄鐘' }}</strong>
        <span>第 {{ roundNumber }} 杯</span>
      </div>

      <h1>{{ round.task }}</h1>
      <p>{{ recipe }}</p>
      <div :aria-label="timeLabel" class="time" role="timer">{{ clock }}</div>

      <svg aria-hidden="true" class="barcode" preserveAspectRatio="none" viewBox="0 0 300 40">
        <rect
          v-for="(bar, idx) in BARCODE"
          :key="idx"
          height="40"
          :width="bar.width"
          :x="bar.x"
          y="0"
        />
      </svg>

      <strong aria-hidden="true" class="stamp">{{ stamp }}</strong>
    </div>
  </div>
</template>

<script setup>
import { useResizeObserver } from '@vueuse/core'
import { computed, onMounted, useTemplateRef } from 'vue'
import { roundProps, useRound } from '@/composables/useRound'
import { createBubbleTea } from '@/utils/bubbleTea'
import { getLengthText } from '@/utils/getLengthText'
import { seededRandom } from '@/utils/seededRandom'

const BARCODE = Array.from({ length: 58 }, (_, i) => ({
  x: (i * 5.2).toFixed(1),
  width: (1 + seededRandom(i + 3) * 3).toFixed(1),
}))

const props = defineProps(roundProps)

const { clock, ended, finishRound, getProgress, isStatic, round, roundNumber, timeLabel } =
  useRound(props, {
    endTime: 2000,
    // 倒飲料的時候珍珠和水面會晃，等它們停下來
    settleTime: 2500,
    onFrame: (duration) => draw(duration),
    onReset: () => {
      if (width > 0) pour()
    },
  })

const canvas = useTemplateRef('canvas')

// 一分鐘吸走一顆
const count = computed(() => (round.value.isBreak ? 5 : 25))

const recipe = computed(() => {
  const length = getLengthText(round.value.total)
  return round.value.isBreak ? `小杯 ${length}、全糖、加芋圓` : `大杯 ${length}、少冰、去手機`
})
const stamp = computed(() => {
  if (ended.value && props.stopped) return '全部喝完'
  return round.value.isBreak ? '再來一杯' : '喝完了'
})

let tea
onMounted(() => {
  tea = createBubbleTea(canvas.value)
})

// 這杯吸走了幾顆
let eaten = 0
const getEaten = () => Math.floor(getProgress() * count.value + 1e-6)

const pour = () => {
  eaten = ended.value ? count.value : getEaten()
  tea.pour({
    isBreak: round.value.isBreak,
    count: count.value - eaten,
    amount: 1 - getProgress(),
    isInstant: isStatic.value,
  })
  tea.draw(0, 1 - getProgress())
}

let width = 0
useResizeObserver(canvas, () => {
  width = canvas.value.clientWidth
  if (width === 0) return
  tea.resize()
  pour()
})

const draw = (duration) => {
  if (width === 0) return
  for (; eaten < getEaten(); eaten++) tea.suck(isStatic.value || document.hidden)
  // 減少動態效果時沒有一格一格的動畫，水面直接到定位
  const step = isStatic.value ? 1 : duration
  tea.draw(step, ended.value ? -1 : 1 - getProgress())
}

defineExpose({ finishRound })
</script>

<style scoped>
.cup {
  position: relative;
  display: grid;
  align-items: center;
  width: 100%;
  height: 100%;
}

.drink {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.sticker {
  position: relative;
  display: grid;
  gap: 0.2em;
  width: 20.6em;
  margin-left: max(28px, 50cqw - 500px);
  padding: 0.8em 1.1em 1em;
  border-radius: 12px;
  background: #fff;
  color: #1d1514;
  font-family: var(--v-font-heading);
  font-size: min(24px, 3.1cqh, 2.6cqw);
  line-height: 1.35;
  box-shadow: 0 12px 20px -10px rgb(90 40 0 / 0.6);
  transform: rotate(-3deg);
}

.sticker strong {
  font-weight: 400;
}

.sticker-top {
  display: flex;
  justify-content: space-between;
  padding-bottom: 0.3em;
  border-bottom: 2px dashed currentColor;
}

.sticker h1 {
  display: -webkit-box;
  overflow: hidden;
  margin-top: 0.15em;
  font-size: 1.9em;
  font-weight: 400;
  line-height: 1.25;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.sticker p {
  margin: 0;
}

.time {
  font-size: 5.6em;
  font-variant-numeric: tabular-nums;
  line-height: 1.05;
}

.barcode {
  width: 100%;
  height: 1.9em;
  fill: currentColor;
}

/* 喝完的時候蓋上去的章 */
.stamp {
  position: absolute;
  right: 0.3em;
  bottom: 0.8em;
  padding: 0 0.3em 0.1em;
  border: 0.12em solid #d81b60;
  border-radius: 0.3em;
  background: #fff;
  color: #d81b60;
  font-size: 3.1em;
  line-height: 1.2;
  opacity: 0;
  transform: rotate(-8deg) scale(1.7);
}

.cup--empty .stamp {
  opacity: 1;
  transform: rotate(-8deg);
  transition:
    transform 0.24s cubic-bezier(0.2, 0.8, 0.3, 1) 0.5s,
    opacity 0.08s 0.5s;
}

/* 橫的手機高度很小，時間改放到右邊 */
@container stage (aspect-ratio >= 1) and (max-height: 360px) {
  .sticker {
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 0.2em 1.2em;
    width: min(33em, 66cqw);
    font-size: 14px;
  }

  .sticker-top {
    grid-column: 1 / -1;
  }

  .sticker h1 {
    align-self: end;
  }

  .time {
    grid-row: 2 / span 2;
    grid-column: 2;
    align-self: center;
    font-size: 4.8em;
  }

  .barcode {
    display: none;
  }
}

/* 直的畫面，貼紙靠左，右邊留給吸管 */
@container stage (aspect-ratio < 1) {
  .sticker {
    margin: 0 0 8cqh max(16px, 5cqw);
    font-size: clamp(11.5px, min(3.4cqw, 3cqh), 18px);
  }

  .time {
    font-size: 5.4em;
  }
}

@media (prefers-color-scheme: dark) {
  .drink {
    filter: brightness(0.82);
  }

  .sticker,
  .stamp {
    background: #ece6e1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .cup--empty .stamp {
    transition: none;
  }
}
</style>
