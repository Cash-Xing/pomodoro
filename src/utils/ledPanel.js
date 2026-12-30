// 紅綠燈的面板都是 31 顆燈高
export const LED_ROWS = 31
export const MAN_COLUMNS = 31
export const DIGIT_COLUMNS = 65

// 亮的燈、燈的中心、沒亮的燈
const LAMPS = {
  green: { on: '#3DF08C', core: '#E9FFF2', off: '#0B2A1B' },
  red: { on: '#FF4B3A', core: '#FFEDE6', off: '#33100D' },
  amber: { on: '#FFB52E', core: '#FFF6E0', off: '#2F2109' },
}

const createContext = (width, height, options) => {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(width)
  canvas.height = Math.ceil(height)
  return canvas.getContext('2d', options)
}

const plotter = createContext(1, 1, { willReadFrequently: true })

/**
 * 把形狀換成要亮的燈
 * 先畫在很小的畫布上，一顆燈是 1px，再讀每一格有沒有顏色
 *
 * @param {number} columns 面板有幾欄
 * @param {Function} draw 用白色畫出形狀
 * @returns {Set<number>} 要亮的燈，編號從左上角開始往右數
 */
export const plotLeds = (columns, draw) => {
  // 改變大小會順便清空畫布
  plotter.canvas.width = columns
  plotter.canvas.height = LED_ROWS
  plotter.fillStyle = '#fff'
  plotter.strokeStyle = '#fff'
  plotter.lineCap = 'round'
  plotter.lineJoin = 'round'
  draw(plotter)

  const { data } = plotter.getImageData(0, 0, columns, LED_ROWS)
  const leds = new Set()
  for (let i = 0; i < columns * LED_ROWS; i++) {
    if (data[i * 4 + 3] > 118) leds.add(i)
  }
  return leds
}

// 七段顯示器，每個數字要亮哪幾段
const SEGMENTS = [
  'abcdef',
  'bc',
  'abged',
  'abgcd',
  'fgbc',
  'afgcd',
  'afgedc',
  'abc',
  'abcdefg',
  'abcdfg',
]
// 每一段的位置，順序是 x、y、寬、高
const BARS = {
  a: [1, 0, 9, 3],
  b: [8, 1, 3, 10],
  c: [8, 12, 3, 10],
  d: [1, 20, 9, 3],
  e: [0, 12, 3, 10],
  f: [0, 1, 3, 10],
  g: [1, 10, 9, 3],
}

/**
 * 時間的數字
 *
 * @param {string} text 例如 24:59
 */
export const plotDigits = (text) =>
  plotLeds(DIGIT_COLUMNS, (context) => {
    let left = 3
    for (const char of text) {
      if (char === ':') {
        context.fillRect(left, 10, 3, 3)
        context.fillRect(left, 18, 3, 3)
        left += 6
        continue
      }
      for (const segment of SEGMENTS[char]) {
        const [x, y, width, height] = BARS[segment]
        context.fillRect(left + x, 4 + y, width, height)
      }
      left += 14
    }
  })

/** 暫停的符號 */
export const plotPause = () =>
  plotLeds(MAN_COLUMNS, (context) => {
    context.fillRect(8, 6, 5, 19)
    context.fillRect(18, 6, 5, 19)
  })

/**
 * 一片 LED 面板
 *
 * @param {HTMLCanvasElement} canvas
 * @param {number} columns 有幾欄
 */
export const createLedPanel = (canvas, columns) => {
  const context = canvas.getContext('2d')
  let cell
  let sprites

  // 一顆圓形的燈，或是燈旁邊的光暈
  const createDot = (size, stops, radius) => {
    const dot = createContext(size, size)
    const center = size / 2
    const gradient = dot.createRadialGradient(center, center, 0, center, center, radius)
    for (const [offset, color] of stops) gradient.addColorStop(offset, color)
    dot.fillStyle = gradient
    dot.beginPath()
    dot.arc(center, center, radius, 0, Math.PI * 2)
    dot.fill()
    return dot.canvas
  }

  // 先把沒亮的燈和一顆亮的燈畫好，之後每一格只要貼上去
  const createSprites = ({ on, core, off }) => {
    const base = createContext(canvas.width, canvas.height)
    base.fillStyle = off
    for (let i = 0; i < columns * LED_ROWS; i++) {
      base.beginPath()
      base.arc(
        ((i % columns) + 0.5) * cell,
        (Math.floor(i / columns) + 0.5) * cell,
        cell * 0.36,
        0,
        Math.PI * 2,
      )
      base.fill()
    }

    return {
      base: base.canvas,
      led: createDot(
        cell,
        [
          [0, core],
          [0.55, on],
          [1, on],
        ],
        cell * 0.43,
      ),
      glow: createDot(
        cell * 3,
        [
          [0, `${on}3A`],
          [1, `${on}00`],
        ],
        cell * 1.5,
      ),
    }
  }

  const resize = () => {
    const ratio = Math.min(2, window.devicePixelRatio)
    canvas.width = Math.round(canvas.clientWidth * ratio)
    canvas.height = Math.round(canvas.clientHeight * ratio)
    cell = canvas.width / columns
    sprites = {}
  }

  /**
   * @param {Iterable<number>} leds 要亮的燈
   * @param {string} lamp green、red 或 amber
   */
  const draw = (leds, lamp) => {
    sprites[lamp] ??= createSprites(LAMPS[lamp])
    const { base, led, glow } = sprites[lamp]
    const paste = (image, offset) => {
      for (const i of leds) {
        context.drawImage(
          image,
          ((i % columns) - offset) * cell,
          (Math.floor(i / columns) - offset) * cell,
        )
      }
    }

    context.clearRect(0, 0, canvas.width, canvas.height)
    context.drawImage(base, 0, 0)
    context.globalCompositeOperation = 'lighter'
    paste(glow, 1)
    context.globalCompositeOperation = 'source-over'
    paste(led, 0)
  }

  return { draw, resize }
}
