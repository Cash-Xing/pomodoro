import Matter from 'matter-js'
import { CANDIES, CANDY_REACH, PRIZE_RADIUS, TOMATO, TOMATO_REACH } from '@/constants/prizes'
import { seededRandom } from '@/utils/seededRandom'

const { Bodies, Body, Composite, Engine, Sleeping } = Matter

// 板子的寬度在物理世界裡固定是 1000，畫的時候再縮放
// 這樣手機和電腦上，掉下來的感覺才會一樣
export const WORLD_WIDTH = 1000

// 物理一秒算 60 次，跟螢幕更新率無關
const STEP = 1000 / 60

const toShapes = (parts) => parts.map(({ color, path }) => ({ color, path: new Path2D(path) }))

/**
 * 托盤裡的番茄和糖果，用 matter-js 計算掉落和碰撞
 *
 * @param {HTMLCanvasElement} canvas 蓋在整個板子上的畫布
 */
export const createPrizeTray = (canvas) => {
  const context = canvas.getContext('2d')
  const tomato = toShapes(TOMATO)
  const candies = CANDIES.map((candy) => toShapes(candy))

  let engine
  let tray
  let prizes = []
  // requestAnimationFrame 的編號，0 代表沒有在播
  let frame = 0
  let lastTime = 0
  let spareTime = 0

  const add = (x, y) => {
    const body = Bodies.circle(x, y, tray.radius, {
      friction: 0.12,
      restitution: 0.38,
    })
    Composite.add(engine.world, body)
    prizes.push({
      body,
      shapes: tray.isBreak ? candies[prizes.length % candies.length] : tomato,
    })
    return body
  }

  const draw = () => {
    const ratio = canvas.width / WORLD_WIDTH
    context.setTransform(1, 0, 0, 1, 0, 0)
    context.clearRect(0, 0, canvas.width, canvas.height)

    for (const { body, shapes } of prizes) {
      const scale = (body.circleRadius / PRIZE_RADIUS) * ratio
      context.setTransform(scale, 0, 0, scale, body.position.x * ratio, body.position.y * ratio)
      context.rotate(body.angle)
      context.translate(-50, -50)
      for (const { color, path } of shapes) {
        context.fillStyle = color
        context.fill(path)
      }
    }
  }

  const isStill = () => prizes.every(({ body }) => body.isSleeping)

  const tick = (now) => {
    // 切到別的分頁再回來時，中間的時間不用補算
    spareTime = Math.min(50, spareTime + now - lastTime)
    lastTime = now
    while (spareTime >= STEP) {
      Engine.update(engine, STEP)
      spareTime -= STEP
    }
    draw()
    // 全部靜止就停下來，比較省電
    frame = isStill() ? 0 : requestAnimationFrame(tick)
  }

  const play = () => {
    if (frame) return
    lastTime = performance.now()
    spareTime = 0
    frame = requestAnimationFrame(tick)
  }

  const stop = () => {
    cancelAnimationFrame(frame)
    frame = 0
  }

  /**
   * 清空托盤，直接擺好指定的數量，不播動畫
   *
   * @param {object} newTray 托盤的位置和大小，單位是物理世界的單位
   * @param {number} count 幾顆
   */
  const arrange = (newTray, count) => {
    stop()
    tray = newTray
    prizes = []
    // 讓中獎時跳起來的高度跟著板子的高度
    engine = Engine.create({ enableSleeping: true, gravity: { y: tray.pull } })

    const { floor, radius } = tray
    // 碰撞只算圓的部分，牆壁往內縮，蒂頭和包裝紙才不會超出托盤
    const inset = radius * ((tray.isBreak ? CANDY_REACH : TOMATO_REACH) / PRIZE_RADIUS - 1)
    const left = tray.left + inset
    const right = tray.right - inset

    const wall = { friction: 0.3, isStatic: true }
    Composite.add(engine.world, [
      Bodies.rectangle(WORLD_WIDTH / 2, floor + 50, WORLD_WIDTH * 2, 100, wall),
      Bodies.rectangle(left - 50, floor - 1500, 100, 3200, wall),
      Bodies.rectangle(right + 50, floor - 1500, 100, 3200, wall),
    ])

    const space = right - left - radius * 2
    for (let i = 0; i < count; i++) {
      add(left + radius + seededRandom(i + 2) * space, floor - radius * (2 + (i % 7) * 2.4))
    }
    for (let i = 0; i < 400 && !isStill(); i++) {
      Engine.update(engine, STEP)
    }

    const ratio = Math.min(2, window.devicePixelRatio)
    canvas.width = Math.round(canvas.clientWidth * ratio)
    canvas.height = Math.round(canvas.clientHeight * ratio)
    draw()
  }

  // 從戳破的洞掉下來一顆
  const drop = (x, y) => {
    Body.setVelocity(add(x, y), { x: (Math.random() - 0.5) * 6, y: -4 * tray.pull })
    play()
  }

  // 中獎時整盤往上跳
  const toss = () => {
    for (const { body } of prizes) {
      Sleeping.set(body, false)
      Body.setVelocity(body, {
        x: (Math.random() - 0.5) * 9,
        y: -(9 + Math.random() * 8) * tray.pull,
      })
    }
    play()
  }

  return { arrange, drop, stop, toss }
}
