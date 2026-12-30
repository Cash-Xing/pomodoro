/**
 * 用一個數字算出 0 到 1 之間的固定亂數，同一個數字每次都得到一樣的結果
 *
 * @param {number} seed
 */
export const seededRandom = (seed) => {
  const value = Math.sin(seed * 127.1) * 43_758.5453
  return value - Math.floor(value)
}
