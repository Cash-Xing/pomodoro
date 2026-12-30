<template>
  <div class="deck" :class="{ 'deck--break': round.isBreak }">
    <div ref="cassette" class="cassette">
      <svg aria-hidden="true" viewBox="0 0 1000 632">
        <defs>
          <clipPath id="tape-label">
            <path clip-rule="evenodd" :d="LABEL" />
          </clipPath>

          <clipPath id="tape-window">
            <path :d="WINDOW" />
          </clipPath>
        </defs>

        <!-- 透明的窗戶，左邊的帶子越捲越少，右邊越捲越多 -->
        <g clip-path="url(#tape-window)">
          <circle v-for="x in HUBS" :key="x" ref="packs" class="pack" :cx="x" :cy="HUB_Y" />

          <path class="glare" d="M560 180L700 180L560 420L420 420Z" />
        </g>

        <path class="shell" :d="SHELL" fill-rule="evenodd" />
        <path class="block" :d="BLOCK" fill-rule="evenodd" />

        <g clip-path="url(#tape-label)">
          <rect class="paper" height="632" width="1000" />

          <rect
            v-for="(y, idx) in [316, 350, 384]"
            :key="y"
            :class="`stripe--${idx + 1}`"
            height="34"
            width="1000"
            :y="y"
          />
        </g>

        <g
          v-for="[x, y] in SCREWS"
          :key="`${x}-${y}`"
          :transform="`translate(${x} ${y}) rotate(28)`"
        >
          <circle class="screw" r="13" />
          <path class="slot" d="M-8 0H8M0 -8V8" />
        </g>

        <!-- 兩個轉軸，裡面有六個齒 -->
        <g v-for="x in HUBS" :key="x" ref="hubs" class="hub">
          <circle r="48" />

          <path
            v-for="tooth in 6"
            :key="tooth"
            d="M0 -40V-23"
            :transform="`rotate(${tooth * 60})`"
          />
        </g>
      </svg>

      <strong class="side">{{ round.isBreak ? 'B' : 'A' }}</strong>

      <div class="title">
        <h1 :style="{ '--size': titleSize }">{{ round.task }}</h1>
      </div>

      <p class="state" role="status">
        <v-icon :class="{ blink: state.icon === 'mdi-record' }" :icon="state.icon" size="1.1em" />
        {{ state.text }}
      </p>

      <span class="length"
        >C-{{ round.total < 60 ? round.total : Math.round(round.total / 60) }}</span
      >
    </div>

    <div class="aside">
      <!-- 錄音機上的計數器 -->
      <div :aria-label="timeLabel" class="counter" role="timer">
        <template v-for="(char, idx) in clock" :key="idx">
          <i v-if="char === ':'"></i>

          <span v-else>
            <transition name="roll">
              <b :key="char">{{ char }}</b>
            </transition>
          </span>
        </template>
      </div>

      <!-- 曲目卡 -->
      <ol class="tracks">
        <li
          v-for="track in tracks"
          :key="track.name"
          :aria-hidden="!track.text"
          :class="`track--${track.state}`"
        >
          <b>{{ track.name }}</b>
          <span>{{ track.text }}</span>
        </li>
      </ol>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, useTemplateRef } from 'vue'
import { roundProps, SLOW_FPS, useRound } from '@/composables/useRound'
import { getTextWidth } from '@/utils/getTextWidth'

// 兩個轉軸的位置
const HUBS = [287, 713]
const HUB_Y = 300
// 帶子捲在轉軸上的半徑，沒有帶子和全部捲在同一邊的時候
const EMPTY_RADIUS = 80
const FULL_RADIUS = 238
// 轉軸中間是空的
const HOLE_RADIUS = 38

const WINDOW = 'M287 208H713A92 92 0 0 1 713 392H287A92 92 0 0 1 287 208Z'
const SHELL = `M28 0H972Q1000 0 1000 28V604Q1000 632 972 632H28Q0 632 0 604V28Q0 0 28 0Z${WINDOW}`
const LABEL =
  'M74 40H926Q944 40 944 58V460Q944 478 926 478H74Q56 478 56 460V58Q56 40 74 40Z' +
  'M287 200A100 100 0 0 0 287 400H713A100 100 0 0 0 713 200Z'
// 下面比較厚的地方，有四個洞
const BLOCK =
  'M184 632L224 508H776L816 632Z' +
  'M282 580a18 18 0 1 0 36 0a18 18 0 1 0 -36 0ZM682 580a18 18 0 1 0 36 0a18 18 0 1 0 -36 0Z' +
  'M382 566h30v30h-30ZM588 566h30v30h-30Z'
