<template>
  <div class="almanac">
    <div class="cap">
      <svg aria-hidden="true">
        <defs>
          <pattern id="almanac-wave" height="18" patternUnits="userSpaceOnUse" width="36">
            <g fill="none" stroke="currentColor" stroke-width="1.6">
              <circle v-for="r in [5, 11, 17]" :key="r" cx="18" cy="18" :r="r" />
              <circle cx="0" cy="27" r="17" />
              <circle cx="36" cy="27" r="17" />
            </g>
          </pattern>
        </defs>

        <rect fill="url(#almanac-wave)" height="100%" width="100%" />
      </svg>

      <strong>番茄鐘敬贈</strong>
    </div>

    <div class="sheets">
      <!-- 下面還有很多張 -->
      <div class="stack"></div>

      <div ref="page" class="page" :class="{ 'page--break': round.isBreak }">
        <div class="table">
          <div class="head">
            <span
              >民國 {{ today.rocYear }} 年<small>歲次{{ today.ganzhi }}</small></span
            >

            <strong>{{ today.month }}月{{ today.isLongMonth ? '大' : '小' }}</strong>

            <span
              >{{ today.year }}<small>生肖屬{{ today.animal }}</small></span
            >
          </div>

          <div class="middle">
            <div class="number" :class="{ 'number--ended': ended }">
              <span class="state" :class="{ 'state--paused': paused }">{{ state }}</span>
              <strong :aria-label="timeLabel" role="timer">{{ number }}</strong>
              <span>{{ unit }}</span>
            </div>

            <div class="advice advice--good">
              <b>宜</b>

              <h1 :style="{ '--size': taskSize.size }">
                {{ cutText(round.task, MAX_TASK_WIDTH) }}
              </h1>

              <span v-for="word in today.good.slice(0, taskSize.words)" :key="word">{{
                word
              }}</span>
            </div>

            <div class="advice advice--bad">
              <b>忌</b>
              <strong>{{ round.isBreak ? '加班' : '滑手機' }}</strong>
              <span v-for="word in today.bad.slice(0, 3)" :key="word">{{ word }}</span>
            </div>
          </div>

          <div class="dates">
            <span
              >農曆<strong>{{ today.lunarDate }}</strong></span
            >

            <span>
              {{ today.month }}月{{ today.day }}日<strong>星期{{ today.weekday }}</strong>
            </span>

            <span>
              {{ today.termDays > 0 ? `再 ${today.termDays} 天` : '今天'
              }}<strong>{{ today.term }}</strong>
            </span>
          </div>

          <div class="hours">
            <span class="clash">沖{{ today.clash }}<br />煞{{ today.direction }}</span>

            <span
              v-for="hour in today.hours"
              :key="hour.name"
              :class="{ lucky: hour.luck === '吉' }"
              >{{ hour.name }}<br />{{ hour.luck }}</span
            >
          </div>
        </div>
      </div>

      <!-- 撕下來的那一張 -->
      <div ref="layer" aria-hidden="true" class="layer" inert></div>
    </div>
  </div>
</template>

<script setup>
import { useIntervalFn } from '@vueuse/core'
import { computed, shallowRef, useTemplateRef, watch } from 'vue'
import { roundProps, useRound } from '@/composables/useRound'
import { getAlmanac } from '@/utils/almanac'
import { cutText, getTextWidth } from '@/utils/getTextWidth'
import { tearPage } from '@/utils/tearPage'

// 事項越長字越小，旁邊黃曆的用語也越少，max 是幾個字以內
const TASK_SIZES = [
  { max: 6, size: 1, words: 3 },
  { max: 12, size: 1, words: 2 },
  { max: 21, size: 0.86, words: 1 },
  { max: 32, size: 0.76, words: 1 },
  { max: Infinity, size: 0.7, words: 0 },
]
// 事項最多放得下幾個字
const MAX_TASK_WIDTH = 45

const props = defineProps(roundProps)

const { ended, finishRound, isActive, isStatic, minutes, round, seconds, timeLabel } = useRound(
  props,
  { endTime: 1800 },
)

const page = useTemplateRef('page')
const layer = useTemplateRef('layer')

const today = shallowRef(getAlmanac())
// 過了半夜十二點就換成新的一天，沒有在倒數也要換
useIntervalFn(() => {
  if (new Date().getDate() !== today.value.day) today.value = getAlmanac()
}, 30_000)

// 最後一分鐘改成顯示秒數
const number = computed(() => {
  if (ended.value) return '吉'
  return minutes.value || Number(seconds.value)
})
const unit = computed(() => {
  if (ended.value && props.stopped) return '諸事圓滿'
  if (ended.value) return round.value.isBreak ? '開工大吉' : '收工大吉'
  return minutes.value > 0 ? `分 ${seconds.value} 秒` : '秒'
})
const state = computed(() => {
  if (ended.value) return '時間到'
  if (props.paused) return '暫停中'
  if (round.value.isBreak) return '放假'
  return props.stopped ? '待開工' : '工作'
})

