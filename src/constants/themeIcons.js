// 主題選單上的小圖，畫在 48 x 48 的格子裡
// 有 width 的是線條，沒有的是填滿的形狀

const circle = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`

export const THEME_ICONS = {
  // 紙板上的洞，有一個戳破了
  poke: [
    {
      color: '#C98F00',
      path: 'M9 11h30a4 4 0 0 1 4 4v20a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V15a4 4 0 0 1 4-4Z',
    },
    {
      color: '#FFDC45',
      path: 'M9 9h30a4 4 0 0 1 4 4v20a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V13a4 4 0 0 1 4-4Z',
    },
    { color: '#0E7FA3', path: circle(13.5, 17, 4.6) },
    { color: '#D81E5B', path: circle(24, 17, 4.6) + circle(34.5, 29, 4.6) },
    { color: '#1E7E45', path: circle(34.5, 17, 4.6) },
    { color: '#C44E00', path: circle(13.5, 29, 4.6) },
    {
      color: '#4B0B24',
      path: 'M24 23.6l1.9 2.2 3-.4-.5 2.9 1.7 2.3-2.9 1-.7 2.8-2.6-1.4-2.8 1-.4-3-2.6-1.6 1.9-2.2-.5-2.8 2.9.2Z',
    },
  ],
  // 走路的小綠人
  walk: [
    {
      color: '#0B1210',
      path: 'M12 4h24a5 5 0 0 1 5 5v30a5 5 0 0 1-5 5H12a5 5 0 0 1-5-5V9a5 5 0 0 1 5-5Z',
    },
    { color: '#3DF08C', path: circle(26, 12.4, 4.2) },
    { color: '#3DF08C', width: 5, path: 'M24.6 20L23 28.4' },
    {
      color: '#3DF08C',
      width: 3.4,
      path: 'M23 28.6L28.4 33L30 39.6M23 28.6L20.4 34.4L14.6 38.6M24.8 19.8L30 24.4L34 23.4M24 19.8L17.8 22.4L15.8 28',
    },
  ],
  // 電鍋
  cook: [
    {
      color: '#1E1A1B',
      path: 'M3.6 25h40.8v5a2 2 0 0 1-2 2H5.6a2 2 0 0 1-2-2ZM12 40h6v3h-6ZM30 40h6v3h-6Z',
    },
    { color: '#C9241A', path: 'M8 21h32l-1 18a3 3 0 0 1-3 2.6H12A3 3 0 0 1 9 39Z' },
    { color: '#DDE3E6', path: 'M7 21.5C7 13.6 14.6 9.6 24 9.6S41 13.6 41 21.5Z' },
    { color: '#2E8B3D', path: circle(24, 7.6, 2.8) },
    { color: '#FFF6E8', path: 'M17 28h14v9H17Z' },
    { color: '#2A2224', path: 'M22 29.6h4v5.8h-4Z' },
  ],
  // 排成迴紋的香粉，紅點是火頭
  incense: [
    { color: '#8FB5A3', path: circle(24, 24, 20) },
    { color: '#D9D2D4', path: circle(24, 24, 17) },
    {
      color: '#6A3F27',
      width: 3,
      path: 'M24 11.4A12.6 12.6 0 1 1 11.4 24M16.6 24A7.4 7.4 0 1 0 24 16.6',
    },
    { color: '#FF5B27', path: circle(11.4, 24, 3) },
  ],
  // 珍珠奶茶
  tea: [
    { color: '#D81B60', width: 4.6, path: 'M31.4 3.4L25.6 32' },
    { color: '#FFFFFF', path: 'M9.6 11h28.8L35 43.6H13Z' },
    { color: '#DDA06A', path: 'M11.6 19h24.8L34 41.4H14Z' },
    {
      color: '#2A1512',
      path:
        circle(17.4, 38, 2.9) +
        circle(24, 38.2, 2.9) +
        circle(30.6, 38, 2.9) +
        circle(20.6, 32.8, 2.9) +
        circle(27.4, 32.8, 2.9),
    },
  ],
  // 國字格子和鉛筆
  book: [
    { color: '#FFFFFF', path: 'M7 7h34v34H7Z' },
    {
      color: '#8DB9F2',
      width: 1.6,
      path: 'M24 7v4m0 4v4m0 4v4m0 4v4m0 4v4M7 24h4m4 0h4m4 0h4m4 0h4m4 0h4M8 8h32v32H8Z',
    },
    { color: '#2B2B33', width: 3.4, path: 'M14 15.4H33M23.6 15.4V34' },
    { color: '#F2A81D', path: 'M29.6 27.8L42.4 40.6L37.6 45.4L24.8 32.6Z' },
    { color: '#F3D3A2', path: 'M22.6 25.6L29.6 27.8L24.8 32.6Z' },
  ],
  // 番茄罐頭
  can: [
    {
      color: '#8E979C',
      path: 'M10 9.4C10 6.6 16.4 5 24 5s14 1.6 14 4.4v29.2c0 2.8-6.4 4.4-14 4.4s-14-1.6-14-4.4Z',
    },
    {
      color: '#E7ECEE',
      path: 'M24 13C16.4 13 11 11.4 11 9.4S16.4 5.8 24 5.8s13 1.6 13 3.6S31.6 13 24 13Z',
    },
    {
      color: '#D3241A',
      path: 'M10 13.4c2.4 1.8 7.8 2.8 14 2.8s11.6-1 14-2.8V35c-2.4 1.8-7.8 2.8-14 2.8S12.4 36.8 10 35Z',
    },
    { color: '#FFC93A', path: circle(24, 26.4, 7.2) },
    { color: '#E2321F', path: circle(24, 27, 5) },
    { color: '#1F7A3A', path: 'M24 20.4l1 2.2 3-.2-2.4 1.8.6 2-2.2-1.2-2.2 1.2.6-2-2.4-1.8 3 .2Z' },
  ],
  // 農民曆的一頁，右下角掀起來
  almanac: [
    { color: '#D9C9A4', path: 'M9 8h30v35H9Z' },
    { color: '#FFFDF5', path: 'M9 8h30v25l-8 8H9Z' },
    { color: '#EFE3C4', path: 'M39 33h-6a2 2 0 0 0-2 2v6Z' },
    { color: '#0F5145', path: 'M7 5h34v7H7Z' },
    { color: '#0B6048', path: circle(24, 24, 7.6) },
    { color: '#FFFDF5', width: 2, path: 'M20.6 21.4H27.4M24 21.4V28M21 28H27' },
    { color: '#0B6048', width: 2, path: 'M13 17v18M35 17v11M18 36.4H28' },
  ],
  // 卡式錄音帶
  tape: [
    {
      color: '#25211F',
      path: 'M7 11h34a3 3 0 0 1 3 3v21a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V14a3 3 0 0 1 3-3Z',
    },
    {
      color: '#FFF7E8',
      path: 'M9 14h30a1.6 1.6 0 0 1 1.6 1.6V29a1.6 1.6 0 0 1-1.6 1.6H9A1.6 1.6 0 0 1 7.4 29V15.6A1.6 1.6 0 0 1 9 14Z',
    },
    { color: '#E8402C', path: 'M7.4 24.6h33.2v2H7.4Z' },
    { color: '#FFB52E', path: 'M7.4 26.6h33.2v2H7.4Z' },
    { color: '#25211F', path: 'M16 18h16a4.6 4.6 0 0 1 0 9.2H16A4.6 4.6 0 0 1 16 18Z' },
    { color: '#FFFFFF', path: circle(16.4, 22.6, 2.8) + circle(31.6, 22.6, 2.8) },
    { color: '#4A4340', path: 'M14 38l2-5h16l2 5Z' },
  ],
  // 捷運路線圖
  metro: [
    { color: '#C9CED1', width: 3.4, path: 'M4 13H20L31 24V44' },
    { color: '#D7263D', width: 5, path: 'M4 34H14L30 14H44' },
    { color: '#FFFFFF', path: circle(9, 34, 3.4) + circle(22, 24, 5) + circle(37, 14, 3.4) },
    {
      color: '#16191D',
      width: 1.8,
      path: circle(9, 34, 3.4) + circle(22, 24, 5) + circle(37, 14, 3.4),
    },
  ],
}
