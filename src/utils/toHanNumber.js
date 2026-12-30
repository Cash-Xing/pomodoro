const DIGITS = '零一二三四五六七八九'

/**
 * 把數字換成國字，例如 25 是二十五。超過 99 就直接用數字
 *
 * @param {number} number
 */
export const toHanNumber = (number) => {
  if (number > 99) return String(number)
  if (number < 10) return DIGITS[number]

  const tens = Math.floor(number / 10)
  const ones = number % 10
  return `${tens > 1 ? DIGITS[tens] : ''}十${ones > 0 ? DIGITS[ones] : ''}`
}
