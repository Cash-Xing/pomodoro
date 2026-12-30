<template>
  <div ref="map" class="map">
    <svg v-if="line" aria-hidden="true" :viewBox="`0 0 ${width} ${height}`">
      <!-- 河和其他路線，淡淡的在後面 -->
      <path class="river" :d="scenery.river" :stroke-width="scenery.riverWidth" />
      <path v-for="path in scenery.lines" :key="path" class="other-line" :d="path" />

      <!-- 走過的變淡，剩下的才是路線的顏色 -->
      <path class="line line--passed" :d="line.path" />
      <path ref="rest" class="line line--rest" :d="line.path" pathLength="1" />

      <path
        class="leaf"
        d="M0 0Q-28 -4 -58 16Q-64 4 -42 -8Q-56 -14 -70 -12Q-36 -28 -10 -16L-6 -38Q-8 -48 2 -50Q14 -50 13 -38L12 -16Q40 -28 72 -12Q56 -14 44 -8Q66 4 58 16Q30 -4 0 0Z"
        :transform="`translate(${terminal.x} ${terminal.y - 17}) scale(${scale * 0.56})`"
      />

      <g v-for="station in stations" :key="station.name" :class="`station--${station.state}`">
        <circle v-if="station !== terminal" :cx="station.x" :cy="station.y" :r="6.4 * scale" />

        <text
          v-if="station.isLabelled"
          dy="0.36em"
          :font-size="fontSize"
          :text-anchor="station.anchor"
          :x="station.labelX"
          :y="station.labelY"
        >
          {{ station.name }}
        </text>
      </g>

      <!-- 起站也是終點站 -->
      <g :transform="`translate(${terminal.x} ${terminal.y}) scale(${scale})`">
        <rect
          class="platform"
          :class="{ 'platform--arrived': ended }"
          height="28"
          rx="14"
          width="64"
          x="-32"
          y="-14"
        />
      </g>

      <g ref="train" class="train">
        <rect height="20" rx="8" width="50" x="-25" y="-10" />
        <path d="M-17 -4.5h8v9h-8ZM-5 -4.5h8v9h-8ZM7 -4.5h8v9h-8Z" />
        <circle cx="21" cy="0" r="2.4" />
      </g>
    </svg>

    <div class="board" :style="boardStyle">
      <p class="route">
        <b>{{ round.isBreak ? '休息線' : '番茄線' }}</b>
        往 {{ stationNames.at(-1) }}
      </p>

      <div :aria-label="timeLabel" class="time" role="timer">{{ clock }}</div>
      <h1>{{ round.task }}</h1>
      <p class="message">{{ message }}</p>
    </div>
  </div>
</template>

<script setup>
import { useElementSize } from '@vueuse/core'
import { computed, useTemplateRef, watch } from 'vue'
import { roundProps, SLOW_FPS, useRound } from '@/composables/useRound'
import { createLoopLine } from '@/utils/loopLine'

// 一分鐘一站，最後一站就是時間到
const WORK_STATIONS = [
  '暖身',
  '坐好',
  '靜音',
  '深呼吸',
  '開工',
  '頭緒',
  '慢慢來',
  '順手',
  '專心',
  '喝水',
  '坐直',
  '半途',
  '過半',
  '眨眼',
  '繼續',
  '鬆肩',
  '進度',
  '穩住',
  '加油',
  '衝刺',
  '收尾',
  '檢查',
  '快到了',
  '存檔',
  '休息',
]
const BREAK_STATIONS = ['起身', '倒水', '伸展', '看遠方', '回座']

// 路線最大的尺寸
const MAX_WIDTH = 1240
const MAX_HEIGHT = 640

const props = defineProps(roundProps)

const { clock, ended, finishRound, getPassedCount, getProgress, round, timeLabel } = useRound(
  props,
  {
    endTime: 2600,
    settleTime: 1200,
    fpsLimit: SLOW_FPS,
    onFrame: (duration) => draw(duration),
    onReset: () => {
      // 終點就是起點，車子不用動，路線重新亮起來就好
      position = 0
    },
  },
)

const map = useTemplateRef('map')
const rest = useTemplateRef('rest')
const train = useTemplateRef('train')

const { width, height } = useElementSize(map)

