import Matter from 'matter-js'
import { seededRandom } from '@/utils/seededRandom'

const { Bodies, Body, Composite, Engine } = Matter

const TAU = Math.PI * 2
// 物理一秒算 60 次，跟螢幕更新率無關
const STEP = 1000 / 60
// 杯底的厚度
const BASE = 16

// 工作是珍珠奶茶，休息是加芋圓的小杯芋頭牛奶
const DRINKS = {
  work: {
    color: '#DDA06A',
    deep: '#B9733B',
    foam: '#FBE3C4',
    pearls: ['#2A1512'],
    shade: 'rgb(0 0 0 / 0.42)',
    shine: 'rgb(139 90 74 / 0.85)',
    size: 1,
  },
  break: {
    color: '#BC9CE3',
    deep: '#9E7ACB',
    foam: '#F0E6FB',
    pearls: ['#8A5CC4', '#F28C38', '#F6C62F', '#8A5CC4', '#F28C38'],
    shade: 'rgb(50 10 70 / 0.24)',
    shine: 'rgb(255 255 255 / 0.6)',
    size: 1.75,
  },
}

/**
 * 一杯手搖飲，珍珠用 matter-js 計算碰撞
 *
 * @param {HTMLCanvasElement} canvas 整張畫布就是杯子
 */
