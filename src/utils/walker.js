import { LED_ROWS, MAN_COLUMNS, plotLeds } from '@/utils/ledPanel'

const mix = (from, to, amount) => from + (to - from) * amount

// 從一個關節往外畫一段，角度從正下方算起，正的往前
const extend = ([x, y], angle, length) => [
  x + Math.sin(angle) * length,
  y + Math.cos(angle) * length,
]

const drawLine = (context, points, width) => {
  context.lineWidth = width
  context.beginPath()
  for (const [x, y] of points) context.lineTo(x, y)
  context.stroke()
}

/**
 * 側面走路的姿勢，單位是一顆燈，屁股在 0 0
 *
 * @param {number} step 走到哪一步，一圈是走兩步
 * @param {number} run 0 是走路，1 是跑步
 */
const getStride = (step, run) => {
  const hip = [0, 0]
  const back = Math.PI - mix(0.05, 0.36, run)
  const chest = extend(hip, back, 6.2)

  const getLeg = (phase) => {
    const thigh = mix(0.56, 0.86, run) * Math.cos(phase) + run * 0.16
    const bend = mix(0.06, 0.25, run) + mix(1, 1.7, run) * Math.max(0, -Math.sin(phase))
    const knee = extend(hip, thigh, 5.3)
    return [hip, knee, extend(knee, thigh - bend, 5.6)]
  }
  const getArm = (phase) => {
    const swing = mix(0.78, 1.1, run) * Math.cos(phase)
    const elbow = extend(chest, swing, 4.2)
    return [chest, elbow, extend(elbow, swing + mix(0.3, 1.5, run), 4)]
  }

  const legs = [getLeg(step), getLeg(step + Math.PI)]
  const lowest = Math.max(...legs.map((leg) => leg[2][1]))
  return {
    neck: extend(hip, back, 5.4),
    head: extend(hip, back, 11.7),
    legs,
    // 手跟腳的方向相反
    arms: [getArm(step + Math.PI), getArm(step)],
    // 地面在屁股下面多遠，跑步時會騰空
    ground: lowest + run * 1.6 * Math.abs(Math.sin(step)),
  }
}

// 休息時跟著做的伸展，bend 是身體往旁邊彎，left 和 right 是手跟身體的夾角
const STRETCHES = [
  { bend: 0, left: 0.26, right: 0.26 },
  { bend: 0, left: 1.57, right: 1.57 },
  { bend: 0, left: 2.55, right: 2.55 },
  { bend: -0.44, left: 0.8, right: 2.5 },
  { bend: 0, left: 2.55, right: 2.55 },
  { bend: 0.44, left: 2.5, right: 0.8 },
  { bend: 0, left: 2.55, right: 2.55 },
]
// 每個動作停幾秒，跟著做才來得及
const STRETCH_TIME = 4

/**
 * 伸展到第幾秒的姿勢
 *
 * @param {number} time
 */
export const getStretch = (time) => {
  const index = Math.floor(time / STRETCH_TIME)
  const from = STRETCHES[index % STRETCHES.length]
  const to = STRETCHES[(index + 1) % STRETCHES.length]
  // 前面停著不動，最後一秒才換動作
  const moved = Math.min(1, Math.max(0, (time % STRETCH_TIME) - STRETCH_TIME + 1))
  const amount = moved * moved * (3 - 2 * moved)
  return {
    bend: mix(from.bend, to.bend, amount),
    left: mix(from.left, to.left, amount),
    right: mix(from.right, to.right, amount),
  }
}

// 番茄頭直接指定要亮哪幾顆，每一格才會一樣清楚
// X 是亮的，- 是一定不亮，手舉起來才不會跟頭黏在一起
const HEAD = [
  '    XX   ',
  '    X    ',
  ' -XXXXX- ',
  '-XXXXXXX-',
  '-XXXXXXX-',
  '-XXXXXXX-',
  '-XXXXXXX-',
  ' -XXXXX- ',
  '  -----  ',
]
const addHead = (leds, x, y) => {
  const left = Math.round(x - 4.5)
  const top = Math.round(y - 5)
  for (const [row, line] of HEAD.entries()) {
    for (const [column, char] of [...line].entries()) {
      const ledX = left + column
      const ledY = top + row
      const isOutside = ledX < 0 || ledX >= MAN_COLUMNS || ledY < 0 || ledY >= LED_ROWS
      if (char === ' ' || isOutside) continue
      if (char === 'X') leds.add(ledY * MAN_COLUMNS + ledX)
      else leds.delete(ledY * MAN_COLUMNS + ledX)
    }
  }
  return leds
}

/**
 * 走路的小綠人要亮哪些燈
 *
 * @param {number} step
 * @param {number} run
 * @param {number} offset 往右移幾顆燈，跑出面板用
 */
export const plotWalkingMan = (step, run, offset) => {
  const { arms, ground, head, legs, neck } = getStride(step, run)
  const x = 15 - run * 2 + offset
  const y = 29 - ground
  const leds = plotLeds(MAN_COLUMNS, (context) => {
    context.translate(x, y)
    for (const leg of legs) drawLine(context, leg, 2.7)
    for (const arm of arms) drawLine(context, arm, 1.9)
    drawLine(context, [[0, -0.4], neck], 4.2)
  })
  return addHead(leds, x + head[0], y + head[1])
}

/**
 * 正面站著的小紅人要亮哪些燈
 *
 * @param {object} pose getStretch 的姿勢
 */
