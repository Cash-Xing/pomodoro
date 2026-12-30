// 戳破洞會掉出來的東西
// 畫在 100 x 100 的格子裡，中心在 50 50，圓的部分半徑是 PRIZE_RADIUS
export const PRIZE_RADIUS = 38
// 離中心最遠的地方，番茄是蒂頭，糖果是包裝紙的尖角
export const TOMATO_REACH = 46
export const CANDY_REACH = 63

const BALL = 'M12 50A38 38 0 1 1 88 50A38 38 0 1 1 12 50Z'

// 工作掉番茄
export const TOMATO = [
  { color: '#E4311F', path: BALL },
  // 右下角的陰影
  { color: '#B51E13', path: 'M81 28A38 38 0 0 1 21.5 75.1A41 41 0 0 0 81 28Z' },
  // 反光
  {
    color: '#FFB3A3',
    path: 'M28.2 43.5A7.6 4.6 -40 1 1 39.8 33.7A7.6 4.6 -40 1 1 28.2 43.5Z',
  },
  // 蒂頭
  {
    color: '#2B8A3C',
    path: 'M50 4.8L55 22.5L77.6 20.8L58.1 30.1L67 46.8L50 34.8L33 46.8L41.9 30.1L22.4 20.8L45 22.5Z',
  },
]

// 休息掉糖果，三種顏色輪流
export const CANDIES = ['#19A9CE', '#FF5C8D', '#FF9A2E'].map((color) => [
  // 兩邊的包裝紙
  { color, path: 'M22 50L-8 26L1 50L-8 74ZM78 50L108 26L99 50L108 74Z' },
  { color, path: BALL },
  // 條紋
  {
    color: '#FFFFFF',
    path: 'M17.1 31A38 38 0 0 1 26.6 20.1L57.9 87.2A38 38 0 0 1 43.4 87.4ZM40.2 13.3A38 38 0 0 1 56.6 12.6L83.6 67.8A38 38 0 0 1 72.9 80.3Z',
  },
])
