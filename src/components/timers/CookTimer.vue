<template>
  <div
    class="kitchen"
    :class="{
      'kitchen--break': round.isBreak,
      'kitchen--cooking': isCooking,
      'kitchen--done': ended && !round.isBreak,
    }"
  >
    <div class="counter"></div>

    <div class="memo">
      <span>{{ label }}</span>
      <h1>{{ round.task }}</h1>
    </div>

    <svg ref="cooker" :aria-label="timeLabel" class="cooker" role="timer" viewBox="0 0 640 540">
      <defs>
        <linearGradient id="cook-enamel" x1="0" x2="1">
          <stop offset="0" stop-color="#7A0E0B" />
          <stop offset="0.13" stop-color="#C9241A" />
          <stop offset="0.25" stop-color="#F04A38" />
          <stop offset="0.42" stop-color="#DC2C1F" />
          <stop offset="0.74" stop-color="#BC1D14" />
          <stop offset="1" stop-color="#6E0C09" />
        </linearGradient>

        <linearGradient id="cook-steel" x1="0" x2="1">
          <stop offset="0" stop-color="#7C878E" />
          <stop offset="0.16" stop-color="#EEF2F4" />
          <stop offset="0.34" stop-color="#B9C3C9" />
          <stop offset="0.5" stop-color="#F8FAFB" />
          <stop offset="0.7" stop-color="#A3AEB5" />
          <stop offset="0.88" stop-color="#DDE3E6" />
          <stop offset="1" stop-color="#707B82" />
        </linearGradient>

        <linearGradient id="cook-dome" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stop-color="#FFF" stop-opacity="0.75" />
          <stop offset="0.45" stop-color="#FFF" stop-opacity="0" />
          <stop offset="1" stop-color="#2F3A41" stop-opacity="0.34" />
        </linearGradient>

        <clipPath id="cook-pot">
          <ellipse cx="320" cy="222" rx="200" ry="29" />
          <rect height="162" width="400" x="120" y="60" />
        </clipPath>
      </defs>

      <!-- 影子、腳和把手 -->
      <ellipse cx="330" cy="508" fill="#3A1A10" opacity="0.34" rx="262" ry="22" />
      <path d="M186 488h52l-6 24h-40zM402 488h52l-6 24h-40z" fill="#1E1A1B" />
      <path d="M116 262H82q-26 0-26 26v30q0 26 26 26h38z" fill="#1E1A1B" />
      <path d="M524 262h34q26 0 26 26v30q0 26-26 26h-38z" fill="#1E1A1B" />
      <path d="M112 274H86q-16 0-16 16v6q0-12 16-12h26z" fill="#6A6466" />
      <path d="M528 274h26q16 0 16 16v6q0-12-16-12h-26z" fill="#4B4648" />

      <!-- 鍋身 -->
      <path
        d="M106 230L112 430Q114 480 168 490Q320 514 472 490Q526 480 528 430L534 230A214 34 0 0 1 106 230Z"
        fill="url(#cook-enamel)"
      />

      <path
        d="M112 430Q114 480 168 490Q320 514 472 490Q526 480 528 430Q526 462 470 471Q320 494 170 471Q114 462 112 430Z"
        fill="#5C0A07"
        opacity="0.55"
      />

      <path
        d="M127 272Q126 262 135 264L148 268Q155 270 155 278L162 424Q162 434 153 432L143 429Q135 427 135 418Z"
        fill="#FFF"
        opacity="0.4"
      />

      <ellipse cx="320" cy="226" fill="url(#cook-steel)" rx="222" ry="36" />
      <ellipse cx="320" cy="222" fill="#3A0705" rx="204" ry="30" />

      <!-- 鍋子裡面是番茄炒蛋飯 -->
      <g clip-path="url(#cook-pot)">
        <ellipse cx="320" cy="224" fill="#D9D2C4" rx="196" ry="26" />

        <path
          d="M128 226Q150 176 226 168Q300 146 392 162Q488 172 512 226Q420 262 320 260Q210 260 128 226Z"
          fill="#FFFDF6"
        />

        <ellipse
          v-for="(grain, idx) in GRAINS"
          :key="idx"
          :cx="grain.x"
          :cy="grain.y"
          fill="#E9E1D0"
          rx="6"
          ry="2.6"
          :transform="`rotate(${grain.angle} ${grain.x} ${grain.y})`"
        />

        <path
          d="M214 178Q240 156 272 172Q296 186 270 200Q236 212 214 198Q200 188 214 178ZM356 168Q392 150 424 170Q446 190 414 202Q372 208 352 194Q340 180 356 168ZM288 200Q318 186 348 202Q362 218 332 226Q296 230 282 218Q274 208 288 200Z"
          fill="#FFC833"
        />

        <path
          d="M224 178Q242 166 262 176Q250 184 230 186ZM368 170Q390 160 410 172Q396 180 374 180Z"
          fill="#FFE07A"
        />

        <path
          d="M262 160Q292 138 318 160Q322 184 290 188Q262 184 262 160ZM322 176Q346 156 370 174Q374 196 346 200Q322 196 322 176ZM188 194Q210 180 228 196Q230 214 206 216Q186 212 188 194ZM418 194Q442 178 460 196Q462 214 438 216Q416 212 418 194Z"
          fill="#E4311F"
        />

        <path
          d="M270 160Q290 146 308 158Q292 160 276 170ZM330 176Q346 164 360 174Q348 176 336 184Z"
          fill="#FF8B76"
        />

        <g fill="#2B8A3C">
          <circle cx="304" cy="194" r="5" />
          <circle cx="246" cy="208" r="4.5" />
          <circle cx="392" cy="212" r="5" />
          <circle cx="340" cy="212" r="4" />
          <circle cx="236" cy="172" r="4" />
          <circle cx="440" cy="184" r="4" />
        </g>
      </g>

      <path
        d="M116 222A204 30 0 0 0 524 222L534 228A214 36 0 0 1 106 228Z"
        fill="url(#cook-steel)"
      />

      <!-- 鍋蓋，外層是掀開和拿下來，裡層是快煮好時的跳動 -->
      <g class="lid">
        <g ref="lid" class="lid-inner">
          <path
            d="M104 214C108 146 198 98 320 98C442 98 532 146 536 214A216 34 0 0 1 104 214Z"
            fill="url(#cook-steel)"
          />

          <path
            d="M104 214C108 146 198 98 320 98C442 98 532 146 536 214A216 34 0 0 1 104 214Z"
            fill="url(#cook-dome)"
          />

          <path
            d="M118 190Q200 236 320 236Q440 236 522 190"
            fill="none"
            opacity="0.6"
            stroke="#5F6A71"
            stroke-width="3"
          />

          <path d="M170 164Q214 122 288 114Q224 134 192 176Z" fill="#FFF" opacity="0.85" />

          <path
            d="M320 112Q292 108 262 128Q256 116 278 104Q264 98 250 100Q284 84 310 96L314 74Q312 64 322 62Q334 62 333 74L332 96Q360 84 392 100Q376 98 364 104Q386 116 378 128Q350 108 320 112Z"
            fill="#2E8B3D"
          />

          <path
            d="M320 112Q350 108 378 128Q386 116 364 104Q344 98 332 96L333 74Q334 66 326 62Q330 82 322 98Q320 104 320 112Z"
            fill="#1D6A2B"
          />
        </g>
      </g>

      <text class="time" text-anchor="middle" x="320" y="362">{{ clock }}</text>

      <!-- 開關，煮飯時按下去，時間到會跳起來 -->
      <g class="switch">
        <rect
          fill="#FFF6E8"
          height="86"
          rx="16"
          stroke="#7A0E0B"
          stroke-width="4"
          width="212"
          x="214"
          y="386"
        />

        <circle class="light light--cook" cx="250" cy="414" r="10" />
        <circle class="light light--warm" cx="390" cy="414" r="10" />
        <text text-anchor="middle" x="250" y="454">煮飯</text>
        <text text-anchor="middle" x="390" y="454">保溫</text>
        <rect fill="#2A2224" height="70" rx="9" width="32" x="304" y="394" />

        <g class="lever">
          <rect fill="#0E0B0C" height="28" rx="9" width="56" x="292" y="396" />
          <rect fill="#5B5254" height="13" rx="6" width="48" x="296" y="398" />
        </g>
      </g>
    </svg>

    <!-- 手機沒有位置放在旁邊，量杯改放到牆上 -->
    <i class="shelf"></i>

    <!-- 量杯，水位就是剩下的時間，一格一分鐘 -->
    <svg aria-hidden="true" class="cup" viewBox="0 0 220 312">
      <defs>
        <clipPath id="cook-cup">
          <path d="M22 42L38 270Q40 282 52 282H128Q140 282 142 270L158 42Z" />
        </clipPath>
      </defs>

      <ellipse cx="104" cy="294" fill="#3A1A10" opacity="0.3" rx="92" ry="11" />

      <path
        d="M154 84H186Q208 84 206 108L198 190Q196 214 172 214H146"
        fill="none"
        opacity="0.92"
        stroke="#FFF"
        stroke-linejoin="round"
        stroke-width="15"
      />

      <path
        d="M22 42L38 270Q40 282 52 282H128Q140 282 142 270L158 42Z"
        fill="#FFF"
        opacity="0.62"
      />

      <g clip-path="url(#cook-cup)">
        <g ref="water">
          <rect :fill="drink.color" height="300" width="180" />
          <ellipse cx="90" cy="0" :fill="drink.surface" rx="74" ry="7" />
        </g>
      </g>

      <g class="ticks">
        <template v-for="tick in ticks" :key="tick.minute">
          <path :d="`M${tick.x} ${tick.y}h${tick.isLong ? 34 : 17}`" />
          <text v-if="tick.isLong" dy="0.34em" :x="tick.x + 42" :y="tick.y">{{ tick.minute }}</text>
        </template>
      </g>

      <path d="M6 34H160L158 48H24Q8 48 6 34Z" fill="#FFF" />

      <path
        d="M128 66L118 262"
        opacity="0.75"
        stroke="#FFF"
        stroke-linecap="round"
        stroke-width="9"
      />
    </svg>

    <canvas ref="steamCanvas" aria-hidden="true" class="steam"></canvas>

    <transition name="bubble">
      <div v-if="ended" class="bubble" role="status">{{ message }}</div>
    </transition>
  </div>
