<template>
  <div class="study" :class="{ 'study--break': round.isBreak, 'study--over': ended }">
    <div class="slip">
      <h1 :style="{ '--length': getTextWidth(taskText) }">{{ taskText }}</h1>
      <span class="seal">{{ paused ? '暫停' : '番茄' }}</span>
    </div>

    <svg ref="dish" aria-hidden="true" class="dish" viewBox="0 0 600 600">
      <defs>
        <linearGradient id="incense-glaze" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stop-color="#C4DDCF" />
          <stop offset="0.5" stop-color="#9DC1B0" />
          <stop offset="1" stop-color="#6F9886" />
        </linearGradient>

        <radialGradient id="incense-tea">
          <stop offset="0" stop-color="#8E3F0C" />
          <stop offset="0.7" stop-color="#B4601A" />
          <stop offset="1" stop-color="#D08A34" />
        </radialGradient>
      </defs>

      <circle class="rim" cx="300" cy="300" r="292" />
      <circle cx="300" cy="300" fill="none" opacity="0.4" r="272" stroke="#FFF" stroke-width="3" />

      <!-- 工作是香爐，香粉排成迴紋，一道燒一分鐘 -->
      <g v-if="!round.isBreak">
        <circle cx="300" cy="300" fill="#9C9198" r="252" />
        <circle cx="305" cy="308" fill="#CBC3C6" r="244" />
        <circle cx="300" cy="300" fill="none" r="34" stroke="#A89EA4" stroke-width="2" />
        <path :d="STAR" fill="#A89EA4" />

        <g fill="none" stroke-linecap="round" stroke-linejoin="round">
          <path
            v-for="line in LINES"
            :key="line.name"
            ref="line"
            :class="`line--${line.name}`"
            :d="incense.path"
            :stroke="line.color"
            :stroke-width="line.width"
            :transform="line.transform"
          />
        </g>
      </g>

      <!-- 休息是一碗茶，青花線一圈是一分鐘 -->
      <g v-else>
        <circle cx="300" cy="300" fill="#CFCBBE" r="256" />
        <circle cx="306" cy="310" fill="#F2EFE6" r="246" />

        <circle
          v-for="minute in 5"
          :key="minute"
          cx="300"
          cy="300"
          fill="none"
          :r="getTeaRadius(minute)"
          stroke="#2F5C9A"
          :stroke-width="minute === 5 ? 7 : 3"
        />

        <circle ref="teaEdge" cx="300" cy="300" fill="#F0B860" />
        <circle ref="tea" cx="300" cy="300" fill="url(#incense-tea)" />

        <g ref="leaf">
          <path d="M-26 6Q-4 -16 28 -6Q8 14 -26 6Z" fill="#4C5A24" />
          <path d="M-26 6Q2 -2 28 -6" fill="none" stroke="#7F8F48" stroke-width="2" />
        </g>
      </g>
    </svg>

    <div :aria-label="timeLabel" class="hour" role="timer">
      <strong>{{ hour.main }}</strong>
      <span>{{ hour.rest }}</span>
    </div>

    <canvas ref="smokeCanvas" aria-hidden="true" class="smoke"></canvas>
  </div>
</template>

<script setup>
import { useResizeObserver } from '@vueuse/core'
import { computed, onMounted, useTemplateRef } from 'vue'
import { roundProps, SLOW_FPS, useRound } from '@/composables/useRound'
import { cutText, getTextWidth } from '@/utils/getTextWidth'
import { createIncensePath, LANES } from '@/utils/incensePath'
import { createSmoke } from '@/utils/smoke'
import { toHanNumber } from '@/utils/toHanNumber'

const incense = createIncensePath()

// 同一條迴紋畫很多次，每次只露出其中一段
const LINES = [
  { name: 'ash', color: '#A79CA2', width: 16, transform: 'translate(1.4 2.6)' },
  { name: 'ash', color: '#F1ECEC', width: 14 },
  { name: 'powder', color: '#8F848B', width: 19, transform: 'translate(2 4)' },
  { name: 'powder', color: '#6A3F27', width: 17 },
  { name: 'powder', color: '#8D5B38', width: 6, transform: 'translate(-2.4 -3)' },
  { name: 'char', color: '#241512', width: 16 },
  { name: 'ember', color: '#FF5B27', width: 15 },
  { name: 'ember', color: '#FFD08A', width: 6 },
]

