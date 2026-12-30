import { Solar } from 'lunar-javascript'

// 套件給的是簡體字，把用到的字換成繁體，兩行的字一個對一個
const SIMPLIFIED =
  '坏馀龙腊马绘开发厕猎殓启钻坟门桥纳动种财进扫结网会亲丧斋仓盖订机车帐经络无挂产补渔鸡饰墙' +
  '涂养猪诸庙针谢货词讼学问雇佣医寿竖惊蛰习艺筑谷满断蚁归闰处宁东'
const TRADITIONAL =
  '壞餘龍臘馬繪開髮廁獵殮啟鑽墳門橋納動種財進掃結網會親喪齋倉蓋訂機車帳經絡無掛產補漁雞飾牆' +
  '塗養豬諸廟針謝貨詞訟學問僱傭醫壽豎驚蟄習藝築穀滿斷蟻歸閏處寧東'
const TRADITIONAL_CHARS = new Map([...SIMPLIFIED].map((char, i) => [char, [...TRADITIONAL][i]]))

const toTraditional = (text) =>
  [...text].map((char) => TRADITIONAL_CHARS.get(char) ?? char).join('')

// 喪葬的用語，還有「諸事不宜」這種不是在講一件事的，都不要列
const SKIPPED = /[殓葬坟柩丧碑服钻无]|寿木|破土|谢土|诸事|馀事/

const pickWords = (words) =>
  words.filter((word) => !SKIPPED.test(word)).map((word) => toTraditional(word))

// 台灣習慣用數字，冬月是十一月，臘月是十二月
const LUNAR_MONTHS = { 冬: '十一', 腊: '十二' }

const DAY = 24 * 60 * 60 * 1000

/**
 * 這一天的農民曆
 *
 * @param {Date} date
 */
export const getAlmanac = (date = new Date()) => {
  const year = date.getFullYear()
  const month = date.getMonth() + 1
  const day = date.getDate()
  const lunar = Solar.fromYmd(year, month, day).getLunar()
  const lunarMonth = lunar.getMonthInChinese()

  // 下一個節氣，剛好是今天的話就是 0 天
  const nextTerm = lunar.getNextJieQi()
  const termDate = nextTerm.getSolar()
  const termDays = Math.round(
    (new Date(termDate.getYear(), termDate.getMonth() - 1, termDate.getDay()) -
      new Date(year, month - 1, day)) /
      DAY,
  )

  return {
    year,
    // 民國幾年
    rocYear: year - 1911,
    month,
    // 31 天是大月
    isLongMonth: new Date(year, month, 0).getDate() === 31,
    day,
    weekday: '日一二三四五六'[date.getDay()],
    // 歲次和生肖
    ganzhi: toTraditional(lunar.getYearInGanZhi()),
    animal: toTraditional(lunar.getYearShengXiao()),
    lunarDate: `${LUNAR_MONTHS[lunarMonth] ?? toTraditional(lunarMonth)}月${toTraditional(lunar.getDayInChinese())}`,
    term: toTraditional(nextTerm.getName()),
    termDays,
    // 宜和忌
    good: pickWords(lunar.getDayYi()),
    bad: pickWords(lunar.getDayJi()),
    // 沖煞
    clash: toTraditional(lunar.getDayChongShengXiao()),
    direction: toTraditional(lunar.getDaySha()),
    // 十二個時辰的吉凶
    hours: lunar
      .getTimes()
      .slice(0, 12)
      .map((time) => ({ name: time.getZhi(), luck: time.getTianShenLuck() })),
  }
}
