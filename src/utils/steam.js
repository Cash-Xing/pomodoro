/**
 * 電鍋冒出來的蒸氣
 *
 * @param {HTMLCanvasElement} canvas
 */
export const createSteam = (canvas) => {
  const context = canvas.getContext('2d')
  let puffs = []

  // 一團霧，先畫好一張再放大縮小
  const cloud = document.createElement('canvas')
  cloud.width = 96
  cloud.height = 96
  const cloudContext = cloud.getContext('2d')
  const gradient = cloudContext.createRadialGradient(48, 48, 0, 48, 48, 48)
  gradient.addColorStop(0, 'rgb(255 255 255 / 0.85)')
  gradient.addColorStop(0.5, 'rgb(255 255 255 / 0.42)')
  gradient.addColorStop(1, 'rgb(255 255 255 / 0)')
  cloudContext.fillStyle = gradient
  cloudContext.fillRect(0, 0, 96, 96)

  const resize = () => {
    const ratio = Math.min(2, window.devicePixelRatio)
    canvas.width = Math.round(canvas.clientWidth * ratio)
    canvas.height = Math.round(canvas.clientHeight * ratio)
    context.setTransform(ratio, 0, 0, ratio, 0, 0)
  }

  /**
   * 冒出一團蒸氣
   *
   * @param {object} spot 位置，scale 是電鍋的縮放比例
   * @param {number} power 噴多快
   * @param {number} side 往哪邊噴，-1 是左邊，1 是右邊
   */
  const puff = ({ x, y, scale }, power, side = 0) => {
    puffs.push({
      x: x + (Math.random() - 0.5) * 34 * scale,
      y,
      speedX: (side * 26 + (Math.random() - 0.5) * 24) * power,
      speedY: -(44 + Math.random() * 46) * power,
      radius: (13 + Math.random() * 12) * scale,
      age: 0,
      life: 1.5 + Math.random() * 1.1,
    })
  }

  const draw = (duration) => {
    context.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight)
    for (const item of puffs) {
      item.age += duration
      item.x += (item.speedX + Math.sin(item.age * 2.4 + item.radius) * 12) * duration
      item.y += item.speedY * duration
      item.speedX *= 0.985

      // 越飄越大，越來越淡
      const progress = Math.min(1, item.age / item.life)
      const radius = item.radius * (1 + progress * 2.6)
      context.globalAlpha = Math.min(1, progress * 6) * (1 - progress) ** 1.3
      context.drawImage(cloud, item.x - radius, item.y - radius, radius * 2, radius * 2)
    }
    context.globalAlpha = 1
    puffs = puffs.filter((item) => item.age < item.life)
  }

  return { draw, puff, resize }
}
