import { createTimeline } from 'animejs'

// 把一張紙橫切成幾條，條數越多捲起來越圓
const STRIPS = 12

const createElement = (className) => {
  const element = document.createElement('div')
  element.className = className
  return element
}

/**
 * 複製目前這張日曆，捲起來、撕掉、飄落
 *
 * 紙是平的沒辦法彎，所以切成很多條，每一條接在上一條的下緣
 * 每條都轉一點點，加起來就像紙捲起來
 *
 * @param {HTMLElement} page 目前的日曆紙
 * @param {HTMLElement} layer 放撕下來的紙的容器
 */
export const tearPage = (page, layer) => {
  const stripHeight = page.offsetHeight / STRIPS
  const leaf = createElement('leaf')

  const strips = []
  let parent = leaf
  for (let i = 0; i < STRIPS; i++) {
    const strip = createElement('leaf-strip')
    strip.style.height = `${stripHeight}px`
    strip.style.top = i === 0 ? '0' : `${stripHeight}px`

    // 正面，每一條只露出整張紙的其中一段
    const front = createElement('leaf-front')
    const copy = page.cloneNode(true)
    copy.style.transform = `translateY(${-i * stripHeight}px)`
    front.append(copy)

    // 背面是空白的紙
    strip.append(front, createElement('leaf-back'))
    parent.append(strip)
    parent = strip
    strips.push(strip)
  }
  layer.append(leaf)

  // 每次撕的角度都不太一樣，一邊先鬆開
  const side = Math.random() < 0.5 ? -1 : 1
  leaf.style.transformOrigin = side > 0 ? '0 0' : '100% 0'

  createTimeline({ onComplete: () => leaf.remove() })
    // 1. 從下緣往上掀
    .add(strips, {
      rotateX: (_, i) => 4 + i * 1.2,
      // 上緣接著上一條的深淺，看起來才會是連續的
      '--shade-top': (_, i) => Math.max(0, i - 1) * 0.025,
      '--shade-bottom': (_, i) => i * 0.025,
      duration: 340,
      ease: 'in(3)',
    })
    // 2. 沿著封頭扯斷
    .add(leaf, { x: 0, y: 14, rotate: side * 5, rotateY: 0, duration: 140, ease: 'in(4)' })
    // 3. 紙彈開，往下飄
    .add(strips, {
      rotateX: (_, i) => (i === 0 ? 0 : -3),
      '--shade-top': 0,
      '--shade-bottom': 0,
      duration: 500,
      ease: 'outSine',
    })
    .add(
      leaf,
      {
        x: side * (30 + Math.random() * 80),
        y: window.innerHeight,
        rotate: side * (12 + Math.random() * 14),
        rotateY: side * 32,
        duration: 850,
        ease: 'in(2)',
      },
      '<<',
    )
    .add(leaf, { opacity: 0, duration: 200, ease: 'linear' }, '<-=200')
}
