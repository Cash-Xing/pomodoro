// 下載過的字型，不用再下載一次
const loaded = new Map()

/**
 * 從 Google Fonts 下載字型
 * 中文字型很大，所以選到那個主題才下載，瀏覽器也只會拿畫面上用到的字
 *
 * 沒有網路時一樣會繼續，畫面會先用系統內建的字型
 *
 * @param {string} families 網址裡 family= 後面的部分
 */
export const loadFonts = (families) => {
  if (!loaded.has(families)) {
    loaded.set(
      families,
      new Promise((resolve) => {
        const link = document.createElement('link')
        link.rel = 'stylesheet'
        link.crossOrigin = 'anonymous'
        link.href = `https://fonts.googleapis.com/css2?family=${families}&display=swap`
        link.addEventListener('load', resolve)
        link.addEventListener('error', () => {
          // 下次選到這個主題時再試一次
          loaded.delete(families)
          link.remove()
          resolve()
        })
        document.head.append(link)
      }),
    )
  }
  return loaded.get(families)
}