</template>

<script setup>
import { useResizeObserver } from '@vueuse/core'
import { computed, onMounted, useTemplateRef } from 'vue'
import { roundProps, SLOW_FPS, useRound } from '@/composables/useRound'
import { seededRandom } from '@/utils/seededRandom'
import { createSteam } from '@/utils/steam'

// 飯粒的位置
const GRAINS = Array.from({ length: 46 }, (_, i) => ({
  x: Math.round(150 + seededRandom(i + 40) * 340),
  y: Math.round(186 + seededRandom(i + 90) * 52),
  angle: Math.round(seededRandom(i + 7) * 180),
}))

// 量杯裡空的和滿的水位
const CUP_BOTTOM = 270
const CUP_DEPTH = 206

// 蒸氣從哪裡冒出來，位置是電鍋 SVG 裡的座標
const LID_SPOTS = [
  { x: 118, y: 206, side: -1 },
  { x: 522, y: 206, side: 1 },
  { x: 320, y: 92, side: 0 },
]
const FOOD_SPOTS = [
  { x: 230, y: 176, side: 0 },
  { x: 320, y: 156, side: 0 },
  { x: 410, y: 172, side: 0 },
]

const props = defineProps(roundProps)

const { clock, ended, finishRound, getLeft, getProgress, isStatic, round, timeLabel } = useRound(
  props,
  {
    endTime: 2500,
    // 按暫停之後，讓已經冒出來的蒸氣散掉
    settleTime: 2600,
    fpsLimit: SLOW_FPS,
    onFrame: (duration) => draw(duration),
    onEnd: () => {
      // 鍋蓋被蒸氣頂開
      if (!round.value.isBreak && !isStatic.value) burstTime = 0.45
    },
    onReset: () => {
      burstTime = 0
    },
  },
)