export const plotStandingMan = ({ bend, left, right }) => {
  const leds = plotLeds(MAN_COLUMNS, (context) => {
    context.translate(15.5, 18.2)
    for (const side of [-1, 1]) {
      drawLine(
        context,
        [
          [side * 1.75, 0],
          [side * 2, 9.9],
        ],
        2.6,
      )
    }
    context.rotate(bend)
    for (const [side, angle] of [
      [-1, left],
      [1, right],
    ]) {
      drawLine(
        context,
        [
          [side * 1.2, -5.8],
          [side * 0.7, -0.6],
        ],
        3.9,
      )
      const elbow = [side * (3.3 + Math.sin(angle) * 4.2), -6.9 + Math.cos(angle) * 4.2]
      const hand = extend(elbow, side * angle * 1.05, 4)
      drawLine(context, [[side * 2.4, -7], [side * 3.6, -6.8], elbow, hand], 1.9)
    }
  })
  return addHead(leds, 15.5 + Math.sin(bend) * 11.8, 18.2 - Math.cos(bend) * 11.8)
}

const INK = '#3B0D0B'

const fillEllipse = (context, color, x, y, width, height, angle = 0) => {
  context.fillStyle = color
  context.beginPath()
  context.ellipse(x, y, width, height, angle, 0, Math.PI * 2)
  context.fill()
}

const drawLeg = (context, leg, offset) => {
  context.strokeStyle = INK
  drawLine(
    context,
    leg.map(([x, y]) => [x + offset, y]),
    2.5,
  )
  const [x, y] = leg[2]
  fillEllipse(context, '#FFD12E', x + offset + 1.3, y + 0.2, 3.3, 1.9)
}

const drawArm = (context, arm, offset) => {
  const points = arm.map(([x, y]) => [x * 1.1 + offset, y * 1.1 - 5.5])
  context.strokeStyle = INK
  drawLine(context, points, 2.2)
  fillEllipse(context, '#FFFFFF', ...points[2], 1.9, 1.9)
}

const drawTomatoBody = (context) => {
  fillEllipse(context, '#E4311F', 0, -11.4, 14, 12.6)
  // 右下角的陰影
  context.save()
  context.clip()
  context.fillStyle = '#B51E13'
  context.beginPath()
  context.rect(-16, -28, 32, 34)
  context.ellipse(-2.6, -14.6, 14.4, 13, 0, 0, Math.PI * 2)
  context.fill('evenodd')
  context.restore()
  fillEllipse(context, '#FF9C8A', -6.6, -17, 3, 1.7, -0.6)

  // 蒂頭
  context.fillStyle = '#2B8A3C'
  context.beginPath()
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2 - Math.PI / 2
    const radius = i % 2 === 0 ? 8.4 : 2.2
    context.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius * 0.55 - 22.4)
  }
  context.fill()
  context.strokeStyle = '#2B8A3C'
  drawLine(
    context,
    [
      [0, -22],
      [0.8, -27],
    ],
    2,
  )

  // 臉
  fillEllipse(context, INK, 3, -12.6, 1.35, 2.1)
  fillEllipse(context, INK, 9, -12.6, 1.35, 2.1)
  context.strokeStyle = INK
  context.lineWidth = 1.2
  context.beginPath()
  context.arc(6, -9.4, 2.4, 0.3, Math.PI - 0.3)
  context.stroke()
}

/**
 * 過馬路的番茄，姿勢跟小綠人是同一套算式
 *
 * @param {HTMLCanvasElement} canvas 比例是 52 比 56
 * @param {object} options
 * @param {number} options.step
 * @param {number} options.run
 * @param {object} options.pose 站著的時候手和身體的角度，沒有就是在走路
 */
export const drawTomatoWalker = (canvas, { step, run, pose }) => {
  const context = canvas.getContext('2d')
  const ratio = Math.min(2, window.devicePixelRatio)
  const width = Math.round(canvas.clientWidth * ratio)
  if (canvas.width !== width) {
    canvas.width = width
    canvas.height = Math.round(canvas.clientHeight * ratio)
  }

  const unit = width / 52
  context.setTransform(1, 0, 0, 1, 0, 0)
  context.clearRect(0, 0, canvas.width, canvas.height)
  context.setTransform(unit, 0, 0, unit, 26 * unit, 0)
  context.lineCap = 'round'
  context.lineJoin = 'round'
  fillEllipse(context, 'rgb(0 0 0 / 0.4)', 0, 53.6, 12, 2)

  if (!pose) {
    const { arms, ground, legs } = getStride(step, run)
    context.translate(0, 52.6 - ground)
    drawLeg(context, legs[1], 3)
    drawLeg(context, legs[0], -3)
    // 一隻手在身體後面，一隻在前面
    drawArm(context, arms[0], -1.5)
    drawTomatoBody(context)
    drawArm(context, arms[1], 0.5)
    return
  }

  // 站著的時候，手從身體兩側伸出來
  const getArm = (side, angle) => [
    [0, -2],
    [side * (Math.sin(angle) * 4.4 + 1), Math.cos(angle) * 4.4 - 2],
    [side * (Math.sin(angle) * 8.4 + 1), Math.cos(angle) * 8.4 - 2],
  ]
  context.translate(0, 41)
  for (const side of [1, -1]) {
    const leg = [
      [0, 0],
      [side * 0.4, 5.8],
      [side * 0.6, 11.6],
    ]
    drawLeg(context, leg, side * 3)
  }
  context.rotate(pose.bend * 0.55)
  drawArm(context, getArm(-1, pose.left), -12)
  drawArm(context, getArm(1, pose.right), 12)
  drawTomatoBody(context)
}