const taskSize = computed(() => {
  const width = getTextWidth(round.value.task)
  return TASK_SIZES.find(({ max }) => width <= max)
})

// 每過一分鐘，還有工作和休息切換時，就撕掉一張
const pageKey = computed(() =>
  [round.value.isBreak, ended.value ? 'end' : minutes.value || 'last'].join(','),
)
watch(pageKey, () => {
  // 這時候畫面還沒有更新，複製到的是舊的那一張
  if (isActive.value && !isStatic.value && !document.hidden) tearPage(page.value, layer.value)
})

defineExpose({ finishRound })
</script>

<style scoped>
.almanac {
  --paper: #fffdf5;
  --paper-edge: #d9c9a4;
  --paper-back: #efe8d6;
  --green: #0b6048;
  --red: #b71c12;

  /*
   * 寬度同時受舞台的寬度和高度限制，裡面的尺寸都跟著日曆縮放
   * 直的書寫用 cqi 會變成看高度，所以這裡都用 cqw
   */
  width: min(100cqw - 32px, 940px, (100cqh - 34px) / 0.63);
  margin-bottom: 10px;
  container-type: inline-size;
  font-family: var(--v-font-heading);
  font-weight: 700;
}

.cap {
  position: relative;
  z-index: 1;
  overflow: hidden;
  display: grid;
  place-items: center;
  height: 6.4cqw;
  border-radius: 5px 5px 0 0;
  background: #0f5145;
  color: #d9b24c;
  box-shadow: 0 3px 6px rgb(40 5 0 / 0.4);
}

.cap svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0.5;
}

.cap strong {
  position: relative;
  padding: 0 1em;
  border: 2px solid;
  background: #0f5145;
  color: #ffe4a0;
  font-size: 2.6cqw;
  font-weight: 900;
  line-height: 1.6;
}

.sheets {
  position: relative;
  perspective: 1200px;
}

.stack {
  position: absolute;
  inset: 0;
  background: var(--paper);
  box-shadow:
    0 1px 0 var(--paper-edge),
    0 4px 0 var(--paper),
    0 5px 0 var(--paper-edge),
    0 8px 0 var(--paper),
    0 9px 0 var(--paper-edge),
    0 28px 34px -14px rgb(50 8 0 / 0.6);
}

/* 工作是綠色，休息跟假日一樣是紅色 */
.page {
  --ink: var(--green);
  position: relative;
  padding: 1.5cqw 3cqw 1.8cqw;
  background: var(--paper);
  color: var(--ink);
  line-height: 1.35;
}

.page--break {
  --ink: var(--red);
}

/* 格線是格子之間露出來的底色 */
.table,
.middle {
  display: grid;
  gap: 2px;
  background: var(--ink);
}

.table {
  padding: 2px;
}

.middle {
  grid-template: 'good number bad' 31cqw / minmax(0, 1fr) 38cqw minmax(0, 1fr);
}

.head,
.dates,
.hours,
.middle > * {
  background: var(--paper);
}

.head {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  padding: 0.5cqw 1cqw;
  font-size: 2.2cqw;
  text-align: center;
}

.head small,
.dates strong {
  display: block;
}

.head small {
  font-size: 1.8cqw;
}

.head strong {
  font-size: 4.4cqw;
  font-weight: 900;
}

.number {
  display: grid;
  grid-area: number;
  align-content: center;
  justify-items: center;
  padding: 1cqw 0 1.2cqw;
  font-size: 2.8cqw;
  font-variant-numeric: tabular-nums;
}

.number strong {
  font-family: var(--font-number);
  font-size: 20cqw;
  font-weight: 400;
  line-height: 1;
}

/* 國字比數字高，小一點才不會碰到上面的字 */
.number--ended strong {
  padding-block: 0.1em;
  font-size: 16.6cqw;
}

.state {
  padding-inline: 0.6em;
}

.state--paused {
  background: var(--ink);
  color: var(--paper);
}

/* 直的書寫，從右邊讀到左邊 */
.advice {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 0.7cqw;
  overflow: hidden;
  padding-block: 0.6cqw;
  padding-inline: 1.8cqw;
  font-size: 2.5cqw;
  letter-spacing: 0.06em;
  writing-mode: vertical-rl;
}

.advice--good {
  grid-area: good;
}

.advice--bad {
  grid-area: bad;
}

.advice b {
  display: grid;
  flex: none;
  place-items: center;
  width: 1.6em;
  height: 1.6em;
  border-radius: 50%;
  background: var(--ink);
  color: var(--paper);
  font-size: 1.5em;
  font-weight: 900;
  letter-spacing: 0;
  line-height: 1;
}

