const TAU = Math.PI * 2
// 第一圈的半徑和每一圈的間隔，畫在 600 x 600 的格子裡
const INNER_RADIUS = 74
const RING_GAP = 32
const PETALS = 5
const RINGS = 5
/** 一共幾道，一道燒一分鐘 */
export const LANES = PETALS * RINGS

// 第幾圈、哪個角度的位置。越外圈越像花瓣，切開的番茄也是五瓣
const getPosition = (ring, angle) => {
  const petal = 1 + (0.02 + ring * 0.018) * Math.cos(PETALS * (angle + Math.PI / 2))
  const radius = (INNER_RADIUS + RING_GAP * ring) * petal
  return [300 + Math.cos(angle) * radius, 300 + Math.sin(angle) * radius]
}

/**
 * 香粉排成的迴紋，五瓣，每瓣來回五道
 *
 * path      SVG 的 path
 * length    總長度
 * getLength 燒了幾道時，長度是多少
 * getPoint  長度是多少的時候，火在哪裡
 */
export const createIncensePath = () => {
  const lanes = []
  let last = null

  for (let petal = 0; petal < PETALS; petal++) {
    const middle = -Math.PI / 2 + (petal * TAU) / PETALS
    // 一瓣從外往內，下一瓣從內往外，才能連成一條
    const rings = petal % 2 === 0 ? [4, 3, 2, 1, 0] : [0, 1, 2, 3, 4]

    for (const [i, ring] of rings.entries()) {
      const points = []
      const direction = i % 2 === 0 ? 1 : -1
      const half = TAU / 10 - RING_GAP / (INNER_RADIUS + RING_GAP * ring)
      const start = middle - direction * half

      if (last && i > 0) {
        // 同一瓣裡面轉彎，走半圓
        for (let step = 1; step < 12; step++) {
          const turn = (step / 12) * Math.PI
          const middleRing = (last.ring + ring) / 2 + ((last.ring - ring) / 2) * Math.cos(turn)
          const bulge =
            (direction * (RING_GAP / 2) * Math.sin(turn)) / (INNER_RADIUS + RING_GAP * middleRing)
          points.push(
            getPosition(middleRing, last.angle + (start - last.angle) * (step / 12) - bulge),
          )
        }
      } else if (last) {
        // 接到下一瓣
        for (let step = 1; step < 14; step++) {
          points.push(getPosition(ring, last.angle + (start - last.angle) * (step / 14)))
        }
      }

      const count = 10 + ring * 5
      for (let step = 0; step <= count; step++) {
        points.push(getPosition(ring, start + direction * 2 * half * (step / count)))
      }
      last = { ring, angle: start + direction * 2 * half }
      lanes.push(points)
    }
  }

  // 每個點離起點多遠，還有每一道結束的地方
  const points = lanes.flat()
  const lengths = [0]
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i]
    const [lastX, lastY] = points[i - 1]
    lengths.push(lengths[i - 1] + Math.hypot(x - lastX, y - lastY))
  }
  const ends = [0]
  let index = -1
  for (const lane of lanes) {
    index += lane.length
    ends.push(lengths[index])
  }

  const getLength = (lane) => {
    const i = Math.min(LANES - 1, Math.floor(lane))
    return ends[i] + (ends[i + 1] - ends[i]) * Math.min(1, lane - i)
  }

  const getPoint = (length) => {
    const i = Math.max(
      1,
      lengths.findIndex((value) => value >= length),
    )
    const amount = (length - lengths[i - 1]) / (lengths[i] - lengths[i - 1])
    return {
      x: points[i - 1][0] + (points[i][0] - points[i - 1][0]) * amount,
      y: points[i - 1][1] + (points[i][1] - points[i - 1][1]) * amount,
    }
  }

  return {
    path: `M${points.map((point) => point.map((value) => value.toFixed(1)).join(' ')).join('L')}`,
    length: ends[LANES],
    getLength,
    getPoint,
  }
}
