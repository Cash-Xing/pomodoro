<template>
  <div class="book" :class="{ 'book--graded': ended }">
    <div class="paper">
      <div class="top">
        <strong>{{ title }}</strong>
        <span>第{{ toHanNumber(roundNumber) }}節</span>
      </div>

      <svg :aria-label="word.name" class="glyphs" role="img" viewBox="0 0 4032 1024">
        <defs>
          <template v-for="glyph in glyphs" :key="glyph.char">
            <clipPath
              v-for="(stroke, idx) in glyph.strokes"
              :id="`book-${glyph.char}-${idx}`"
              :key="idx"
            >
              <path :d="stroke.shape" />
            </clipPath>
          </template>
        </defs>

        <!-- 三個格子，中間的虛線和旁邊寫注音的地方 -->
        <path class="grid" :d="GRID" />
        <path class="guides" :d="GUIDES" />

        <g v-for="(glyph, column) in glyphs" :key="glyph.char">
          <text
            v-for="mark in glyph.zhuyin"
            :key="mark.text"
            class="zhuyin"
            dy="0.36em"
            text-anchor="middle"
            :x="column * CELL_WIDTH + mark.x"
            :y="mark.y"
          >
            {{ mark.text }}
          </text>

          <!-- 筆順資料的 y 軸是往上的，要上下顛倒 -->
          <g :transform="`translate(${column * CELL_WIDTH} 900) scale(1 -1)`">
            <path
              v-for="(stroke, idx) in glyph.strokes"
              :key="idx"
              class="outline"
              :d="stroke.shape"
            />
            <!-- 沿著筆畫的中線畫粗線，再用筆畫的形狀剪裁 -->
            <path
              v-for="(stroke, idx) in glyph.strokes"
              :key="idx"
              class="ink"
              :class="{ 'ink--written': glyph.start + idx < writtenCount }"
              :clip-path="`url(#book-${glyph.char}-${idx})`"
              :d="stroke.line"
              pathLength="1"
            />
          </g>
        </g>

        <!-- 老師用紅筆圈兩圈 -->
        <path
          class="circle"
          d="M620 120C1500 -160 3300 -150 3900 330C4260 660 3500 1130 1900 1120C500 1110 -230 830 0 420C190 60 1700 -120 2900 -60C3800 -10 4230 330 3980 660C3700 1000 2400 1180 1200 1090"
          pathLength="1"
        />

        <g ref="pencil" class="pencil">
          <g transform="scale(4.2)">
            <path d="M0 0L30 9L9 30Z" fill="#F3D3A2" />
            <path d="M0 0L11 3.4L3.4 11Z" fill="#2B2B33" />
            <path d="M30 9L118 97L97 118L9 30Z" fill="#F2A81D" />
            <path d="M23 16L111 104L104 111L16 23Z" fill="#FFCB4D" />
            <path d="M118 97L128 107L107 128L97 118Z" fill="#C9CDD3" />

            <path d="M128 107L139 118Q143 124 134 134Q124 143 118 139L107 128Z" fill="#EE6F7C" />
          </g>
        </g>
      </svg>

      <div class="bell">
        <span>{{ round.isBreak ? '離上課還有' : '離下課還有' }}</span>

        <div :aria-label="timeLabel" class="time" role="timer">
          <!-- 每個數字一樣寬，倒數時才不會左右晃 -->
          <span v-for="(char, idx) in clock" :key="idx" :class="{ colon: char === ':' }">{{
            char
          }}</span>
        </div>
      </div>

      <ol class="lines">
        <li v-for="line in lines" :key="line.key" :class="`line--${line.state}`">
          <h1 v-if="line.state === 'now'">{{ line.text }}</h1>
          <span v-else>{{ line.text }}</span>
          <em v-if="line.state === 'done'">甲上</em>
        </li>
      </ol>

      <strong aria-hidden="true" class="grade">甲上</strong>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, useTemplateRef, watch } from 'vue'
// 筆順資料來自 https://github.com/chanind/hanzi-writer-data
// 授權是 Arphic Public License，要附上授權全文，放在 public/ARPHICPL.TXT
import STROKES from '@/assets/strokes.json'
import { roundProps, useRound } from '@/composables/useRound'
import { getTextWidth } from '@/utils/getTextWidth'
import { toHanNumber } from '@/utils/toHanNumber'

// 一格是 1024 的正方形，加上右邊寫注音的地方
const CELL_WIDTH = 1344
const GRID = `M8 8H4024V1016H8Z${[1024, 1344, 2368, 2688, 3712].map((x) => `M${x} 8V1016`).join('')}`
const GUIDES = [0, 1, 2]
  .map((column) => `M${column * CELL_WIDTH + 8} 512h1016M${column * CELL_WIDTH + 512} 8v1008`)
  .join('')

const WORDS = {
  work: { name: '番茄鐘', zhuyin: ['ㄈㄢ', 'ㄑㄧㄝˊ', 'ㄓㄨㄥ'] },
  break: { name: '休息', zhuyin: ['ㄒㄧㄡ', 'ㄒㄧˊ'] },
}