const cooker = useTemplateRef('cooker')
const lid = useTemplateRef('lid')
const water = useTemplateRef('water')
const steamCanvas = useTemplateRef('steamCanvas')

// 開關是按下去的
const isCooking = computed(() => !round.value.isBreak && !ended.value && !props.stopped)

const label = computed(() => {
  if (props.paused) return '暫停中'
  if (round.value.isBreak) return '先吃飯'
  return props.stopped && !ended.value ? '等一下煮' : '現在煮'
})
const message = computed(() => {
  if (props.stopped) return '全部煮好了'
  return round.value.isBreak ? '吃飽了' : '跳起來了'
})

// 工作是水，休息是麥茶
const drink = computed(() =>
  round.value.isBreak
    ? { color: '#A8561A', surface: '#D08A45' }
    : { color: '#2F9FDD', surface: '#8FD6F7' },
)
const ticks = computed(() => {
  const count = round.value.isBreak ? 5 : 25
  return Array.from({ length: count }, (_, i) => {
    const minute = i + 1
    const height = (minute / count) * CUP_DEPTH
    return {
      minute,
      x: 44 - height * 0.083,
      y: CUP_BOTTOM - height,
      isLong: count === 5 || minute % 5 === 0,
    }
  })
})

let steam
onMounted(() => {
  steam = createSteam(steamCanvas.value)
})

