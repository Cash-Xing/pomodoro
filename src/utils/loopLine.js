const format = (point) => point.map((value) => value.toFixed(1)).join(' ')

// 從 from 往 to 走多少距離
const moveTowards = (from, to, distance) => {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1])
  return from.map((value, i) => value + ((to[i] - value) * distance) / length)
}

/**
 * 畫一圈番茄形狀的捷運路線，從上面的蒂頭出發，順時針繞回來
 * 轉彎都是 45 度，跟真的路線圖一樣
 *
 * @param {object} box 路線要畫在哪個範圍
 * @param {number} box.left
 * @param {number} box.top
 * @param {number} box.right
 * @param {number} box.bottom
 */
export const createLoopLine = ({ left, top, right, bottom }) => {
  const size = Math.min(right - left, bottom - top)
  const center = (left + right) / 2
  // 蒂頭凹進去的深度，中間有一段是平的，讓車停
  const dent = Math.max(16, size * 0.07)
  const platform = Math.max(26, size * 0.08)
  // 肩膀小一點，底部圓一點，才像番茄
  const shoulder = size * 0.25
  const hip = size * 0.36

  const start = [center, top + dent]
  const corners = [
    [center + platform, top + dent],
    [center + platform + dent, top],
    [right - shoulder, top],
    [right, top + shoulder],
    [right, bottom - hip],
    [right - hip, bottom],
    [left + hip, bottom],
    [left, bottom - hip],
    [left, top + shoulder],
    [left + shoulder, top],
    [center - platform - dent, top],
    [center - platform, top + dent],
  ]

  // 每個角都削成圓的
  const points = [start, ...corners, start]
  const turns = corners.map((corner, i) => {
    const [previous, next] = [points[i], points[i + 2]]
    const radius = Math.min(
      size * 0.12,
      ...[previous, next].map(
        (point) => Math.hypot(point[0] - corner[0], point[1] - corner[1]) * 0.48,
      ),
    )
    return [
      `L${format(moveTowards(corner, previous, radius))}`,
      `Q${format(corner)} ${format(moveTowards(corner, next, radius))}`,
    ].join('')
  })
  const path = `M${format(start)}${turns.join('')}L${format(start)}`

  // eslint-disable-next-line unicorn/prefer-https -- 這是 SVG 規定的名稱，不是網址，改了就畫不出來
  const element = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  element.setAttribute('d', path)
  const length = element.getTotalLength()

  /**
   * 路線上某個位置的座標和方向
   *
   * @param {number} progress 走了多少，0 到 1
   */
  const getPoint = (progress) => {
    const distance = progress * length
    const { x, y } = element.getPointAtLength(distance)
    const from = element.getPointAtLength(Math.max(0, distance - 2))
    const to = element.getPointAtLength(Math.min(length, distance + 2))
    return { x, y, angle: Math.atan2(to.y - from.y, to.x - from.x) }
  }

  return { path, length, getPoint }
}
