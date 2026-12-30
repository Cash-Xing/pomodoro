const toRgb = (hex) => [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16))

/**
 * 混合兩個顏色
 *
 * @param {string} color 格式是 #RRGGBB
 * @param {string} base 格式是 #RRGGBB
 * @param {number} amount color 佔多少，0 到 1
 */
export const mixColors = (color, base, amount) => {
  const from = toRgb(base)
  const mixed = toRgb(color).map((value, i) => Math.round(value * amount + from[i] * (1 - amount)))
  return `#${mixed.map((value) => value.toString(16).padStart(2, '0')).join('')}`
}