const SCREWS = [
  [30, 30],
  [970, 30],
  [30, 602],
  [970, 602],
  [500, 566],
]

// 曲目卡有幾行
const TRACK_COUNT = 5

const props = defineProps(roundProps)

const { clock, ended, finishRound, getProgress, isActive, isCounting, isStatic, round, timeLabel } =
  useRound(props, {
    endTime: 2600,
    // 按暫停之後，轉軸慢慢停下來
    settleTime: 900,
    fpsLimit: SLOW_FPS,
    onFrame: (duration) => draw(duration),
    onEnd: (duration) => {
      // 全部錄完就不用翻面
      if (!isStatic.value && !props.stopped) flipOut(duration)
    },
    onReset: () => {
      // 還是同一面，把帶子倒回去就好
      if (side === round.value.isBreak) return
      side = round.value.isBreak
      // 翻面之後，捲好的帶子就到左邊了
      wound = getProgress()
      flipIn()
    },
  })

const cassette = useTemplateRef('cassette')
const packs = useTemplateRef('packs')
const hubs = useTemplateRef('hubs')

const state = computed(() => {
  if (ended.value) {
    if (props.stopped) return { icon: 'mdi-stop', text: '全部錄完了' }
    return {
      icon: 'mdi-stop',
      text: round.value.isBreak ? '聽完了，翻面開工' : '錄完了，翻面休息',
    }
  }
  if (props.paused) return { icon: 'mdi-pause', text: '暫停中' }
  if (props.stopped) return { icon: 'mdi-stop', text: '還沒開始' }
  return round.value.isBreak
    ? { icon: 'mdi-play', text: '播放中' }
    : { icon: 'mdi-record', text: '錄音中' }
})

// 短的事項寫大一點，長的寫成兩行或三行
const titleSize = computed(() => {
  const width = getTextWidth(round.value.task)
  if (width <= 8) return '8.6cqi'
  if (width <= 22) return '6.3cqi'
  return width <= 32 ? '4.5cqi' : '4cqi'
})

// 做完的、現在的，還有接下來的事項，不夠的就留空白
const tracks = computed(() => {
  const { doneTasks, isBreak, nextTasks, task } = round.value
  const count = doneTasks.length
  const next = [...nextTasks, ...Array.from({ length: TRACK_COUNT }, () => '')]
  return [
    ...doneTasks.map((text, i) => ({ name: `A${i + 1}`, state: 'done', text })).slice(-1),
    isBreak
      ? { name: `B${Math.max(1, count)}`, state: 'now', text: task }
      : { name: `A${count + 1}`, state: 'now', text: task },
    ...next.map((text, i) => ({
      name: `A${count + i + (isBreak ? 1 : 2)}`,
      state: 'next',
      text,
    })),
  ].slice(0, TRACK_COUNT)
})

// 目前在哪一面，還有多少帶子捲到右邊了
let side = props.isBreak
let wound = 0
// 轉軸的速度和角度
let speed = 0
const angles = [0, 0]

const draw = (duration) => {
  const progress = getProgress()
  let rolled = progress - wound
  // 跳過和倒帶的時候，快速捲過去
  if (duration > 0 && Math.abs(rolled) > 0.004) rolled *= 1 - Math.exp(-duration * 5)
  wound += rolled

  const target = isCounting.value && !ended.value ? 1 : 0
  speed += (target - speed) * (1 - Math.exp(-duration * 9))

  for (const [i, amount] of [1 - wound, wound].entries()) {
    // 帶子的面積跟長度成正比，所以半徑要開根號
    const radius = Math.sqrt(EMPTY_RADIUS ** 2 + amount * (FULL_RADIUS ** 2 - EMPTY_RADIUS ** 2))
    packs.value[i].setAttribute('r', (radius + HOLE_RADIUS) / 2)
    packs.value[i].setAttribute('stroke-width', radius - HOLE_RADIUS)

    // 帶子的速度一樣，捲得越多轉得越慢
    angles[i] -= (speed * duration * 9000 + Math.max(-0.1, Math.min(0.1, rolled)) * 40_000) / radius
    hubs.value[i].setAttribute('transform', `translate(${HUBS[i]} ${HUB_Y}) rotate(${angles[i]})`)
  }
}
onMounted(() => {
  wound = getProgress()
  draw(0)
})

