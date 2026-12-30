<template>
  <div class="poke-board" :class="{ 'poke-board--break': round.isBreak }">
    <div ref="board" class="board">
      <div class="band">
        <strong class="band-title">{{ title }}</strong>
        <div :aria-label="timeLabel" class="band-time" role="timer">{{ clock }}</div>
      </div>

      <!-- 時間已經用文字顯示，洞和番茄不用再讓螢幕報讀器唸一次 -->
      <div ref="holes" aria-hidden="true" class="holes">
        <paper-hole
          v-for="number in order.length"
          :key="`${round.isBreak}-${number}`"
          class="holes-item"
          :number="number"
          :open="openHoles.has(number)"
        />
      </div>

      <div ref="tray" class="tray"></div>
      <canvas ref="canvas" aria-hidden="true" class="prizes"></canvas>

      <div ref="lip" class="lip">
        <h1>{{ round.task }}</h1>
      </div>

      <transition name="ticket">
        <div v-if="ended" class="ticket" role="status">
          <strong>中獎</strong>
          <span>{{ prize }}</span>
        </div>
      </transition>
    </div>
  </div>
</template>

<script setup>
import { useResizeObserver } from '@vueuse/core'
import { computed, onDeactivated, onMounted, onUnmounted, useTemplateRef, watch } from 'vue'
import PaperHole from '@/components/PaperHole.vue'
import { roundProps, useRound } from '@/composables/useRound'
import { getLengthText } from '@/utils/getLengthText'
import { createPrizeTray, WORLD_WIDTH } from '@/utils/prizeTray'

// 戳洞的順序，一輪的時間平均分給每個洞
// 工作 25 分鐘有 25 個洞，休息 5 分鐘有 5 個洞，所以剛好一分鐘戳一個
// 工作的順序是打亂的，看起來才像隨手戳
const WORK_ORDER = [
  13, 4, 22, 10, 18, 1, 15, 24, 7, 20, 3, 12, 25, 9, 16, 5, 21, 8, 14, 2, 19, 11, 23, 6, 17,
]
const BREAK_ORDER = [1, 2, 3, 4, 5]

const props = defineProps(roundProps)

const { clock, ended, finishRound, getPassedCount, isActive, isStatic, round, timeLabel } =
  useRound(props, {
    endTime: 2400,
    onEnd: () => {
      if (!isInstant()) prizeTray.toss()
    },
  })

const board = useTemplateRef('board')
const holes = useTemplateRef('holes')
const tray = useTemplateRef('tray')
const canvas = useTemplateRef('canvas')
const lip = useTemplateRef('lip')

const order = computed(() => (round.value.isBreak ? BREAK_ORDER : WORK_ORDER))

// 戳了幾個洞
const pokedCount = computed(() => getPassedCount(order.value.length))
const openHoles = computed(() => new Set(order.value.slice(0, pokedCount.value)))

const title = computed(() => {
  if (props.paused) return '暫停中'
  return round.value.isBreak ? '休息樂' : '戳戳樂'
})

// 中獎牌上寫接下來要做什麼
const prize = computed(() => {
  const length = getLengthText(props.total)
  if (props.isBreak) return `休息 ${length}`
  return props.stopped ? '事項全部完成' : `回去工作 ${length}`
})

let prizeTray
onMounted(() => {
  prizeTray = createPrizeTray(canvas.value)
})
onDeactivated(() => prizeTray.stop())
onUnmounted(() => prizeTray.stop())

// 物理世界的 1 個單位等於畫面上幾 px
const getScale = () => board.value.offsetWidth / WORLD_WIDTH

// 依照戳了幾個洞，把托盤直接擺好，不播動畫
const refill = () => {
  const scale = getScale()
  // 每顆的半徑是板子寬度的百分之幾，寫在 CSS 裡
  const size = Number(getComputedStyle(board.value).getPropertyValue('--prize-size'))
  prizeTray.arrange(
    {
      isBreak: round.value.isBreak,
      left: tray.value.offsetLeft / scale,
      right: (tray.value.offsetLeft + tray.value.offsetWidth) / scale,
      // 放低一點，下緣被托盤前面的邊擋住，看起來才像在托盤裡面
      floor: lip.value.offsetTop / scale + 10,
      radius: (size * WORLD_WIDTH) / 100,
      // 板子越高，掉得越快
      pull: board.value.offsetHeight / scale / 600,
    },
    pokedCount.value,
  )
}