// 香爐中間的五角星，是番茄的蒂頭
const STAR = `M${Array.from({ length: 10 }, (_, i) => {
  const angle = -Math.PI / 2 + (i / 10) * Math.PI * 2
  const radius = i % 2 === 0 ? 27 : 9
  return `${(300 + Math.cos(angle) * radius).toFixed(1)} ${(300 + Math.sin(angle) * radius).toFixed(1)}`
}).join('L')}Z`

const props = defineProps(roundProps)

const { ended, finishRound, getProgress, minutes, round, secondsLeft, timeLabel } = useRound(
  props,
  {
    endTime: 2200,
    fpsLimit: SLOW_FPS,
    onFrame: (duration) => draw(duration),
    onReset: () => {
      fade = 1
      burnt = -1
    },
  },
)

const dish = useTemplateRef('dish')
const lines = useTemplateRef('line')
const tea = useTemplateRef('tea')
const teaEdge = useTemplateRef('teaEdge')
const leaf = useTemplateRef('leaf')
const smokeCanvas = useTemplateRef('smokeCanvas')

// 事項最多寫三十二個字
const taskText = computed(() => cutText(round.value.task, 32))

// 時間用國字寫，例如 十四分 三十三秒
const hour = computed(() => {
  if (ended.value) {
    if (props.stopped) return { main: '香燒完', rest: '今天做完了' }
    return round.value.isBreak
      ? { main: '茶涼了', rest: '回去工作' }
      : { main: '香燒完', rest: '去喝盞茶' }
  }
  if (minutes.value === 0) return { main: `${toHanNumber(secondsLeft.value)}秒`, rest: '' }
  return {
    main: `${toHanNumber(minutes.value)}分`,
    rest: `${toHanNumber(secondsLeft.value % 60)}秒`,
  }
})

// 茶剩下幾分鐘時的半徑
const getTeaRadius = (minute) => 74 + minute * 32

let smoke
onMounted(() => {
  smoke = createSmoke(smokeCanvas.value)
})

// 盤子在畫布上的位置
let origin
useResizeObserver([smokeCanvas, dish], () => {
  if (smokeCanvas.value.clientWidth === 0) return
  smoke.resize()
  const canvasRect = smokeCanvas.value.getBoundingClientRect()
  const dishRect = dish.value.getBoundingClientRect()
  origin = {
    x: dishRect.left - canvasRect.left,
    y: dishRect.top - canvasRect.top,
    scale: dishRect.width / 600,
  }
  draw(0)
})

let time = 0
// 結束時煙慢慢散掉
let fade = 1
// 畫面上燒到哪裡
let burnt = -1

// 只露出 from 到 to 這一段
const cutLine = (element, from, to) => {
  element.style.visibility = to - from > 0.5 ? '' : 'hidden'
  element.style.strokeDasharray = `${Math.max(0.1, to - from).toFixed(1)} ${incense.length + 50}`
  element.style.strokeDashoffset = (-from).toFixed(1)
}

const drawIncense = (length) => {
  const ranges = {
    ash: [0, length - 12],
    powder: [length, incense.length],
    char: [Math.max(0, length - 16), length],
    ember: [Math.max(0, length - 3), length + 6],
  }
  for (const [i, { name }] of LINES.entries()) cutLine(lines.value[i], ...ranges[name])
}

const drawTea = () => {
  const radius = getTeaRadius((1 - getProgress()) * 5)
  tea.value.setAttribute('r', radius)
  teaEdge.value.setAttribute('r', radius + 4)
  const drift = (radius - 50) * 0.5
  const x = 300 + Math.cos(time * 0.3) * drift
  const y = 300 + Math.sin(time * 0.3) * drift
  leaf.value.setAttribute('transform', `translate(${x} ${y}) rotate(${time * 14})`)
}

const draw = (duration) => {
  if (!origin) return
  time += duration
  if (ended.value) fade = Math.max(0, fade - duration * 1.4)
  smoke.clear()

  if (round.value.isBreak) {
    drawTea()
    smoke.drawSmoke({
      x: origin.x + 300 * origin.scale,
      y: origin.y + 290 * origin.scale,
      height: 380 * origin.scale + 60,
      opacity: 0.55 * fade,
      time,
    })
    return
  }

  const length = incense.getLength(getProgress() * LANES)
  // 一秒只燒一點點，差很少就不用重畫
  if (Math.abs(length - burnt) > 0.4) {
    burnt = length
    drawIncense(length)
  }

  const fire = incense.getPoint(Math.min(incense.length, length + 3))
  const x = origin.x + fire.x * origin.scale
  const y = origin.y + fire.y * origin.scale
  smoke.drawGlow(x, y, 40 * origin.scale + 10, (0.51 + 0.11 * Math.sin(time * 3.1)) * fade)
  smoke.drawSmoke({ x, y, height: 372 * origin.scale + 70, opacity: fade, time })
}

