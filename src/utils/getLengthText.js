/**
 * 一輪有多長，例如 25 分鐘。開發模式不到一分鐘就用秒
 *
 * @param {number} seconds
 */
export const getLengthText = (seconds) =>
  seconds < 60 ? `${seconds} 秒` : `${Math.round(seconds / 60)} 分鐘`
