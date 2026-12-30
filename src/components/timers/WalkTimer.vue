<template>
  <div class="walk">
    <div class="signal">
      <div class="lamp">
        <canvas ref="man" aria-hidden="true" class="lamp-man"></canvas>
      </div>

      <div :aria-label="timeLabel" class="lamp" role="timer">
        <canvas ref="digits" aria-hidden="true" class="lamp-digits"></canvas>
      </div>
    </div>

    <i class="pole"></i>

    <div class="road">
      <div ref="walkway" class="walkway">
        <!-- 一條斑馬線是一分鐘，走過的會變亮 -->
        <svg aria-hidden="true" class="zebra" preserveAspectRatio="none" viewBox="0 0 1000 100">
          <polygon v-for="(points, idx) in stripes" :key="idx" ref="stripe" :points="points" />
        </svg>

        <canvas ref="walker" aria-hidden="true" class="walker"></canvas>
      </div>

      <h1 class="paint" :style="{ '--length': getTextWidth(round.task) }">{{ round.task }}</h1>
    </div>
  </div>
</template>

<script setup>
import { useResizeObserver } from '@vueuse/core'
import { computed, onMounted, ref, useTemplateRef } from 'vue'
import { roundProps, SLOW_FPS, useRound } from '@/composables/useRound'
import { getTextWidth } from '@/utils/getTextWidth'
import { createLedPanel, DIGIT_COLUMNS, MAN_COLUMNS, plotDigits, plotPause } from '@/utils/ledPanel'
import { drawTomatoWalker, getStretch, plotStandingMan, plotWalkingMan } from '@/utils/walker'

// 一秒大約換 15 次，太順反而不像燈板
const LED_INTERVAL = 0.06
// 時間到的時候，番茄舉手歡呼
const CHEER = { bend: 0, left: 2.5, right: 2.5 }

const props = defineProps(roundProps)

const { clock, ended, finishRound, getLeft, getProgress, isCounting, isStatic, round, timeLabel } =
  useRound(props, {
    endTime: 1900,
    fpsLimit: SLOW_FPS,
    onFrame: (duration) => draw(duration),
    onReset: () => {
      leavingTime = 0
      stretchTime = 0
    },
  })

const man = useTemplateRef('man')
const digits = useTemplateRef('digits')
const walkway = useTemplateRef('walkway')
const walker = useTemplateRef('walker')
const stripeElements = useTemplateRef('stripe')

// 走到哪一步
let step = 0
// 時間到之後，小綠人跑出去幾秒
let leavingTime = 0
// 伸展了幾秒
let stretchTime = 0
let ledTime = 0

// 斑馬線兩端留白，番茄站在路邊才不會被切掉
const margin = ref(0.06)
const stripes = computed(() => {
  const count = round.value.isBreak ? 5 : 25
  const pitch = ((1 - margin.value * 2) * 1000) / count
  // 遠的那一邊往中間縮，看起來才有遠近
  const getFar = (x) => 500 + (x - 500) * 0.9
  return Array.from({ length: count }, (_, i) => {
    const left = margin.value * 1000 + pitch * (i + 0.21)
    const right = left + pitch * 0.58
    return `${getFar(left)},0 ${getFar(right)},0 ${right},100 ${left},100`
  })
})

let manPanel
let digitPanel
onMounted(() => {
  manPanel = createLedPanel(man.value, MAN_COLUMNS)
  digitPanel = createLedPanel(digits.value, DIGIT_COLUMNS)
})

let width = 0
useResizeObserver([walkway, man], () => {
  width = walkway.value.clientWidth
  if (width === 0) return
  margin.value = Math.max(0.05, (walker.value.clientWidth / 2 + 4) / width)
  manPanel.resize()
  digitPanel.resize()
  draw(0)
})

// 最後五分鐘越走越快，最後一分鐘用跑的，跟真的小綠人一樣
const getRun = () => {
  if (round.value.isBreak) return 0
  const rushTime = Math.min(300, round.value.total * 0.2)
  const amount = Math.min(1, Math.max(0, (rushTime - getLeft()) / (rushTime * 0.9)))
  return amount * amount * (3 - 2 * amount)
}

const drawLeds = (run) => {
  if (props.paused) {
    manPanel.draw(plotPause(), 'amber')
    digitPanel.draw(plotDigits(clock.value), 'amber')
    return
  }
  const lamp = round.value.isBreak ? 'red' : 'green'
  manPanel.draw(
    round.value.isBreak
      ? plotStandingMan(getStretch(stretchTime))
      : plotWalkingMan(step, run, leavingTime * 26),
    lamp,
  )
  // 時間到的時候數字會閃
  const isBlinking = ended.value && Math.floor(leavingTime / 0.4) % 2 === 1
  digitPanel.draw(isBlinking ? [] : plotDigits(clock.value), lamp)
}