// 一開始、改變視窗大小、從其他頁面切回來，或是事項的文字換行，大小都會變
let width = 0
useResizeObserver(board, () => {
  width = board.value.offsetWidth
  if (width > 0) refill()
})

// 看不到或是要減少動態效果時，直接擺好就好
const isInstant = () => document.hidden || isStatic.value

watch(
  [order, pokedCount],
  ([newOrder, count], [oldOrder, oldCount]) => {
    if (!isActive.value || width === 0) return
    // 換了一輪，托盤要清空重新開始
    if (newOrder !== oldOrder || count < oldCount || isInstant()) {
      refill()
      return
    }

    for (const number of newOrder.slice(oldCount, count)) {
      const hole = holes.value.children[number - 1]
      const scale = getScale()
      prizeTray.drop(
        (hole.offsetLeft + hole.offsetWidth / 2) / scale,
        (hole.offsetTop + hole.offsetHeight / 2) / scale,
      )
    }
  },
  { flush: 'post' },
)

defineExpose({ finishRound })
</script>

<style scoped>
.poke-board {
  /* 紙板、側邊的顏色和托盤裡面 */
  --board: #ffdc45;
  --rim: #f3bc12;
  --rim-shade: #c98f00;
  --tray: #7a0f31;

  /* 寬度同時受舞台的寬度和高度限制，小螢幕也能看到整個板子 */
  width: min(100cqw - 32px, 860px, (100cqh - 32px) / 0.61);
  /* 裡面的尺寸都用 cqi，跟著板子寬度縮放 */
  container-type: inline-size;
}

.board {
  --prize-size: 3.1;

  position: relative;
  border-radius: 1.8cqi;
  background: var(--board);
  /* 厚紙板的側邊，加上落在桌上的影子 */
  box-shadow:
    0 2px 0 var(--rim),
    0 5px 0 var(--rim-shade),
    0 24px 32px -14px rgba(var(--v-shadow-color), 0.55);
}

.band {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 8.6cqi;
  padding-inline: 3.4cqi;
  border-radius: 1.8cqi 1.8cqi 0 0;
  background: rgb(var(--v-theme-band));
  color: rgb(var(--v-theme-on-band));
  line-height: 1;
}

.band-title {
  font-family: var(--v-font-heading);
  font-size: 5.4cqi;
  font-weight: 400;
}

.band-time {
  color: #fff;
  font-family: var(--font-number);
  font-size: 6.6cqi;
  font-variant-numeric: tabular-nums;
}

/* 8、9、8 個交錯排成三列
   欄寬要寫 minmax(0, 1fr)，不然 iPhone 會把洞的 margin 多算一次，最右邊那排就超出板子 */
.holes {
  display: grid;
  grid-template-columns: repeat(18, minmax(0, 1fr));
  align-content: center;
  height: 33.4cqi;
  padding-inline: 6cqi;
}

.holes-item {
  grid-column: span 2;
  margin: 0.4cqi;
  font-size: 2.9cqi;
}

.holes-item:nth-child(1),
.holes-item:nth-child(18) {
  grid-column: 2 / span 2;
}

.holes-item:nth-child(9) {
  grid-column: 1 / span 2;
}

.tray {
  height: 12cqi;
  margin-inline: 2.8cqi;
  border-radius: 1.2cqi 1.2cqi 0 0;
  background: var(--tray);
}