// 路線的範圍，旁邊要留位置寫站名
const box = computed(() => {
  const marginX = Math.max(width.value < 600 ? 60 : 84, (width.value - MAX_WIDTH) / 2)
  const marginY = Math.max(height.value < 420 ? 32 : 42, (height.value - MAX_HEIGHT) / 2)
  return {
    left: marginX,
    top: marginY,
    right: width.value - marginX,
    bottom: height.value - marginY,
  }
})
const line = computed(() => (width.value > 0 ? createLoopLine(box.value) : null))

const stationNames = computed(() => (round.value.isBreak ? BREAK_STATIONS : WORK_STATIONS))
const spacing = computed(() => line.value.length / stationNames.value.length)
// 站跟站越遠，站名就越大，但是旁邊要放得下三個字
const fontSize = computed(() =>
  Math.min(20, (box.value.left - 18) / 3.1, Math.max(12.5, 6 + spacing.value * 0.12)),
)
const scale = computed(() => (width.value < 600 || height.value < 420 ? 0.84 : 1.1))

// 已經過了幾站
const passedCount = computed(() => getPassedCount(stationNames.value.length))

const stations = computed(() => {
  const count = stationNames.value.length
  return stationNames.value.map((name, i) => {
    const isTerminal = i === count - 1
    const { x, y, angle } = line.value.getPoint(isTerminal ? 0 : (i + 1) / count)
    // 站名寫在路線外面，終點站的寫在裡面
    const direction = isTerminal ? { x: 0, y: 1 } : { x: Math.sin(angle), y: -Math.cos(angle) }
    const offset = isTerminal ? 32 : 9 * scale.value + fontSize.value * 0.75
    let state = i < passedCount.value ? 'passed' : 'rest'
    if (i === passedCount.value) state = 'next'

    let anchor = 'middle'
    if (Math.abs(direction.x) > 0.4) anchor = direction.x > 0 ? 'start' : 'end'
    return {
      name,
      state,
      x,
      y,
      anchor,
      labelX: x + direction.x * offset,
      labelY: y + direction.y * offset,
      // 站太密的時候，只寫下一站和終點站
      isLabelled: isTerminal || state === 'next' || spacing.value > 43,
    }
  })
})
const terminal = computed(() => stations.value.at(-1))

const message = computed(() => {
  if (ended.value) {
    if (props.stopped) return '全部到站，今天收班囉'
    return round.value.isBreak ? '終點站到了，請回座開工' : '終點站到了，請下車休息'
  }
  if (props.paused) return '臨時停車，暫停中'
  if (props.stopped) return '還沒發車'
  return `下一站 ${stationNames.value[passedCount.value]}`
})

// 倒數的文字放在路線裡面
const boardStyle = computed(() => {
  const { left, top, right, bottom } = box.value
  const padding = 22
  const terminalSpace = 48 * scale.value
  return {
    left: `${left + padding}px`,
    top: `${top + padding + terminalSpace}px`,
    width: `${right - left - padding * 2}px`,
    height: `${bottom - top - padding * 2 - terminalSpace}px`,
  }
})

// 河和其他路線也用 45 度轉彎，延伸到畫面外面
const scenery = computed(() => {
  const [w, h] = [width.value, height.value]
  const bend = Math.min(w, h) * 0.34
  return {
    riverWidth: Math.max(34, Math.min(w, h) * 0.13),
    river: `M-400 ${h * 0.84}H${w * 0.14}l${bend} ${-bend}H${w * 0.62}l${bend * 1.4} ${-bend * 1.4}V-200`,
    lines: [
      `M${w * 0.12} -200V${h * 0.2}l${bend} ${bend}V${h + 400}`,
      `M-400 ${h * 0.3}H${w * 0.5}l${bend} ${bend}H${w + 400}`,
      `M${w * 0.96} -200V${h * 0.5}l${-bend} ${bend}V${h + 400}`,
    ],
  }
})

// 車子的位置，還有路線從哪裡開始亮
let position = getProgress()
let litFrom = position

const draw = (duration) => {
  if (!train.value) return

  // 每一站先停一下再開
  const count = stationNames.value.length
  const progress = getProgress() * count
  const index = Math.min(count - 1, Math.floor(progress))
  const travel = Math.min(1, Math.max(0, (progress - index - 0.12) / 0.88))
  const target = (index + travel * travel * (3 - 2 * travel)) / count

  // 跳過和重新開始的時候，不要突然跳過去
  const amount = duration > 0 ? 1 - Math.exp(-duration * 5) : 1
  position += (target - position) * amount
  litFrom += (target - litFrom) * amount

  const { x, y, angle } = line.value.getPoint(position)
  train.value.setAttribute(
    'transform',
    `translate(${x} ${y}) rotate(${(angle * 180) / Math.PI}) scale(${scale.value})`,
  )
  rest.value.setAttribute('stroke-dasharray', `${Math.max(0, 1 - litFrom)} 1`)
  rest.value.setAttribute('stroke-dashoffset', -litFrom)
}
watch(line, () => draw(0), { flush: 'post' })