// 電鍋在畫布上的位置
let origin
useResizeObserver([steamCanvas, cooker], () => {
  if (steamCanvas.value.clientWidth === 0) return
  steam.resize()
  const canvasRect = steamCanvas.value.getBoundingClientRect()
  const cookerRect = cooker.value.getBoundingClientRect()
  origin = {
    x: cookerRect.left - canvasRect.left,
    y: cookerRect.top - canvasRect.top,
    scale: cookerRect.width / 640,
  }
  draw(0)
})

const puff = (spots, power) => {
  const { x, y, side } = spots[Math.floor(Math.random() * spots.length)]
  const { scale } = origin
  steam.puff({ x: origin.x + x * scale, y: origin.y + y * scale, scale }, power, side)
}

let time = 0
// 還沒冒出來的蒸氣，滿 1 就冒一團
let spareSteam = 0
// 幾秒後噴出大量蒸氣，0 代表不用噴
let burstTime = 0

const draw = (duration) => {
  if (!origin) return
  time += duration
  const { isBreak, total } = round.value
  const isMoving = duration > 0 && !props.paused && !props.stopped && !ended.value

  const wave = isMoving ? Math.sin(time * 5) * 0.8 : 0
  const level = CUP_BOTTOM - (1 - getProgress()) * CUP_DEPTH + wave
  water.value.style.transform = `translateY(${level}px)`

  // 快煮好的時候蒸氣變多，鍋蓋一直跳
  const boilTime = Math.min(300, total * 0.2)
  const boil = isBreak ? 0 : Math.max(0, 1 - getLeft() / boilTime)
  const rattle = isMoving && boil > 0 ? 0.3 + 0.9 * boil : 0
  lid.value.style.transform = `translateY(${-Math.abs(Math.sin(time * 17)) * 3.4 * rattle}px) rotate(${Math.sin(time * 29) * 0.55 * rattle}deg)`

  if (isMoving) {
    spareSteam += duration * (4 + 28 * boil)
    for (; spareSteam > 1; spareSteam--) puff(isBreak ? FOOD_SPOTS : LID_SPOTS, isBreak ? 0.6 : 0.9)
  }
  if (burstTime > 0) {
    burstTime -= duration
    if (burstTime <= 0) {
      for (let i = 0; i < 64; i++) puff(FOOD_SPOTS, 1 + Math.random() * 1.6)
    }
  }
  steam.draw(duration)
}

defineExpose({ finishRound })
</script>

<style scoped>
.kitchen {
  position: relative;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: clamp(0px, 2cqw, 30px);
  width: 100%;
  height: 100%;
  padding: 0 16px 6px;
  font-family: var(--v-font-heading);
}

/* 磨石子檯面，往下鋪到按鈕後面 */
.counter {
  position: absolute;
  z-index: -1;
  inset: 82% -240px -400px 0;
  border-top: 8px solid #fff;
  background: url('@/assets/terrazzo.svg') 50% 0;
}

.cooker {
  flex: none;
  width: min(560px, 98cqh, 56cqw);
  overflow: visible;
}

.time {
  fill: #fff6e8;
  font-size: 116px;
  font-variant-numeric: tabular-nums;
  font-weight: 900;
}

.switch text {
  fill: #3a1512;
  font-size: 29px;
  font-weight: 900;
}

.light {
  fill: #b9a797;
}

.kitchen--cooking .light--cook {
  fill: #ff3420;
  stroke: #fff;
  stroke-width: 3;
}

.kitchen--break .light--warm,
.kitchen--done .light--warm {
  fill: #ff9416;
  stroke: #fff;
  stroke-width: 3;
}

.lever {
  transition: transform 0.35s cubic-bezier(0.3, 2.4, 0.5, 1);
}

.kitchen--cooking .lever {
  transform: translateY(38px);
  transition: transform 0.12s ease-in;
}

.lid {
  transform-box: fill-box;
  transform-origin: 50% 88%;
}

.lid-inner {
  transform-box: fill-box;
  transform-origin: 50% 88%;
}

/* 開關先跳起來，鍋蓋再被蒸氣頂開 */
.kitchen--done .lid {
  transform: translate(30px, -108px) rotate(15deg);
  transition: transform 0.7s cubic-bezier(0.25, 1.9, 0.5, 1) 0.42s;
}