.prizes {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.lip {
  position: relative;
  display: grid;
  place-items: center;
  min-height: 6cqi;
  padding: 0.6cqi 3cqi;
  border-radius: 0.7cqi 0.7cqi 1.8cqi 1.8cqi;
  background: rgb(var(--v-theme-band));
  color: #fff;
}

.lip h1 {
  display: -webkit-box;
  overflow: hidden;
  margin: 0;
  font-family: var(--v-font-heading);
  font-size: max(2.6cqi, 16px);
  font-weight: 400;
  line-height: 1.35;
  overflow-wrap: anywhere;
  text-align: center;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

/* 休息只有五個洞，排成一列 */
.poke-board--break .board {
  --prize-size: 4.6;
}

.poke-board--break .holes {
  grid-template-columns: repeat(5, minmax(0, 1fr));
}

.poke-board--break .holes-item {
  grid-column: auto;
  font-size: 5.6cqi;
}

.ticket {
  position: absolute;
  top: 50%;
  left: 50%;
  display: grid;
  gap: 0.6cqi;
  justify-items: center;
  padding: 2.4cqi 6cqi 2.8cqi;
  border: 0.9cqi solid rgb(var(--v-theme-band));
  border-radius: 2.4cqi;
  background: #fff;
  color: #3d0620;
  font-family: var(--v-font-heading);
  font-size: 3.6cqi;
  line-height: 1.15;
  white-space: nowrap;
  transform: translate(-50%, -50%) rotate(-5deg);
}

.ticket strong {
  color: #c9184a;
  font-size: 4.4em;
  font-weight: 400;
}

.ticket-enter-active {
  transition:
    transform 0.4s cubic-bezier(0.2, 1, 0.3, 1) 0.12s,
    opacity 0.1s 0.12s;
}

.ticket-leave-active {
  transition: opacity 0.15s;
}

.ticket-enter-from {
  opacity: 0;
  transform: translate(-50%, -50%) rotate(-5deg) scale(0.3);
}

.ticket-leave-to {
  opacity: 0;
}

/* 直的畫面改成 5 x 5 */
@container stage (aspect-ratio < 1) {
  .poke-board {
    width: min(100cqw - 32px, 560px, (100cqh - 32px) / 1.45);
  }

  .board {
    --prize-size: 4.3;

    border-radius: 3.6cqi;
  }

  .band {
    height: 15cqi;
    padding-inline: 5cqi;
    border-radius: 3.6cqi 3.6cqi 0 0;
  }

  .band-title {
    font-size: 9.4cqi;
  }

  .band-time {
    font-size: 11.6cqi;
  }

  .holes {
    grid-template-columns: repeat(5, minmax(0, 1fr));
    height: 96cqi;
    padding-inline: 4.6cqi;
  }

  .holes-item:nth-child(n) {
    grid-column: auto;
    margin: 0.7cqi;
    font-size: 5cqi;
  }

  .tray {
    height: 20cqi;
    margin-inline: 3.4cqi;
    border-radius: 2.6cqi 2.6cqi 0 0;
  }

  .lip {
    min-height: 13cqi;
    padding: 1.4cqi 5cqi;
    border-radius: 1.6cqi 1.6cqi 3.6cqi 3.6cqi;
  }

  .lip h1 {
    font-size: max(5.2cqi, 16px);
  }

  .poke-board--break .board {
    --prize-size: 6.4;
  }

  /* 五個洞排成骰子的 5 點 */
  .poke-board--break .holes {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .poke-board--break .holes-item:nth-child(n) {
    font-size: 11cqi;
  }

  .poke-board--break .holes-item:nth-child(2) {
    grid-column: 3;
  }

  .poke-board--break .holes-item:nth-child(3) {
    grid-column: 2;
  }

  .poke-board--break .holes-item:nth-child(4) {
    grid-column: 1;
  }

  .poke-board--break .holes-item:nth-child(5) {
    grid-column: 3;
  }

  .ticket {
    padding: 4cqi 8cqi 5cqi;
    border-width: 1.8cqi;
    border-radius: 5cqi;
    font-size: 6.4cqi;
  }
}

@media (prefers-color-scheme: dark) {
  .poke-board {
    --board: #6b1b40;
    --rim: #d9a514;
    --rim-shade: #8a6300;
    --tray: #2b0817;
  }

  .poke-board--break {
    --board: #12607a;
    --tray: #03202a;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ticket-enter-active,
  .ticket-leave-active {
    transition: none;
  }
}
</style>