.advice h1,
.advice strong {
  font-size: calc(var(--size, 1) * 1.4em);
  font-weight: 900;
  overflow-wrap: anywhere;
}

.dates {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  padding: 0.5cqw 1cqw 0.7cqw;
  font-size: 1.9cqw;
  text-align: center;
}

.dates strong {
  font-size: 2.9cqw;
  font-weight: 900;
}

.hours {
  display: grid;
  grid-template-columns: 2fr repeat(12, 1fr);
  font-size: 1.9cqw;
  line-height: 1.4;
  text-align: center;
}

.hours span {
  padding-block: 0.4cqw;
}

.hours span + span {
  border-left: 1px solid;
}

.hours .lucky {
  border-color: var(--paper);
  background: var(--ink);
  color: var(--paper);
}

/* 撕下來的那一張由 utils/tearPage.js 產生 */
.layer {
  position: absolute;
  z-index: 1;
  inset: 0;
  pointer-events: none;
}

.layer,
.layer :deep(.leaf),
.layer :deep(.leaf-strip) {
  transform-style: preserve-3d;
}

.layer :deep(.leaf) {
  position: absolute;
  inset: 0;
}

.layer :deep(.leaf-strip) {
  --shade-top: 0;
  --shade-bottom: 0;
  position: absolute;
  left: 0;
  width: 100%;
  transform-origin: 50% 0;
}

.layer :deep(.leaf-front),
.layer :deep(.leaf-back) {
  position: absolute;
  inset: 0 0 -1px;
  overflow: hidden;
  backface-visibility: hidden;
}

.layer :deep(.leaf-front)::after {
  position: absolute;
  inset: 0;
  background: linear-gradient(rgb(60 20 0 / var(--shade-top)), rgb(60 20 0 / var(--shade-bottom)));
  content: '';
}

.layer :deep(.leaf-back) {
  background: var(--paper-back);
  transform: rotateX(180deg);
}

/* 高度不夠時，先拿掉時辰，再拿掉日期 */
@container stage (aspect-ratio >= 1) and (max-height: 480px) {
  .almanac {
    width: min(100cqw - 32px, (100cqh - 34px) / 0.56);
  }

  .hours {
    display: none;
  }
}

@container stage (aspect-ratio >= 1) and (max-height: 400px) {
  .almanac {
    width: min(100cqw - 32px, (100cqh - 30px) / 0.42);
  }

  .head,
  .dates {
    display: none;
  }
}

/* 直的畫面，數字放在宜忌的上面 */
@container stage (aspect-ratio < 1) {
  .almanac {
    width: min(100cqw - 28px, 560px, (100cqh - 34px) / 1.72);
  }

  .cap {
    height: 12cqw;
  }

  .cap strong {
    font-size: 5cqw;
  }

  .page {
    padding: 2.6cqw 3.4cqw 3cqw;
  }

  .middle {
    grid-template:
      'number number' auto
      'good bad' 44cqw / minmax(0, 11fr) minmax(0, 9fr);
  }

  .head {
    padding-block: 1.2cqw;
    font-size: 4.2cqw;
  }

  .head small {
    font-size: 3.6cqw;
  }

  .head strong {
    font-size: 8cqw;
  }

  .number {
    padding-block: 1.6cqw 2cqw;
    font-size: 5.6cqw;
  }

  .number strong {
    font-size: 46cqw;
  }

  .number--ended strong {
    font-size: 38cqw;
  }

  .advice {
    gap: 1.2cqw;
    padding-block: 1cqw;
    padding-inline: 2cqw;
    font-size: 4.4cqw;
  }

  .advice--bad span:last-child {
    display: none;
  }

  .dates {
    padding-block: 1.2cqw 1.4cqw;
    font-size: 3.8cqw;
  }

  .dates strong {
    font-size: 5.4cqw;
  }

  .hours {
    font-size: 3.5cqw;
  }
}

@container stage (aspect-ratio < 1) and (max-height: 600px) {
  .almanac {
    width: min(100cqw - 28px, (100cqh - 34px) / 1.6);
  }

  .hours {
    display: none;
  }
}

@container stage (aspect-ratio < 1) and (max-height: 480px) {
  .almanac {
    width: min(100cqw - 28px, (100cqh - 34px) / 1.2);
  }

  .head,
  .dates {
    display: none;
  }

  .number strong {
    font-size: 36cqw;
  }

  .number--ended strong {
    font-size: 30cqw;
  }
}

@media (prefers-color-scheme: dark) {
  .almanac {
    --paper: #2c2a22;
    --paper-edge: #57523f;
    --paper-back: #23211a;
    --green: #8bd8bd;
    --red: #ffa99c;
  }
}
</style>
