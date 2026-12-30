// 標籤圍著罐頭一圈，攤平是這個大小
const WIDTH = 3072
const HEIGHT = 910
// 上面是圖案，下面是分鐘刻度
const DIAL_TOP = 676
/** 刻度佔一圈的多少，剩下的地方寫「時間到」 */
export const DIAL_RATIO = 0.9

export const LABEL_FONT = "'WDXL Lubrifont TC'"
export const NUMBER_FONT = "'Bowlby One'"

const LABELS = {
  work: {
    title: '番茄鐘',
    top: '專心工作',
    bottom: '淨重 25 分鐘',
    minutes: 25,
    base: '#D3241A',
    line: '#FFC93A',
    text: '#FFF6E3',
    small: '#FFD766',
    shade: '#8E120B',
    dial: '#B51D14',
  },
  break: {
    title: '休息',
    top: '鳳梨罐頭',
    bottom: '淨重 5 分鐘',
    minutes: 5,
    base: '#F7B417',
    line: '#0B6B4A',
    text: '#0B5A3E',
    small: '#0B5A3E',
    shade: '#FFE08A',
    dial: '#0B5A3E',
  },
}

const TAU = Math.PI * 2
const fillCircle = (context, color, x, y, radius) => {
  context.fillStyle = color
  context.beginPath()
  context.arc(x, y, radius, 0, TAU)
  context.fill()
}

const drawTomato = (context, x, y, radius) => {
  fillCircle(context, '#FFC93A', x, y, radius * 1.22)

  context.save()
  context.translate(x, y + radius * 0.08)
  context.scale(1.08, 0.92)
  fillCircle(context, '#E2321F', 0, 0, radius)
  context.clip()
  // 右下角的陰影和反光
  context.fillStyle = '#B81D12'
  context.beginPath()
  context.arc(-radius * 0.24, -radius * 0.3, radius * 1.12, 0, TAU)
  context.rect(radius * 1.5, -radius * 1.5, -radius * 3, radius * 3)
  context.fill('evenodd')
  context.fillStyle = '#FF8E78'
  context.beginPath()
  context.ellipse(-radius * 0.42, -radius * 0.34, radius * 0.24, radius * 0.13, -0.7, 0, TAU)
  context.fill()
  context.restore()

  // 蒂頭的五片葉子
  const top = y - radius * 0.72
  context.fillStyle = '#1F7A3A'
  context.beginPath()
  for (let i = -2; i <= 2; i++) {
    const angle = -Math.PI / 2 + i * 0.86
    context.moveTo(x, top)
    context.quadraticCurveTo(
      x + Math.cos(angle - 0.45) * radius * 0.42,
      top + Math.sin(angle - 0.45) * radius * 0.2 + radius * 0.02,
      x + Math.cos(angle) * radius * 0.66,
      top + Math.abs(Math.sin(angle + 0.5)) * radius * 0.3,
    )
    context.quadraticCurveTo(x + Math.cos(angle + 0.45) * radius * 0.3, top + radius * 0.24, x, top)
  }
  context.fill()
  context.strokeStyle = '#1F7A3A'
  context.lineCap = 'round'
  context.lineWidth = radius * 0.12
  context.beginPath()
  context.moveTo(x, y - radius * 0.7)
  context.quadraticCurveTo(x, y - radius, x + radius * 0.16, y - radius * 1.1)
  context.stroke()
}