const draw = (duration) => {
  if (width === 0) return
  const { isBreak } = round.value
  const progress = getProgress()
  const run = getRun()

  if (ended.value) {
    if (!isStatic.value) leavingTime += duration
  } else if (isBreak) {
    stretchTime += duration
  }
  if (!isBreak) step += duration * (5.4 + 7.6 * run)

  ledTime += duration
  if (ledTime > LED_INTERVAL || duration === 0) {
    ledTime = 0
    drawLeds(run)
  }

  for (const [i, element] of stripeElements.value.entries()) {
    const passed = progress * stripeElements.value.length - i
    element.style.opacity = 0.2 + 0.8 * Math.min(1, Math.max(0, passed))
  }

  // 工作從左邊走到右邊，休息時站在右邊等紅燈
  const position = isBreak ? 1 - margin.value : margin.value + (1 - margin.value * 2) * progress
  walker.value.style.left = `${position * 100}%`

  let pose
  if (ended.value) pose = CHEER
  else if (isBreak) pose = getStretch(stretchTime)
  else if (!isCounting.value || isStatic.value) pose = getStretch(0)
  drawTomatoWalker(walker.value, { step, run, pose })
}

defineExpose({ finishRound })
</script>

<style scoped>
.walk {
  display: grid;
  align-content: end;
  justify-items: center;
  width: 100%;
  height: 100%;
}

.signal {
  z-index: 1;
  display: grid;
  grid-template-columns: 31fr 65fr;
  gap: 14px;
  width: min(100cqw - 32px, 860px, (69cqh - 70px) * 3);
  padding: 16px;
  border-radius: 22px;
  background: linear-gradient(#33393c, #15191a 26%);
  box-shadow:
    0 0 0 3px #0a0c0d,
    0 20px 30px -14px rgb(0 0 0 / 0.55);
}

.lamp {
  position: relative;
  overflow: hidden;
  border-radius: 10px;
  background: #020705;
}

/* 燈罩上緣的陰影 */
.lamp::after {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  box-shadow:
    inset 0 14px 14px -8px #000,
    inset 0 0 0 3px #000;
  content: '';
}

.lamp-man,
.lamp-digits {
  display: block;
  width: 100%;
}

.lamp-man {
  aspect-ratio: 1;
}

.lamp-digits {
  aspect-ratio: 65 / 31;
}

.pole {
  width: 28px;
  height: clamp(12px, 5cqh, 44px);
  background: linear-gradient(90deg, #6b7479, #cdd3d6 34%, #8b9499 70%, #565e63);
}

.road {
  position: relative;
  width: 100%;
  border-top: 9px solid #f4f4ee;
  background: #34383b;
}

/* 馬路往下鋪到頁尾，手機橫放時往右鋪到按鈕後面 */
.road::before {
  position: absolute;
  z-index: -1;
  inset: -9px -240px -400px 0;
  border-top: 9px solid #f4f4ee;
  background: #34383b;
  content: '';
}

.walkway {
  position: relative;
  height: clamp(64px, 17cqh, 120px);
}

.zebra {
  position: absolute;
  inset: 14px 0 0;
  width: 100%;
  height: calc(100% - 14px);
  fill: #f4f4ee;
}

.walker {
  position: absolute;
  z-index: 1;
  bottom: 10%;
  width: clamp(76px, min(11cqw, 19cqh), 128px);
  aspect-ratio: 52 / 56;
  transform: translateX(-50%);
}

/* 漆在馬路上的字，寫到兩行還放不下就省略 */
.paint {
  display: -webkit-box;
  overflow: hidden;
  width: fit-content;
  max-width: 88cqw;
  /* 字往下拉長了，下面要多留一點 */
  margin: 12px auto 0.6em;
  padding-inline: 4px;
  color: #f4f4ee;
  font-family: var(--v-font-heading);
  font-size: clamp(19px, min(78cqw / var(--length), 5.2cqw, 9cqh), 60px);
  font-weight: 900;
  letter-spacing: 0.1em;
  line-height: 1.2;
  overflow-wrap: anywhere;
  text-align: center;
  transform: perspective(300px) rotateX(30deg) scaleY(1.35);
  transform-origin: 50% 0;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

/* 直的畫面把燈疊成上下兩個 */
@container stage (aspect-ratio < 0.8) {
  .signal {
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;
    width: min(100cqw - 48px, 320px, (100cqh - 236px) / 1.48);
    padding: 12px;
  }

  .paint {
    font-size: clamp(19px, 78cqw / var(--length), 46px);
  }
}
</style>