// 注音直的排，聲調放在最後一個注音的右上角
const placeZhuyin = (text) => {
  const tone = text.match(/[ˊˇˋ]/)?.[0]
  const symbols = [...text.replace(tone, '')]
  const marks = symbols.map((symbol, i) => ({
    text: symbol,
    x: tone ? 1156 : 1184,
    y: 512 + (i - (symbols.length - 1) / 2) * 190,
  }))
  if (tone) marks.push({ text: tone, x: 1276, y: marks.at(-1).y - 80 })
  return marks
}

const props = defineProps(roundProps)

const { clock, ended, finishRound, getPassedCount, isStatic, round, roundNumber, timeLabel } =
  useRound(props, { endTime: 2600 })

const pencil = useTemplateRef('pencil')

const title = computed(() => {
  if (props.paused) return '暫停中'
  if (round.value.isBreak) return '下課囉'
  return props.stopped && !ended.value ? '準備上課' : '上課中'
})

const word = computed(() => (round.value.isBreak ? WORDS.break : WORDS.work))
const glyphs = computed(() => {
  let start = 0
  return [...word.value.name].map((char, i) => {
    const strokes = STROKES[char]
    const glyph = { char, strokes, start, zhuyin: placeZhuyin(word.value.zhuyin[i]) }
    start += strokes.length
    return glyph
  })
})
const strokeCount = computed(() =>
  glyphs.value.reduce((sum, { strokes }) => sum + strokes.length, 0),
)

// 寫了幾筆。番茄鐘三個字共 40 筆，25 分鐘剛好寫完
const writtenCount = computed(() => getPassedCount(strokeCount.value))

// 前面做完的、現在的，還有下一個事項
const lines = computed(() => {
  const { doneTasks, isBreak, nextTasks, task } = round.value
  // 現在的事項要寫成兩行時，做完的就少列一個
  const doneCount = getTextWidth(task) > 15 ? 1 : 2
  return [
    ...doneTasks.map((text, i) => ({ key: `done-${i}`, state: 'done', text })).slice(-doneCount),
    { key: 'now', state: 'now', text: isBreak ? '起來走走，喝口水' : task },
    ...nextTasks.slice(0, 1).map((text) => ({ key: 'next', state: 'next', text })),
  ]
})

// 某一筆經過的每個點，換算成整張圖的座標
const getStrokePoints = (index) => {
  const column = glyphs.value.findLastIndex(({ start }) => start <= index)
  const { start, strokes } = glyphs.value[column]
  return strokes[index - start].line
    .slice(1)
    .split('L')
    .map((point) => {
      const [x, y] = point.split(' ').map(Number)
      return { x: column * CELL_WIDTH + x, y: 900 - y }
    })
}

// 鉛筆停在哪裡
let tip
const movePencil = (points, duration) => {
  pencil.value.animate(
    points.map(({ x, y }) => ({ transform: `translate(${x}px, ${y}px)` })),
    { duration, fill: 'forwards' },
  )
  tip = points.at(-1)
}

const placePencil = () => {
  const count = writtenCount.value
  // 還沒開始寫就停在第一筆的起點
  const point = count > 0 ? getStrokePoints(count - 1).at(-1) : getStrokePoints(0)[0]
  movePencil([point], 0)
}
onMounted(placePencil)

watch(
  [word, writtenCount],
  ([newWord, count], [oldWord, oldCount]) => {
    if (newWord !== oldWord || count < oldCount || isStatic.value) placePencil()
    else if (count > oldCount) movePencil([tip, ...getStrokePoints(count - 1)], 550)
  },
  { flush: 'post' },
)

defineExpose({ finishRound })
</script>

<style scoped>
.book {
  --page: #fff;
  --page-edge: #bfd0ec;
  --ink: #2b2b33;
  --rule: #5c9bea;
  --rule-light: #a9cbf5;
  --outline: #dce6f2;
  --red: #d8261c;
  --marker: #ffe45c;

  /* 寬度同時受舞台的寬度和高度限制，裡面的尺寸都跟著本子縮放 */
  width: min(100cqw - 32px, 840px, (100cqh - 36px) / 0.61);
  container-type: inline-size;
}

.paper {
  position: relative;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 2.4cqi 5cqi;
  padding: 2.6cqi 4.8cqi 3.6cqi;
  border-radius: 3px 10px 10px 3px;
  background: var(--page);
  color: var(--ink);
  font-family: var(--v-font-heading);
  /* 下面還有好幾頁 */
  box-shadow:
    0 1px 0 var(--page-edge),
    0 4px 0 var(--page),
    0 5px 0 var(--page-edge),
    0 8px 0 var(--page),
    0 9px 0 var(--page-edge),
    0 26px 34px -14px rgb(8 28 78 / 0.5);
}

.top {
  display: flex;
  grid-column: 1 / -1;
  align-items: baseline;
  justify-content: space-between;
  border-bottom: 3px double var(--rule);
  font-size: 2.8cqi;
  line-height: 1.7;
}

.top strong {
  font-size: 3.7cqi;
}