/* 休息時鍋蓋拿下來，斜靠在旁邊 */
.kitchen--break .lid {
  transform: translate(-252px, 128px) rotate(-68deg);
  transition: transform 0.6s cubic-bezier(0.22, 1, 0.36, 1);
}

.cup {
  flex: none;
  width: min(158px, 27cqh, 16cqw);
}

.shelf {
  display: none;
}

.ticks {
  fill: #b01e15;
  stroke: #b01e15;
  stroke-width: 3;
}

/* 有白邊，在水裡面也看得清楚 */
.ticks text {
  font-size: 25px;
  font-weight: 900;
  paint-order: stroke;
  stroke: rgb(255 255 255 / 0.85);
  stroke-linejoin: round;
  stroke-width: 7px;
}

/* 用番茄磁鐵吸在牆上的便條紙 */
.memo {
  position: absolute;
  z-index: -1;
  top: 8%;
  left: max(16px, 50% - 540px);
  display: grid;
  gap: 2px;
  width: clamp(130px, 19cqw, 218px);
  padding: 34px 16px 18px;
  background: #fff;
  color: #2a1412;
  line-height: 1.35;
  box-shadow: 0 10px 18px -8px rgb(10 40 60 / 0.55);
  transform: rotate(-4deg);
}

.memo::before {
  position: absolute;
  top: 8px;
  left: 50%;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: radial-gradient(circle at 36% 32%, #ff9c8a 0 14%, #e4311f 18% 62%, #a81a10);
  box-shadow: 0 3px 4px rgb(0 0 0 / 0.35);
  content: '';
  transform: translateX(-50%);
}

.memo h1 {
  display: -webkit-box;
  overflow: hidden;
  font-size: clamp(20px, 2.4cqw, 29px);
  font-weight: 900;
  line-height: 1.25;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 4;
}

.steam {
  position: absolute;
  inset: -64px 0 0;
  width: 100%;
  height: calc(100% + 64px);
  pointer-events: none;
}

.bubble {
  position: absolute;
  top: 4%;
  right: max(12px, 50% - 540px);
  padding: 10px 24px 14px;
  border-radius: 30px;
  background: #fff;
  color: #c3231a;
  font-size: clamp(27px, 4.4cqw, 52px);
  font-weight: 900;
  line-height: 1.2;
  box-shadow: 0 14px 22px -10px rgb(10 40 60 / 0.6);
}

.bubble::after {
  position: absolute;
  top: calc(100% - 6px);
  left: 22%;
  border: solid transparent;
  border-width: 0 30px 26px 0;
  border-right-color: #fff;
  content: '';
}

.bubble-enter-active {
  transition: transform 0.45s cubic-bezier(0.3, 1.9, 0.5, 1) 0.1s;
}

.bubble-enter-from {
  transform: scale(0);
}

.bubble-leave-active {
  transition: opacity 0.15s;
}

.bubble-leave-to {
  opacity: 0;
}

/* 直的畫面 */
@container stage (aspect-ratio < 0.95) {
  .kitchen {
    --cooker: min(88cqw, 560px, 62cqh);
    --shelf: calc(var(--cooker) * 0.78 + 5cqh);
  }

  .cooker {
    width: var(--cooker);
  }

  .shelf {
    position: absolute;
    right: 5cqw;
    bottom: var(--shelf);
    display: block;
    width: min(39cqw, 27cqh);
    height: 10px;
    border-radius: 3px;
    background: #fff;
    box-shadow: 0 12px 12px -6px rgb(10 40 60 / 0.5);
  }

  .cup {
    position: absolute;
    right: 8cqw;
    bottom: calc(var(--shelf) + 4px);
    width: min(32cqw, 22cqh);
  }

  .memo {
    top: 3%;
    left: 6cqw;
    width: min(46cqw, 240px);
  }

  .memo h1 {
    font-size: clamp(20px, 6cqw, 32px);
  }

  .bubble {
    top: 34%;
  }

  /* 鍋子往左移一點，右邊才放得下鍋蓋 */
  .kitchen--break .cooker {
    transform: translateX(-8cqw);
  }

  .kitchen--break .lid {
    transform: translate(252px, 128px) rotate(68deg);
  }
}

@media (prefers-color-scheme: dark) {
  .counter {
    filter: brightness(0.55);
  }

  .memo,
  .bubble {
    background: #e8e2d8;
  }

  .bubble::after {
    border-right-color: #e8e2d8;
  }
}

@media (prefers-reduced-motion: reduce) {
  .lever,
  .lid,
  .bubble {
    transition: none !important;
  }
}
</style>