defineExpose({ finishRound })
</script>

<style scoped>
.study {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) min(92cqh, 600px, 50cqw) minmax(0, 1fr);
  gap: clamp(18px, 4.6cqw, 72px);
  align-items: center;
  width: 100%;
  padding-inline: 16px;
  font-family: var(--v-font-heading);
}

.dish {
  display: block;
  width: 100%;
  border-radius: 50%;
  box-shadow: 0 26px 34px -10px rgb(16 6 20 / 0.6);
}

.rim {
  fill: url(#incense-glaze);
}

/* 茶碗放在木頭托盤上 */
.study--break .rim {
  fill: #7a5636;
}

/* 燒完的灰被吹散 */
.study--over .line--ash,
.study--over .line--char {
  opacity: 0;
  transition: opacity 1.4s 0.4s;
}

.study--over .line--ember {
  opacity: 0;
  transition: opacity 0.6s;
}

/* 直寫的紙條，蓋一個章 */
.slip {
  display: flex;
  gap: 18px;
  align-items: center;
  justify-self: end;
  max-height: 90cqh;
  padding: 24px 13px 14px;
  background: #f6efea;
  color: #2a1a24;
  box-shadow: 0 14px 22px -10px rgb(16 6 20 / 0.6);
  writing-mode: vertical-rl;
}

.slip h1 {
  overflow: hidden;
  flex: 1;
  min-height: min(180px, 42cqh);
  max-width: 6.7em;
  /* 先試一行，放不下就用 20px 排成幾行，再放不下才縮小 */
  font-size: clamp(
    15px,
    max(62cqh / var(--length), min(20px, 50cqh * 3.2 / var(--length))),
    min(38px, 7.4cqh)
  );
  font-weight: 400;
  letter-spacing: 0.1em;
  line-height: 1.3;
  overflow-wrap: anywhere;
}

.seal {
  display: grid;
  flex: none;
  place-items: center;
  width: 40px;
  height: 56px;
  background: #cf3d20;
  color: #fff;
  font-size: 20px;
  line-height: 1;
}

.hour {
  display: grid;
  gap: 10px;
  justify-self: start;
  line-height: 1.08;
  writing-mode: vertical-rl;
}

.hour strong {
  font-size: clamp(40px, min(16.5cqh, 8.4cqw), 100px);
  font-weight: 400;
}

.hour span {
  padding-top: 0.4em;
  font-size: clamp(22px, min(8cqh, 4.2cqw), 48px);
}

.smoke {
  position: absolute;
  inset: -80px 0 0;
  width: 100%;
  height: calc(100% + 80px);
  pointer-events: none;
}

/* 直的畫面，由上往下排 */
@container stage (aspect-ratio < 1) {
  .study {
    grid-template-columns: minmax(0, 1fr);
    gap: min(18px, 3cqh);
    justify-items: center;
  }

  .dish {
    order: -1;
    width: min(88cqw, 56cqh);
  }

  .hour {
    display: flex;
    align-items: baseline;
    justify-self: center;
    writing-mode: horizontal-tb;
  }

  .hour strong {
    font-size: clamp(36px, min(9cqh, 15cqw), 90px);
  }

  .hour span {
    padding: 0;
    font-size: clamp(22px, min(5.6cqh, 9.4cqw), 52px);
  }

  .slip {
    justify-self: center;
    order: 2;
    max-width: 92cqw;
    padding: 8px 14px 8px 18px;
    writing-mode: horizontal-tb;
  }

  .slip h1 {
    display: -webkit-box;
    min-height: 0;
    max-width: none;
    font-size: clamp(18px, 70cqw / var(--length), min(28px, 6cqh));
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }

  .seal {
    width: 46px;
    height: 34px;
    font-size: 18px;
  }
}

@media (prefers-color-scheme: dark) {
  .dish {
    filter: brightness(0.86);
  }

  .slip {
    background: #d9d0ce;
  }
}

@media (prefers-reduced-motion: reduce) {
  .study--over .line--ash,
  .study--over .line--char,
  .study--over .line--ember {
    transition: none;
  }
}
</style>
