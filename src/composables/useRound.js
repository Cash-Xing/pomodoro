import { usePreferredReducedMotion, useRafFn, useTimeoutFn } from '@vueuse/core'
import { computed, nextTick, onActivated, onDeactivated, ref, shallowRef, watch } from 'vue'

/**
 * 十個主題的畫面都收一樣的資料，首頁才能直接替換
 */
export const roundProps = {
  // 剩餘秒數
  timeLeft: { type: Number, required: true },
  // 這一輪總共幾秒
  total: { type: Number, required: true },
  // 目前事項
  task: { type: String, required: true },
  // 接下來的事項
  nextTasks: { type: Array, required: true },
  // 已完成的事項
  doneTasks: { type: Array, required: true },
  isBreak: Boolean,
  paused: Boolean,
  // 沒有在倒數，也不是暫停
  stopped: Boolean,
}

// 動得慢的畫面用這個就夠順了，一輪有 25 分鐘，少畫一半比較省電
// 大部分的螢幕一秒更新 60 次，設 40 剛好會每兩次畫一次
export const SLOW_FPS = 40

/**
 * 十個主題共用的倒數狀態
 *
 * 一輪結束時，首頁會馬上換成下一輪的資料，但是畫面要先停在結束的那一輪，把動畫播完。
 * 所以元件要用這裡回傳的 round 來畫，不要直接用 props
 *
 * @param {object} props roundProps
 * @param {object} options
 * @param {number} options.endTime 結束的動畫最多播幾毫秒
 * @param {number} options.settleTime 暫停、換成新的一輪之後再多跑幾毫秒，讓會動的東西慢慢停下來
 * @param {number} options.fpsLimit 每秒最多畫幾格，沒有寫就是螢幕能畫幾格就畫幾格
 * @param {Function} options.onFrame 每一格要畫什麼，參數是距離上一格幾秒。動畫沒有在跑時，時間變了也會呼叫一次
 * @param {Function} options.onEnd 一輪結束，要開始播結束的動畫，參數是可以播幾毫秒
 * @param {Function} options.onReset 換成新的一輪，畫面要重新開始
 */
export const useRound = (
  props,
  { endTime = 2000, settleTime = 0, fpsLimit = null, onFrame, onEnd, onReset } = {},
) => {
  const reducedMotion = usePreferredReducedMotion()
  // 使用者在系統裡設定要減少動態效果
  const isStatic = computed(() => reducedMotion.value === 'reduce')
  const isCounting = computed(() => !props.paused && !props.stopped)

  // 剛結束的那一輪
  const ended = shallowRef(null)
  // 目前畫面上的那一輪
  const round = computed(() => ended.value ?? props)

  // 切到其他頁面時倒數還在跑，但是看不到就不用畫
  const isActive = ref(true)
  onActivated(() => {
    isActive.value = true
  })
  onDeactivated(() => {
    isActive.value = false
    ended.value = null
  })

  // 今天第幾輪，休息算在剛做完的那一輪
  const roundNumber = computed(() =>
    Math.max(1, round.value.doneTasks.length + (round.value.isBreak ? 0 : 1)),
  )

  const secondsLeft = computed(() => (ended.value ? 0 : props.timeLeft))
  const minutes = computed(() => Math.floor(secondsLeft.value / 60))
  const seconds = computed(() => (secondsLeft.value % 60).toString().padStart(2, '0'))
  const clock = computed(() => `${minutes.value.toString().padStart(2, '0')}:${seconds.value}`)
  const timeLabel = computed(() => `剩餘 ${minutes.value} 分 ${seconds.value} 秒`)

  // 剩餘秒數一秒才變一次，中間用經過的時間補上，畫面才會順順地動
  let passed = 0
  const getLeft = () => (ended.value ? 0 : Math.max(0, props.timeLeft - passed))
  // 這一輪過了多少，0 到 1
  const getProgress = () => Math.min(1, Math.max(0, 1 - getLeft() / round.value.total))
  // 這一輪平均分成幾份，現在過了幾份
  // 改短一輪的時間之後，存在瀏覽器的剩餘時間可能比一輪還長，這時候算 0 份
  const getPassedCount = (parts) => {
    const { total } = round.value
    return Math.max(0, Math.floor(((total - secondsLeft.value) * parts) / total))
  }

  const { isPending: isSettling, start: settle } = useTimeoutFn(() => {}, settleTime, {
    immediate: settleTime > 0,
  })
  const settleDown = () => {
    if (settleTime > 0) settle()
  }
  watch(isCounting, settleDown)

  const isRunning = computed(
    () =>
      Boolean(onFrame) &&
      isActive.value &&
      !isStatic.value &&
      (isCounting.value || isSettling.value || ended.value !== null),
  )

  const { pause, resume } = useRafFn(
    ({ delta }) => {
      // 切到別的分頁再回來時，中間的時間不用補
      const duration = Math.min(0.1, delta / 1000)
      if (isCounting.value) passed = Math.min(1, passed + duration)
      onFrame?.(duration)
    },
    { fpsLimit, immediate: false },
  )
  watch(isRunning, (running) => (running ? resume() : pause()), { immediate: true })

  // 停下來之後再畫一次，暫停的樣子才會出現
  watch(
    [isRunning, () => props.paused],
    () => {
      if (!isRunning.value) onFrame?.(0)
    },
    { flush: 'post' },
  )

  watch(
    [() => round.value.isBreak, secondsLeft, () => ended.value !== null],
    ([isBreak, left, isEnded], [wasBreak, oldLeft, wasEnded]) => {
      passed = 0
      if (isBreak !== wasBreak || (wasEnded && !isEnded) || left > oldLeft) {
        onReset?.()
        // 全部完成時沒有在倒數，新的罐頭、珍珠還是要掉到定位
        settleDown()
      }
      if (!isRunning.value) onFrame?.(0)
    },
    { flush: 'post' },
  )

  // 開發模式一輪只有幾秒，結束的動畫也跟著縮短
  const endDuration = computed(() => Math.min(endTime, props.total * 400))
  const { start: startEndTimer } = useTimeoutFn(
    () => {
      ended.value = null
    },
    endDuration,
    { immediate: false },
  )

  /**
   * 結束這一輪
   * 要在切換工作和休息之前呼叫，才知道剛結束的是哪一輪
   */
  const finishRound = async () => {
    if (!isActive.value) return
    ended.value = { ...props }

    await nextTick()
    startEndTimer()
    onEnd?.(endDuration.value)
  }

  return {
    clock,
    ended,
    finishRound,
    getLeft,
    getPassedCount,
    getProgress,
    isActive,
    isCounting,
    isStatic,
    minutes,
    round,
    roundNumber,
    seconds,
    secondsLeft,
    timeLabel,
  }
}