/* 鉛筆會超出格子，要疊在下面的文字上面 */
.glyphs {
  z-index: 1;
  grid-column: 1 / -1;
  overflow: visible;
  width: 100%;
  pointer-events: none;
}

.grid,
.guides {
  fill: none;
  stroke: var(--rule);
  stroke-width: 12;
}

.guides {
  stroke: var(--rule-light);
  stroke-dasharray: 36 36;
}

.zhuyin {
  fill: currentColor;
  font-size: 168px;
}

.outline {
  fill: var(--outline);
}

.ink {
  fill: none;
  opacity: 0;
  stroke: var(--ink);
  stroke-dasharray: 1 1;
  stroke-dashoffset: 1;
  stroke-linecap: round;
  stroke-width: 200;
}

.ink--written {
  opacity: 1;
  stroke-dashoffset: 0;
  transition: stroke-dashoffset 0.55s linear;
}

.circle {
  fill: none;
  opacity: 0;
  stroke: var(--red);
  stroke-dasharray: 1 1;
  stroke-dashoffset: 1;
  stroke-linecap: round;
  stroke-width: 34;
}

.bell {
  padding-top: 0.6cqi;
  font-size: 2.8cqi;
  line-height: 1.5;
}

.time {
  display: flex;
  font-size: 14.5cqi;
  line-height: 0.98;
}

.time span {
  width: 0.6em;
  text-align: center;
}

.time .colon {
  width: 0.35em;
}

.lines {
  align-self: end;
  margin: 0;
  padding: 0;
  list-style: none;
}

.lines li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 6.3cqi;
  border-bottom: 2px solid var(--rule-light);
  font-size: 2.9cqi;
  line-height: 1.35;
}

.lines li > :first-child {
  overflow: hidden;
  padding-inline: 0.2em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 現在的事項用螢光筆畫起來，長的可以寫兩行 */
.lines h1 {
  border-radius: 0.5em 0.2em 0.6em 0.3em;
  background: linear-gradient(178.6deg, transparent 8%, var(--marker) 9% 88%, transparent 89%);
  color: #2b2b33;
  font-size: inherit;
  font-weight: 700;
}

.lines .line--now > h1 {
  display: -webkit-box;
  overflow-wrap: anywhere;
  white-space: normal;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.lines em {
  flex: none;
  margin-inline: 0.8em;
  padding: 0 0.5em;
  border: 2px solid var(--red);
  border-radius: 50% 46% 52% 44%;
  color: var(--red);
  font-size: 0.86em;
  font-style: normal;
  transform: rotate(-4deg);
}

.grade {
  position: absolute;
  right: 4%;
  bottom: 5%;
  color: var(--red);
  font-size: 17cqi;
  font-weight: 700;
  line-height: 1;
  opacity: 0;
  pointer-events: none;
  transform: rotate(-9deg) scale(1.5);
}

/* 時間到，老師圈起來再打分數 */
.book--graded .circle {
  opacity: 1;
  stroke-dashoffset: 0;
  transition: stroke-dashoffset 0.9s cubic-bezier(0.4, 0, 0.3, 1) 0.15s;
}

.book--graded .grade {
  opacity: 1;
  transform: rotate(-9deg);
  transition:
    transform 0.22s cubic-bezier(0.2, 0.8, 0.3, 1) 0.95s,
    opacity 0.08s 0.95s;
}

.book--graded .lines {
  opacity: 0.16;
  transition: opacity 0.3s 0.7s;
}

.book--graded .pencil {
  opacity: 0;
}

/* 橫的手機高度很小，只留最重要的，字才不會太小 */
@container stage (aspect-ratio >= 1) and (max-height: 360px) {
  .book {
    width: min(100cqw - 32px, (100cqh - 30px) / 0.55);
  }

  .bell > :first-child,
  .lines .line--done {
    display: none;
  }

  .lines li {
    min-height: 7cqi;
    font-size: 3.4cqi;
  }
}

/* 直的畫面，時間和事項上下排 */
@container stage (aspect-ratio < 1) {
  .book {
    width: min(100cqw - 28px, 600px, (100cqh - 36px) / 1.32);
  }

  .paper {
    grid-template-columns: minmax(0, 1fr);
    gap: 3.6cqi;
    padding: 4cqi 4.6cqi 6cqi;
  }

  .top {
    font-size: 5.6cqi;
  }

  .top strong {
    font-size: 7.4cqi;
  }

  .bell {
    font-size: 5.4cqi;
    text-align: center;
  }

  .time {
    justify-content: center;
    font-size: 26cqi;
  }

  .lines li {
    min-height: 11.6cqi;
    font-size: 5.6cqi;
  }

  .grade {
    font-size: 30cqi;
  }
}

@media (prefers-color-scheme: dark) {
  .book {
    --page: #1f2a40;
    --page-edge: #41547a;
    --ink: #f1f5fd;
    --rule: #5578b8;
    --rule-light: #3f5580;
    --outline: #34435f;
    --red: #ff8a7e;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ink,
  .circle,
  .grade,
  .lines {
    transition: none !important;
  }
}
</style>
