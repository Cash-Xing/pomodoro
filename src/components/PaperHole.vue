<template>
  <span
    class="hole"
    :class="{ 'hole--open': open }"
    :style="{ '--paper': paper.color, '--ink': paper.ink }"
  >
    <template v-if="!open">{{ number }}</template>

    <!-- 只有正在戳的時候播動畫，一開始就破的不用 -->
    <transition name="poke">
      <svg v-if="open" aria-hidden="true" viewBox="0 0 100 100">
        <circle class="hole-inside" cx="50" cy="50" r="47" />
        <path class="hole-shade" d="M3 50A47 47 0 0 1 97 50A47 40 0 0 0 3 50Z" />

        <path class="hole-paper" :d="`M50 3A47 47 0 1 1 49.9 3ZM${tear}Z`" fill-rule="evenodd" />

        <path class="hole-edge" :d="`M${tear}Z`" />

        <g v-if="tomato" transform="translate(10 8) scale(0.8)">
          <path v-for="part in TOMATO" :key="part.path" :d="part.path" :fill="part.color" />
        </g>
      </svg>
    </transition>
  </span>
</template>

<script setup>
import { computed } from 'vue'
import { TOMATO } from '@/constants/prizes'
import { seededRandom } from '@/utils/seededRandom'

// 皺紋紙的顏色
const PAPERS = [
  { color: '#0E7FA3', ink: '#FFFFFF' },
  { color: '#D81E5B', ink: '#FFFFFF' },
  { color: '#C44E00', ink: '#FFFFFF' },
  { color: '#1E7E45', ink: '#FFFFFF' },
  { color: '#FFFFFF', ink: '#C9184A' },
]

const props = defineProps({
  // 從 1 開始的編號，顏色和破掉的形狀都是用編號決定的
  number: { type: Number, required: true },
  // 戳破了沒
  open: Boolean,
  // 破洞上放一顆番茄
  tomato: Boolean,
})

// 相鄰的洞顏色不一樣，換行時再錯開一格
const paper = computed(() => {
  const index = props.number - 1
  return PAPERS[(index * 2 + Math.floor(index / 5)) % PAPERS.length]
})

// 破洞的邊緣，外圈和內圈的點輪流連起來，就會像撕破的紙
const tear = computed(() =>
  Array.from({ length: 16 }, (_, i) => {
    const angle = (i / 16) * Math.PI * 2
    const noise = seededRandom(props.number * 31 + i)
    const radius = i % 2 === 0 ? 33 + noise * 11 : 24 + noise * 15
    return [Math.cos(angle), Math.sin(angle)].map((n) => (50 + n * radius).toFixed(1)).join(' ')
  }).join('L'),
)
</script>

<style scoped>
/* 大小由外面決定，外框的粗細跟著文字大小 */
.hole {
  --rim: #f3bc12;
  --rim-shade: #c98f00;

  display: grid;
  flex: none;
  /* 舊的 iPhone 要兩個都寫，數字才會在正中間 */
  place-content: center;
  place-items: center;
  aspect-ratio: 1;
  border-radius: 50%;
  /* 皺紋紙往中心皺，邊緣暗一點。數字後面是平的，才看得清楚 */
  background:
    radial-gradient(closest-side, var(--paper) 50%, transparent 82%),
    repeating-conic-gradient(from 4deg, rgb(255 255 255 / 0.2) 0 5deg, transparent 9deg 13deg),
    radial-gradient(transparent 55%, rgb(0 0 0 / 0.2)), var(--paper);
  box-shadow:
    0 0 0 0.12em var(--rim),
    0 0 0 0.16em var(--rim-shade);
  color: var(--ink);
  font-family: var(--font-number);
  line-height: 1;
}

/* 破掉之後，剩下的紙改用 SVG 畫 */
.hole--open {
  background: var(--paper);
}

.hole svg {
  grid-area: 1 / 1;
  display: block;
  width: 100%;
  height: 100%;
}

.hole-inside {
  fill: #4b0b24;
}

.hole-shade {
  fill: #2c0414;
}

.hole-paper {
  fill: var(--paper);
}

.hole-edge {
  fill: none;
  stroke: #fff;
  stroke-opacity: 0.7;
  stroke-width: 2;
}

.poke-enter-active {
  transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
}

.poke-enter-from {
  transform: scale(1.3);
}

@media (prefers-color-scheme: dark) {
  .hole {
    --rim: #d9a514;
    --rim-shade: #8a6300;
  }
}

@media (prefers-reduced-motion: reduce) {
  .poke-enter-active {
    transition: none;
  }
}
</style>