export const createBubbleTea = (canvas) => {
  const context = canvas.getContext('2d')
  let width
  let height
  // 珍珠的半徑和吸管的一半寬度
  let radius
  let half
  let floor
  // 吸管口的位置，還有吸管歪多少
  let mouth
  let tilt
  let dew

  let drink
  let engine
  let pearls = []
  // 正在被吸上去的珍珠
  let flying = []
  let level = 0
  // 水面晃動的程度
  let slosh = 0
  let time = 0
  let spareTime = 0

  const fillCircle = (target, color, x, y, size) => {
    target.fillStyle = color
    target.beginPath()
    target.arc(x, y, size, 0, TAU)
    target.fill()
  }

  // 杯子外面的水珠不會動，先畫成一張圖
  const createDew = (ratio) => {
    const layer = document.createElement('canvas')
    layer.width = canvas.width
    layer.height = canvas.height
    const drops = layer.getContext('2d')
    drops.scale(ratio, ratio)
    const count = Math.round((width * height) / 9000)
    for (let i = 0; i < count; i++) {
      const x = seededRandom(i + 11) * width
      const y = seededRandom(i + 211) * height * 0.94
      const size = 1.6 + seededRandom(i + 411) ** 3 * 7.5
      fillCircle(drops, 'rgb(255 255 255 / 0.22)', x, y, size)
      drops.strokeStyle = 'rgb(90 40 10 / 0.16)'
      drops.lineWidth = size * 0.22
      drops.beginPath()
      drops.arc(x, y, size * 0.86, 0.3, 2.7)
      drops.stroke()
      fillCircle(drops, 'rgb(255 255 255 / 0.85)', x - size * 0.32, y - size * 0.42, size * 0.2)
    }
    return layer
  }

  const resize = () => {
    const ratio = Math.min(2, window.devicePixelRatio)
    width = canvas.clientWidth
    height = canvas.clientHeight
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
    context.setTransform(ratio, 0, 0, ratio, 0, 0)

    radius = Math.min(37, Math.max(15, Math.min(width * 0.0275, height * 0.06)))
    half = radius * 1.42
    floor = height - BASE
    dew = createDew(ratio)
    // 寬的畫面貼紙在左邊，吸管在右邊。手機的吸管靠著右邊
    const isNarrow = width < 700
    tilt = isNarrow ? 0.07 : 0.13
    mouth = { x: isNarrow ? width - half - 34 : width * 0.72, y: floor - radius * 2.1 }
  }

  // 剩下多少飲料時，水面的高度
  const getLevel = (amount) => {
    const lowest = floor - radius * 2.6
    return lowest - amount * (lowest - height * 0.05)
  }

  const addPearl = (x, y, index) => {
    const size = radius * drink.size * (0.94 + seededRandom(index) * 0.1)
    const pearl = Bodies.circle(x, y, size, {
      density: 0.002,
      friction: 0.08,
      // 在飲料裡會慢慢沉
      frictionAir: 0.035,
      restitution: 0.2,
    })
    pearl.plugin.color = drink.pearls[index % drink.pearls.length]
    Composite.add(engine.world, pearl)
    pearls.push(pearl)
  }

  /**
   * 倒一杯新的
   *
   * @param {object} options
   * @param {boolean} options.isBreak
   * @param {number} options.count 幾顆珍珠
   * @param {number} options.amount 飲料剩下多少，0 到 1
   * @param {boolean} options.isInstant 水面直接到定位，不播動畫
   */
  const pour = ({ isBreak, count, amount, isInstant }) => {
    drink = isBreak ? DRINKS.break : DRINKS.work
    pearls = []
    flying = []
    spareTime = 0

    engine = Engine.create({ gravity: { y: 0.75 } })
    const wall = { friction: 0.2, isStatic: true }
    Composite.add(engine.world, [
      Bodies.rectangle(width / 2, floor + 50, width * 2, 100, wall),
      Bodies.rectangle(-42, height / 2, 100, height * 4, wall),
      Bodies.rectangle(width + 42, height / 2, 100, height * 4, wall),
    ])

    const size = radius * drink.size
    for (let i = 0; i < count; i++) {
      addPearl(
        size * 1.4 +
          ((i + 0.5) / count) * (width - size * 2.8) +
          (seededRandom(i + 50) - 0.5) * size,
        floor - size * (1.2 + (i % 5) * 2.1),
        i,
      )
    }
    // 先讓珍珠沉到杯底
    for (let i = 0; i < 260; i++) Engine.update(engine, STEP)

    level = isInstant ? getLevel(amount) : floor + 10
    slosh = isInstant ? 0 : 1
  }

  /**
   * 吸走一顆，離吸管最近的先走
   *
   * @param {boolean} isInstant 不播動畫
   */
  const suck = (isInstant) => {
    const getDistance = ({ position }) => Math.hypot(position.x - mouth.x, position.y - mouth.y)
    const [nearest] = pearls.toSorted((a, b) => getDistance(a) - getDistance(b))
    if (!nearest) return
    Composite.remove(engine.world, nearest)
    pearls = pearls.filter((pearl) => pearl !== nearest)
    if (isInstant) return

    const { circleRadius, plugin, position } = nearest
    flying.push({
      x: position.x,
      y: position.y,
      size: circleRadius,
      color: plugin.color,
      progress: 0,
    })
    slosh = Math.min(1, slosh + 0.5)
    // 旁邊的珍珠也會被吸過去一點
    for (const pearl of pearls) {
      const distance = getDistance(pearl) || 1
      const pull = 4.2 * Math.max(0, 1 - distance / (width * 0.5))
      Body.setVelocity(pearl, {
        x: pearl.velocity.x + ((mouth.x - pearl.position.x) / distance) * pull,
        y: pearl.velocity.y - pull * 0.55,
      })
    }
  }

  const getSurface = (x) =>
    level +
    Math.sin(x * 0.011 + time * 1.7) * (2.6 + slosh * 9) +
    Math.sin(x * 0.026 - time * 1.2) * (1.6 + slosh * 4)

  const traceSurface = (lift) => {
    context.beginPath()
    context.moveTo(0, height)
    for (let x = 0; x <= width + 16; x += 16) context.lineTo(x, getSurface(x) - lift)
    context.lineTo(width, height)
    context.closePath()
  }

  // 吸管在某個高度時的位置
  const getStrawX = (y) => mouth.x + (mouth.y - y) * tilt

  // 吸管的底部是斜切的
  const fillStraw = (color, size, offset = 0) => {
    const cut = size * 0.67
    context.fillStyle = color
    context.beginPath()
    context.moveTo(getStrawX(-10) - size + offset, -10)
    context.lineTo(getStrawX(-10) + size + offset, -10)
    context.lineTo(getStrawX(mouth.y + cut) + size + offset, mouth.y + cut)
    context.lineTo(getStrawX(mouth.y - cut) - size + offset, mouth.y - cut)
    context.closePath()
    context.fill()
  }

  const drawPearl = (x, y, size, color) => {
    fillCircle(context, color, x, y, size)
    // 右下角的陰影
    context.fillStyle = drink.shade
    context.beginPath()
    context.arc(x, y, size, -0.62, 2.2)
    context.arc(x - size * 0.2, y - size * 0.24, size * 1.03, 1.95, -0.38, true)
    context.closePath()
    context.fill()
    // 反光
    context.fillStyle = drink.shine
    context.beginPath()
    context.ellipse(x - size * 0.36, y - size * 0.42, size * 0.26, size * 0.15, -0.7, 0, TAU)
    context.fill()
  }

  // 冰塊浮在水面上
  const drawIce = () => {
    const count = Math.max(3, Math.round(width / 230))
    const size = Math.min(64, Math.max(34, width * 0.05))
    for (let i = 0; i < count; i++) {
      const x = width * ((i + 0.5) / count + (seededRandom(i + 70) - 0.5) * 0.08)
      const y = getSurface(x) + size * 0.26
      if (y > floor - size * 0.4) continue
      context.save()
      context.translate(x, y)
      context.rotate(Math.sin(time * 0.9 + i * 2) * 0.1 + (seededRandom(i + 90) - 0.5) * 0.7)
      context.fillStyle = 'rgb(255 255 255 / 0.42)'
      context.strokeStyle = 'rgb(255 255 255 / 0.75)'
      context.lineWidth = 2.5
      context.beginPath()
      context.roundRect(-size / 2, -size / 2, size, size, size * 0.2)
      context.fill()
      context.stroke()
      context.fillStyle = 'rgb(255 255 255 / 0.7)'
      context.beginPath()
      context.roundRect(-size * 0.34, -size * 0.34, size * 0.3, size * 0.14, size * 0.07)
      context.fill()
      context.restore()
    }
  }

  // 被吸走的珍珠先滑到吸管口，再往上衝
  const drawFlying = (duration) => {
    for (const pearl of flying) {
      pearl.progress += duration / 0.85
      const slide = Math.min(1, pearl.progress / 0.32) ** 2
      const rise = Math.max(0, (pearl.progress - 0.32) / 0.68) ** 1.5
      const y = pearl.y + (mouth.y - pearl.y) * slide - rise * (mouth.y + 80)
      const x = rise > 0 ? getStrawX(y) : pearl.x + (mouth.x - pearl.x) * slide
      drawPearl(x, y, Math.min(pearl.size, half * 0.72), pearl.color)
    }
    flying = flying.filter((pearl) => pearl.progress < 1)
  }

  // 杯子的反光、水珠和杯底
  const drawCup = () => {
    context.drawImage(dew, 0, 0, width, height)
    context.fillStyle = 'rgb(255 255 255 / 0.3)'
    context.fillRect(width * 0.022, 0, Math.max(7, width * 0.014), height)
    context.fillStyle = 'rgb(255 255 255 / 0.2)'
    context.fillRect(width * 0.045, 0, 4, height)
    context.fillRect(width * 0.968, 0, Math.max(5, width * 0.008), height)
    context.fillStyle = 'rgb(255 255 255 / 0.72)'
    context.fillRect(0, floor, width, 5)
    context.fillStyle = 'rgb(255 255 255 / 0.34)'
    context.fillRect(0, floor + 5, width, BASE - 5)
  }

  /**
   * @param {number} duration 距離上一格幾秒
   * @param {number} amount 飲料剩下多少，小於 0 就是連杯底都吸乾
   */
  const draw = (duration, amount) => {
    time += duration
    slosh *= Math.exp(-duration * 1.6)
    level += ((amount < 0 ? floor + 30 : getLevel(amount)) - level) * Math.min(1, duration * 4)
    spareTime = Math.min(50, spareTime + duration * 1000)
    for (; spareTime >= STEP; spareTime -= STEP) Engine.update(engine, STEP)

    context.clearRect(0, 0, width, height)
    fillStraw('#D81B60', half)
    fillStraw('#F2558C', half * 0.7)

    traceSurface(7)
    context.fillStyle = drink.foam
    context.fill()
    const gradient = context.createLinearGradient(0, level, 0, height)
    gradient.addColorStop(0, drink.color)
    gradient.addColorStop(1, drink.deep)
    traceSurface(0)
    context.fillStyle = gradient
    context.fill()

    // 泡在飲料裡的吸管淡一點
    context.save()
    context.clip()
    context.globalAlpha = 0.5
    fillStraw('#D81B60', half)
    fillStraw('#F2558C', half * 0.7)
    context.restore()

    drawIce()
    for (const { circleRadius, plugin, position } of pearls) {
      drawPearl(position.x, position.y, circleRadius, plugin.color)
    }
    drawFlying(duration)

    // 吸管前面的反光
    fillStraw('rgb(255 255 255 / 0.13)', half)
    fillStraw('rgb(255 255 255 / 0.6)', half * 0.13, -half * 0.5)
    drawCup()
  }

  return { draw, pour, resize, suck }
}