const drawPineapple = (context, x, y, radius) => {
  fillCircle(context, '#FFF3C4', x, y, radius * 1.22)

  // 上面的葉子
  context.fillStyle = '#1F7A3A'
  for (let i = -3; i <= 3; i++) {
    context.beginPath()
    context.moveTo(x - radius * 0.2, y - radius * 0.3)
    context.quadraticCurveTo(
      x + i * radius * 0.16,
      y - radius * 0.9,
      x + i * radius * 0.24,
      y - radius * (1.16 - Math.abs(i) * 0.12),
    )
    context.quadraticCurveTo(
      x + i * radius * 0.05 + radius * 0.1,
      y - radius * 0.7,
      x + radius * 0.2,
      y - radius * 0.3,
    )
    context.fill()
  }

  // 果肉、陰影和斜斜的格紋
  context.save()
  context.fillStyle = '#EE8F14'
  context.beginPath()
  context.ellipse(x, y + radius * 0.34, radius * 0.56, radius * 0.72, 0, 0, TAU)
  context.fill()
  context.clip()
  context.fillStyle = '#CB6A08'
  context.beginPath()
  context.ellipse(x + radius * 0.5, y + radius * 0.6, radius * 0.42, radius * 0.9, 0, 0, TAU)
  context.fill()
  context.strokeStyle = '#A85205'
  context.lineWidth = radius * 0.035
  context.beginPath()
  for (let i = -8; i < 9; i++) {
    const middle = x + i * radius * 0.24
    context.moveTo(middle - radius, y - radius * 0.6)
    context.lineTo(middle + radius, y + radius * 1.4)
    context.moveTo(middle + radius, y - radius * 0.6)
    context.lineTo(middle - radius, y + radius * 1.4)
  }
  context.stroke()
  context.restore()
}

/**
 * 印在罐頭上的標籤
 *
 * @param {boolean} isBreak 工作是番茄，休息是鳳梨
 * @returns {HTMLCanvasElement}
 */
export const drawCanLabel = (isBreak) => {
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const context = canvas.getContext('2d')
  const label = isBreak ? LABELS.break : LABELS.work

  context.fillStyle = label.base
  context.fillRect(0, 0, WIDTH, HEIGHT)
  context.fillStyle = label.line
  context.fillRect(0, 30, WIDTH, 16)
  context.fillRect(0, 58, WIDTH, 6)
  context.fillRect(0, DIAL_TOP - 26, WIDTH, 14)
  context.fillStyle = '#FFF9EC'
  context.fillRect(0, DIAL_TOP, WIDTH, HEIGHT - DIAL_TOP)

  // 圖案重複三次，罐頭轉到哪裡都看得到名字
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  for (let i = 0; i < 3; i++) {
    const left = (i * WIDTH) / 3
    const middle = left + 726
    if (isBreak) drawPineapple(context, left + 226, 364, 158)
    else drawTomato(context, left + 226, 364, 158)

    context.font = `212px ${LABEL_FONT}, sans-serif`
    context.fillStyle = label.shade
    for (let depth = 12; depth > 0; depth--) {
      context.fillText(label.title, middle + depth, 348 + depth)
    }
    context.fillStyle = label.text
    context.fillText(label.title, middle, 348)
    context.font = `66px ${LABEL_FONT}, sans-serif`
    context.fillStyle = label.small
    context.fillText(label.top, middle, 164)
    context.fillText(label.bottom, middle, 552)
  }

  // 刻度，箭頭指到幾就是剩幾分鐘
  const dial = DIAL_RATIO * WIDTH
  context.fillStyle = label.dial
  for (let i = 0; i <= 25; i++) {
    const isLong = i % 5 === 0
    const width = isLong ? 14 : 8
    context.fillRect((i / 25) * dial - width / 2, DIAL_TOP, width, isLong ? 72 : 44)
  }
  context.font = `116px ${NUMBER_FONT}, sans-serif`
  const step = isBreak ? 1 : 5
  for (let minute = 0; minute <= label.minutes; minute += step) {
    context.fillText(minute, (minute / label.minutes) * dial, DIAL_TOP + 142)
  }
  // 0 剛好在接縫上，左右各畫一半
  context.fillText(0, WIDTH, DIAL_TOP + 142)
  context.font = `70px ${LABEL_FONT}, sans-serif`
  context.fillText('時間到', (WIDTH + dial) / 2, DIAL_TOP + 142)

  return canvas
}
