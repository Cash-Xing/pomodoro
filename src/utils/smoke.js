import { createNoise2D } from 'simplex-noise'

const noise = createNoise2D()
// 一縷煙有幾條線，每條線分成幾段
const LINES = 34
const STEPS = 44

/**
 * 香和熱茶的煙
 *
 * @param {HTMLCanvasElement} canvas
 */
export const createSmoke = (canvas) => {
  const context = canvas.getContext('2d')

  const resize = () => {
    const ratio = Math.min(2, window.devicePixelRatio)
    canvas.width = Math.round(canvas.clientWidth * ratio)
    canvas.height = Math.round(canvas.clientHeight * ratio)
    context.setTransform(ratio, 0, 0, ratio, 0, 0)
  }

  const clear = () => {
    context.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight)
  }

  /** 火頭的光 */
  const drawGlow = (x, y, radius, opacity) => {
    const gradient = context.createRadialGradient(x, y, 0, x, y, radius)
    gradient.addColorStop(0, `rgb(255 98 38 / ${opacity})`)
    gradient.addColorStop(1, 'rgb(255 98 38 / 0)')
    context.fillStyle = gradient
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2)
  }

  /**
   * 一縷煙。先用 noise 算出兩條邊線，中間再拉出很多細線，看起來就像絲綢
   *
   * @param {object} options
   * @param {number} options.x 從哪裡冒出來
   * @param {number} options.y
   * @param {number} options.height 飄多高
   * @param {number} options.opacity
   * @param {number} options.time 第幾秒，煙會跟著時間飄
   */
  const drawSmoke = ({ x, y, height, opacity, time }) => {
    const gradient = context.createLinearGradient(0, y, 0, y - height)
    gradient.addColorStop(0, `rgb(255 255 255 / ${0.5 * opacity})`)
    gradient.addColorStop(0.32, `rgb(255 255 255 / ${0.27 * opacity})`)
    gradient.addColorStop(1, 'rgb(255 255 255 / 0)')
    context.strokeStyle = gradient
    context.lineWidth = 1.7

    // 離火頭越遠，飄得越開
    const getEdge = (progress, seed) =>
      height *
      0.27 *
      (progress ** 1.25 * noise(progress * 1.5 - time * 0.2 + seed, seed * 7.3) +
        0.24 * progress * noise(progress * 4.6 - time * 0.46, seed * 3.1 + 9))
    const left = Array.from({ length: STEPS + 1 }, (_, i) => getEdge(i / STEPS, 1.7))
    const right = Array.from({ length: STEPS + 1 }, (_, i) => getEdge(i / STEPS, 2.12))

    for (let line = 0; line < LINES; line++) {
      const amount = line / (LINES - 1)
      context.beginPath()
      for (let i = 0; i <= STEPS; i++) {
        context.lineTo(x + left[i] + (right[i] - left[i]) * amount, y - (i / STEPS) * height)
      }
      context.stroke()
    }
  }

  return { clear, drawGlow, drawSmoke, resize }
}