let flip
// 轉到只看得到側邊，再換成另外一面
const flipOut = (duration) => {
  flip = cassette.value.animate([{ transform: 'none' }, { transform: 'rotateY(90deg)' }], {
    delay: duration - 320,
    duration: 320,
    easing: 'ease-in',
    fill: 'forwards',
  })
}
const flipIn = () => {
  flip?.cancel()
  if (!isActive.value || isStatic.value) return
  cassette.value.animate([{ transform: 'rotateY(-90deg)' }, { transform: 'none' }], {
    duration: 460,
    easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)',
  })
}

defineExpose({ finishRound })
</script>

<style scoped>
.deck {
  --shell: #25211f;
  --shell-light: #3a3431;
  --paper: #fff7e8;
  --line: #d8c9ae;
  --print: #2a1e17;
  --pen: #1f3fa8;
  --brown: #56301d;
  --stripe-1: #e2391f;
  --stripe-2: #f58a1f;
  --stripe-3: #ffc93a;

  /* 卡帶的寬度，計數器和曲目卡都跟著縮放 */
  --cassette: min((100cqw - 88px) / 1.48, (100cqh - 48px) * 1.56, 1000px);

  display: grid;
  grid-template-columns: var(--cassette) calc(var(--cassette) * 0.46);
  gap: 40px;
  align-items: stretch;
  perspective: 1600px;
}

/* 休息聽 B 面，貼紙的顏色不一樣 */
.deck--break {
  --stripe-1: #5b34b5;
  --stripe-2: #9a78e8;
  --stripe-3: #ffb3d1;
}

.cassette {
  position: relative;
  /* 沒寫寬度的話，iPhone 會算成 0，整個卡帶都看不到 */
  width: 100%;
  aspect-ratio: 1000 / 632;
  color: var(--print);
  container-type: inline-size;
}

/* 桌上的影子 */
.cassette::before {
  position: absolute;
  inset: 8% 1% -3%;
  border-radius: 5%;
  background: rgb(30 8 0 / 0.38);
  content: '';
  filter: blur(14px);
}

.cassette svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.pack {
  fill: none;
  stroke: var(--brown);
}

.glare {
  fill: #fff;
  opacity: 0.12;
}

.shell {
  fill: var(--shell);
  stroke: var(--shell-light);
  stroke-width: 3;
}

.block {
  fill: var(--shell-light);
}

.paper {
  fill: var(--paper);
}

.stripe--1 {
  fill: var(--stripe-1);
}

.stripe--2 {
  fill: var(--stripe-2);
}

.stripe--3 {
  fill: var(--stripe-3);
}

.screw {
  fill: #6b625d;
}

.slot {
  stroke: #1b1715;
  stroke-linecap: round;
  stroke-width: 4;
}

.hub {
  fill: none;
  stroke: #fffaf0;
  stroke-width: 20;
}

.hub path {
  stroke-width: 10;
}

.side,
.length {
  font-family: 'Barlow Condensed', var(--v-font-body);
  font-weight: 700;
  line-height: 1;
}

.side {
  position: absolute;
  top: 10%;
  left: 7.6%;
  display: grid;
  place-items: center;
  width: 9.4cqi;
  height: 9.4cqi;
  border-radius: 1.4cqi;
  background: var(--shell);
  color: var(--paper);
  font-size: 8cqi;
}

/* 用原子筆寫在格線上 */
.title {
  position: absolute;
  top: 8.4%;
  right: 7.6%;
  left: 18.6%;
  display: flex;
  align-items: flex-end;
  height: 21.6%;
}

.title h1 {
  display: -webkit-box;
  overflow: hidden;
  width: 100%;
  padding-inline: 0.2em;
  background: linear-gradient(transparent calc(1.12em - 2px), var(--line) 0) 0 0 / 100% 1.12em;
  color: var(--pen);
  font-family: var(--v-font-heading);
  font-size: var(--size);
  font-weight: 700;
  line-height: 1.12;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
}

.state,
.length {
  position: absolute;
  bottom: 25.4%;
  font-size: 4.2cqi;
}

.state {
  left: 8%;
  display: flex;
  align-items: center;
  gap: 0.3em;
  font-weight: 700;
  line-height: 1;
}

.length {
  right: 8%;
}

.blink {
  animation: blink 1.6s steps(1) infinite;
  color: #d3241a;
}

@keyframes blink {
  60% {
    opacity: 0.15;
  }
}

.aside {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  gap: 24px;
  container-type: inline-size;
}

