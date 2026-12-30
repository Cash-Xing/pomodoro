/**
 * 文字大約有幾個中文字寬，英文和數字算半個多一點
 * 事項長短不一定，用這個決定字要多大才放得下
 *
 * @param {string} text
 */
export const getTextWidth = (text) =>
  [...text].reduce((width, char) => width + (char < '\u2E80' ? 0.62 : 1), 0)

/**
 * 太長就切掉，後面加上刪節號。直的書寫不能用 CSS 限制行數，所以用字數來算
 *
 * @param {string} text
 * @param {number} maxWidth 最多幾個中文字寬
 */
export const cutText = (text, maxWidth) => {
  if (getTextWidth(text) <= maxWidth) return text

  const chars = [...text]
  while (getTextWidth(chars.join('')) > maxWidth) chars.pop()
  return `${chars.join('')}…`
}