defineExpose({ finishRound })
</script>

<style scoped>
/* 宣告成顏色，工作和休息切換時才能慢慢變 */
@property --ground {
  inherits: true;
  initial-value: #fff;
  syntax: '<color>';
}

@property --text {
  inherits: true;
  initial-value: #000;
  syntax: '<color>';
}

@property --water {
  inherits: true;
  initial-value: #fff;
  syntax: '<color>';
}

@property --others {
  inherits: true;
  initial-value: #fff;
  syntax: '<color>';
}

.map {
  --ground: rgb(var(--v-theme-background));
  --text: rgb(var(--v-theme-on-background));
  --line: rgb(var(--v-theme-primary));
  --water: #d9e8f2;
  --others: #e1e5e4;
  /* 經過的站名要多深 */
  --passed: 66%;

  position: relative;
  width: 100cqw;
  height: 100cqh;
  color: var(--text);
  font-family: var(--v-font-heading);
  transition:
    --ground 0.4s,
    --text 0.4s,
    --water 0.4s,
    --others 0.4s;
}

/* 休息線是藍底白線 */
:global(.v-theme--breakLight .map) {
  --water: #0a58a6;
  --others: #2571bf;
  --passed: 82%;
}

:global(.v-theme--dark .map) {
  --water: #182734;
  --others: #272d32;
}

:global(.v-theme--breakDark .map) {
  --water: #0b3158;
  --others: #15406d;
}

.map svg {
  position: absolute;
  inset: 0;
  overflow: visible;
  width: 100%;
  height: 100%;
}

.river,
.other-line,
.line {
  fill: none;
  stroke-linejoin: round;
}

.river {
  stroke: var(--water);
}

.other-line {
  stroke: var(--others);
  stroke-width: 9;
}

.line {
  stroke-width: 15;
}

.line--passed {
  stroke: color-mix(in srgb, var(--text) 24%, var(--ground));
}

.line--rest {
  stroke: var(--line);
}

.leaf {
  fill: #2e8b3d;
}

:global(.v-theme--dark .map .leaf),
:global(.v-theme--breakLight .map .leaf),
:global(.v-theme--breakDark .map .leaf) {
  fill: #7fd694;
}

.map circle {
  fill: var(--ground);
  stroke: var(--text);
  stroke-width: 3.4;
}

.map text {
  fill: var(--text);
  font-weight: 500;
}

.station--passed circle {
  stroke: color-mix(in srgb, var(--text) 50%, var(--ground));
}

.station--passed text {
  fill: color-mix(in srgb, var(--text) var(--passed), var(--ground));
}

.map .station--next text {
  font-weight: 900;
}

.platform {
  fill: var(--ground);
  stroke: var(--text);
  stroke-width: 4;
}

.platform--arrived {
  animation: arrive 0.6s ease-in-out 3 alternate;
}

@keyframes arrive {
  to {
    stroke: #f2b600;
    stroke-width: 9;
  }
}

.train rect {
  fill: var(--text);
}

.train path {
  fill: var(--ground);
}

.map .train circle {
  fill: #ffd23f;
  stroke: none;
}

.board {
  position: absolute;
  display: grid;
  align-content: center;
  justify-items: center;
  container-type: size;
  text-align: center;
}

.route,
.message {
  font-size: clamp(15px, min(7cqw, 6cqh), 24px);
  font-weight: 700;
  line-height: 1.4;
}

.route b {
  padding: 0.12em 0.5em 0.16em;
  border-radius: 5px;
  background: var(--line);
  color: var(--ground);
}

.time {
  font-size: min(35cqw, 44cqh, 210px);
  font-variant-numeric: tabular-nums;
  font-weight: 900;
  letter-spacing: -0.02em;
  line-height: 1.12;
}

.board h1 {
  display: -webkit-box;
  overflow: hidden;
  max-width: min(100%, 22em);
  font-size: clamp(18px, min(10cqw, 9.4cqh), 38px);
  font-weight: 900;
  line-height: 1.32;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
}

@media (prefers-reduced-motion: reduce) {
  .platform--arrived {
    animation: none;
  }
}
</style>