.counter {
  display: flex;
  gap: 1.2cqi;
  align-items: center;
  justify-content: center;
  padding: 3cqi;
  border-radius: 12px;
  background: #171412;
  box-shadow:
    inset 0 0 0 2px #4a4340,
    0 14px 20px -10px rgb(30 8 0 / 0.6);
  color: #fff7e8;
  font-family: 'Barlow Condensed', var(--v-font-body);
  font-size: 37cqi;
  line-height: 1;
}

/* 一格是一個會轉的滾輪，上下比較暗 */
.counter span {
  position: relative;
  display: grid;
  overflow: hidden;
  flex: 1;
  place-items: center;
  border-radius: 5px;
  background: linear-gradient(#0e0c0b, #4a4340 46%, #37312e 56%, #0e0c0b);
}

.counter b {
  grid-area: 1 / 1;
  font-weight: 700;
}

.counter i {
  display: grid;
  gap: 5cqi;
}

.counter i::before,
.counter i::after {
  width: 3cqi;
  height: 3cqi;
  border-radius: 50%;
  background: currentColor;
  content: '';
}

.roll-enter-active,
.roll-leave-active {
  transition: transform 0.28s cubic-bezier(0.3, 0, 0.2, 1);
}

.roll-enter-from {
  transform: translateY(-100%);
}

.roll-leave-to {
  transform: translateY(100%);
}

.tracks {
  display: grid;
  grid-auto-rows: minmax(0, 1fr);
  grid-template-columns: minmax(0, 1fr);
  overflow: hidden;
  margin: 0;
  padding: 24px 6cqi 1cqi;
  border-radius: 4px;
  /* 最上面跟貼紙一樣有三條線 */
  background:
    linear-gradient(var(--stripe-1) 33.3%, var(--stripe-2) 33.3% 66.6%, var(--stripe-3) 66.6%) 0 0 /
      100% 18px no-repeat,
    var(--paper);
  box-shadow: 0 14px 20px -10px rgb(30 8 0 / 0.6);
  color: var(--pen);
  font-family: var(--v-font-heading);
  font-size: clamp(17px, 6.4cqi, 26px);
  font-weight: 700;
  line-height: 1.3;
  list-style: none;
}

.tracks li {
  display: flex;
  gap: 0.6em;
  align-items: center;
}

.tracks li + li {
  border-top: 1.5px solid var(--line);
}

.tracks b {
  flex: none;
  line-height: 1.35;
  color: var(--print);
  font-family: 'Barlow Condensed', var(--v-font-body);
}

.tracks span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.track--done span {
  opacity: 0.72;
  text-decoration: line-through;
}

.track--now b {
  padding-inline: 0.3em;
  border-radius: 3px;
  background: var(--print);
  color: var(--paper);
}

/* 橫的手機放不下曲目卡 */
@container stage (aspect-ratio >= 1) and (max-height: 360px) {
  .deck {
    --cassette: min((100cqw - 56px) / 1.56, (100cqh - 32px) * 1.56);
    grid-template-columns: var(--cassette) calc(var(--cassette) * 0.54);
    gap: 20px;
    align-items: center;
  }

  .tracks {
    display: none;
  }
}

/* 直的畫面，由上往下排 */
@container stage (aspect-ratio < 1) {
  .deck {
    --cassette: min(100cqw - 28px, 620px, (100cqh - 64px) / 1.44);
    grid-template-columns: var(--cassette);
    gap: 22px;
  }

  .aside {
    grid-template-rows: auto auto;
    gap: 22px;
  }

  .counter {
    justify-self: center;
    width: 78cqi;
    font-size: 28cqi;
    padding: 2.4cqi;
  }

  .tracks {
    padding-inline: 5cqi;
    font-size: clamp(17px, 5.4cqi, 28px);
    line-height: 2.1;
  }

  .tracks li:last-child {
    display: none;
  }
}

@container stage (aspect-ratio < 1) and (max-height: 520px) {
  .deck {
    --cassette: min(100cqw - 28px, (100cqh - 48px) / 1.02);
  }

  .tracks {
    display: none;
  }
}

@media (prefers-color-scheme: dark) {
  .deck {
    --shell: #15110f;
    --shell-light: #352e2a;
    --paper: #e6d9c1;
    --line: #bfae90;
    --pen: #1b3692;
  }
}

@media (prefers-reduced-motion: reduce) {
  .blink {
    animation: none;
  }

  .roll-enter-active,
  .roll-leave-active {
    transition: none;
  }
}
</style>
