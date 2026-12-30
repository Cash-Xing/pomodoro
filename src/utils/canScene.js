import {
  BoxGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  Path,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  RepeatWrapping,
  Scene,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three'
import { DIAL_RATIO, drawCanLabel, LABEL_FONT, NUMBER_FONT } from '@/utils/canLabel'

const TAU = Math.PI * 2
const CAN_HEIGHT = 2.3
const LABEL_HEIGHT = 1.884
const TOP = CAN_HEIGHT / 2
// 刻度轉完要轉幾度
const TURN = TAU * DIAL_RATIO

const createLathe = (points) =>
  new LatheGeometry(
    points.map(([x, y]) => new Vector2(x, y)),
    128,
  )

const LID_PROFILE = [
  [0, 0],
  [0.5, 0],
  [0.54, 0.022],
  [0.62, 0.022],
  [0.66, 0],
  [0.86, 0],
  [0.9, 0.03],
  [0.965, 0.03],
]
const CAN_PROFILE = [
  [0, -TOP + 0.05],
  [0.9, -TOP + 0.05],
  [0.95, -TOP],
  [1.03, -TOP],
  [1.045, -TOP + 0.05],
  [1.03, -TOP + 0.1],
  [0.99, -TOP + 0.13],
  [1, -TOP + 0.17],
  [1, TOP - 0.17],
  [0.99, TOP - 0.13],
  [1.03, TOP - 0.1],
  [1.045, TOP - 0.05],
  [1.03, TOP],
  [0.97, TOP],
  [0.96, TOP - 0.12],
  [0.955, TOP - 0.5],
]

/**
 * 3D 罐頭，當成發條計時器來轉
 *
 * @param {HTMLCanvasElement} canvas
 * @param {Function} onRender 畫好之後要做什麼，參數是層架前緣離畫布上緣幾 px
 */
export const createCanScene = (canvas, onRender) => {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true, canvas })
  renderer.toneMapping = NeutralToneMapping
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio))
  const scene = new Scene()
  const camera = new PerspectiveCamera(28, 1, 0.1, 60)

  // 攝影棚的燈，鐵罐和番茄會反光
  const studio = new Scene()
  studio.background = new Color(0.62, 0.6, 0.56)
  for (const [width, height, x, y, z, light] of [
    [4, 9, -7, 3, 4, 9],
    [1.4, 9, 7, 2, 4, 7],
    [10, 4, 0, 9, 1, 5],
    [12, 3, 0, -6, 4, 0.5],
  ]) {
    const panel = new Mesh(
      new PlaneGeometry(width, height),
      new MeshBasicMaterial({ color: new Color(light, light, light), side: DoubleSide }),
    )
    panel.position.set(x, y, z)
    panel.lookAt(0, 0, 0)
    studio.add(panel)
  }
  let environment
  const lightUp = () => {
    const generator = new PMREMGenerator(renderer)
    environment = generator.fromScene(studio, 0.035)
    generator.dispose()
    scene.environment = environment.texture
  }
  lightUp()
  const sun = new DirectionalLight('#FFF4E0', 1.5)
  sun.position.set(-3, 5, 6)
  scene.add(sun)

  const steel = new MeshStandardMaterial({
    color: '#D9DCDE',
    metalness: 1,
    roughness: 0.24,
    side: DoubleSide,
  })

  // 罐身和外面包的標籤紙
  const createCan = () => {
    const can = new Group()
    const paper = new Mesh(
      new CylinderGeometry(1.012, 1.012, LABEL_HEIGHT, 160, 1, true),
      new MeshPhysicalMaterial({ clearcoat: 0.35, clearcoatRoughness: 0.3, roughness: 0.42 }),
    )
    can.add(new Mesh(createLathe(CAN_PROFILE), steel), paper)
    return { can, paper }
  }

  // 罐子底下的影子
  const createShadow = (size) => {
    const shade = document.createElement('canvas')
    shade.width = 128
    shade.height = 128
    const context = shade.getContext('2d')
    const gradient = context.createRadialGradient(64, 64, 18, 64, 64, 64)
    gradient.addColorStop(0, 'rgb(60 20 0 / 0.62)')
    gradient.addColorStop(0.55, 'rgb(60 20 0 / 0.28)')
    gradient.addColorStop(1, 'rgb(60 20 0 / 0)')
    context.fillStyle = gradient
    context.fillRect(0, 0, 128, 128)
    const shadow = new Mesh(
      new PlaneGeometry(size, size),
      new MeshBasicMaterial({
        depthWrite: false,
        map: new CanvasTexture(shade),
        transparent: true,
      }),
    )
    shadow.rotation.x = -Math.PI / 2
    shadow.position.y = -TOP + 0.004
    return shadow
  }

  const { can, paper } = createCan()
  scene.add(can, createShadow(3.5))

  // 罐蓋和拉環，鉸鏈在後面
  const lid = new Group()
  lid.rotation.order = 'YXZ'
  const lidTop = new Mesh(createLathe(LID_PROFILE), steel)
  lidTop.position.z = 0.95
  const ring = new Mesh(new TorusGeometry(0.2, 0.034, 14, 48), steel)
  ring.rotation.x = -Math.PI / 2 + 0.12
  ring.scale.y = 1.3
  ring.position.set(0, 0.075, 1.22)
  const pin = new Mesh(new CylinderGeometry(0.075, 0.09, 0.06, 24), steel)
  pin.position.set(0, 0.04, 1.56)
  lid.add(lidTop, ring, pin)
  can.add(lid)

  // 罐頭裡面的醬
  const sauce = new Mesh(
    new CircleGeometry(0.955, 64),
    new MeshPhysicalMaterial({ clearcoat: 1, roughness: 0.15 }),
  )
  sauce.rotation.x = -Math.PI / 2
  sauce.position.y = TOP - 0.3
  can.add(sauce)

  // 層架，後面放已經完成的罐頭
  const shelf = new Mesh(
    new BoxGeometry(30, 0.16, 7),
    new MeshStandardMaterial({ roughness: 0.55 }),
  )
  shelf.position.set(0, -TOP - 0.08, -1.9)
  scene.add(shelf)
  const doneCans = [
    [-2.75, -2.3],
    [2.75, -2.3],
    [-5.3, -3.1],
    [5.3, -3.1],
  ].map(([x, z]) => {
    const group = new Group()
    const done = createCan()
    const cover = lidTop.clone()
    cover.position.set(0, TOP - 0.06, 0)
    done.can.add(cover)
    // 轉到有名字的那一面
    done.can.rotation.y = -(726 / 3072) * TAU - x * 0.05
    done.paper.material.color.set('#D8CBBB')
    group.add(done.can, createShadow(3.3))
    group.position.set(x, 0, z)
    scene.add(group)
    return { group, paper: done.paper }
  })

  // 鳳梨片，外圈有小波浪，中間有洞
  const pineappleShape = new Shape(
    Array.from({ length: 96 }, (_, i) => {
      const angle = (i / 96) * TAU
      const radius = 0.28 + Math.abs(Math.sin(angle * 6)) * 0.035
      return new Vector2(Math.cos(angle) * radius, Math.sin(angle) * radius)
    }),
  )
  pineappleShape.holes.push(new Path().absarc(0, 0, 0.1, 0, TAU, true))
  const pineappleGeometry = new ExtrudeGeometry(pineappleShape, {
    bevelSegments: 3,
    bevelSize: 0.025,
    bevelThickness: 0.03,
    depth: 0.07,
  }).center()

  // 開罐時飛出來的番茄，休息時是鳳梨片
  const createFruit = () => {
    const fruit = new Group()
    const tomato = new Group()
    const skin = new Mesh(
      new SphereGeometry(0.27, 32, 24),
      new MeshPhysicalMaterial({
        clearcoat: 1,
        clearcoatRoughness: 0.12,
        color: '#DE2B1B',
        roughness: 0.28,
      }),
    )
    skin.scale.y = 0.84
    const star = new Shape(
      Array.from({ length: 10 }, (_, i) => {
        const angle = (i / 10) * TAU
        const radius = i % 2 === 0 ? 0.2 : 0.05
        return new Vector2(Math.cos(angle) * radius, Math.sin(angle) * radius)
      }),
    )
    const leaf = new Mesh(
      new ShapeGeometry(star),
      new MeshStandardMaterial({ color: '#2C8A3E', roughness: 0.7, side: DoubleSide }),
    )
    leaf.rotation.x = -Math.PI / 2
    leaf.position.y = 0.232
    tomato.add(skin, leaf)
    const pineapple = new Mesh(
      pineappleGeometry,
      new MeshPhysicalMaterial({ clearcoat: 0.8, color: '#F8C22E', roughness: 0.35 }),
    )
    fruit.add(tomato, pineapple)
    fruit.visible = false
    scene.add(fruit)
    return { fruit, pineapple, speed: new Vector3(), spin: new Vector2(), tomato }
  }
  const fruits = Array.from({ length: 12 }, createFruit)

  // 標籤
  const labels = {}
  const updateLabels = () => {
    for (const [name, isBreak] of [
      ['work', false],
      ['break', true],
    ]) {
      labels[name]?.dispose()
      const texture = new CanvasTexture(drawCanLabel(isBreak))
      texture.colorSpace = SRGBColorSpace
      texture.wrapS = RepeatWrapping
      texture.anisotropy = renderer.capabilities.getMaxAnisotropy()
      labels[name] = texture
    }
    applyLabels()
  }
  let isBreakCan = false
  const applyLabels = () => {
    paper.material.map = isBreakCan ? labels.break : labels.work
    paper.material.needsUpdate = true
    for (const done of doneCans) {
      done.paper.material.map = labels.work
      done.paper.material.needsUpdate = true
    }
  }
  updateLabels()

  // 罐頭離層架多高、掉下來的速度
  let height = 0
  let speed = 0
  let angle = 0
  let drawnAngle = 0
  let opened = 0
  let isOpening = false

  // 開罐時鏡頭往後退，蓋子和番茄才不會被切掉
  const aim = () => {
    const back = 1 - (1 - opened) ** 2
    const distance = 8.7 * Math.max(1, 0.8 / camera.aspect) * (1 + 0.36 * back)
    camera.position.set(0, 1.75 + 0.5 * back, distance)
    camera.lookAt(0, -0.44 + 0.68 * back, 0)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }

  const render = () => {
    can.rotation.y = angle
    can.position.y = height
    // 開罐時鉸鏈永遠在後面，不跟著罐身轉
    lid.rotation.x = -1.95 * (1 - (1 - opened) ** 3)
    lid.rotation.y = -angle
    lid.position.set(Math.sin(-angle) * -0.95, TOP - 0.06, Math.cos(-angle) * -0.95)
    renderer.render(scene, camera)
    drawnAngle = angle

    const edge = new Vector3(0, -TOP - 0.1, 1.6).project(camera)
    onRender(((1 - edge.y) / 2) * canvas.clientHeight)
  }

  const resize = () => {
    const { clientHeight, clientWidth, offsetTop } = canvas
    renderer.setSize(clientWidth, clientHeight, false)
    // 畫布往上多延伸了一段，開罐時蓋子才不會被切掉。平常構圖不算那一段
    const height = clientHeight + offsetTop
    camera.aspect = clientWidth / height
    camera.setViewOffset(clientWidth, height, 0, offsetTop, clientWidth, clientHeight)
    aim()
    render()
  }

  const setDark = (isDark) => {
    scene.environmentIntensity = isDark ? 0.4 : 0.72
    sun.intensity = isDark ? 0.8 : 1.5
    shelf.material.color.set(isDark ? '#7A5A3C' : '#FFFDF7')
  }

  /**
   * 換一個新的罐頭
   *
   * @param {object} options
   * @param {boolean} options.isBreak
   * @param {number} options.doneCount 完成了幾個，後面最多放四罐
   * @param {number} options.progress 這一輪過了多少，0 到 1
   * @param {boolean} options.isDropping 從上面掉下來
   */
  const reset = ({ isBreak, doneCount, progress, isDropping }) => {
    isBreakCan = isBreak
    applyLabels()
    sauce.material.color.set(isBreak ? '#F2B531' : '#A3170E')
    for (const [i, { group }] of doneCans.entries()) group.visible = i < doneCount
    for (const { fruit } of fruits) fruit.visible = false
    isOpening = false
    opened = 0
    height = isDropping ? 3.6 : 0
    speed = 0
    angle = -TURN * (1 - progress)
    aim()
    render()
  }

  /**
   * 打開罐頭
   *
   * @param {boolean} isInstant 不播動畫
   */
  const open = (isInstant) => {
    isOpening = true
    if (isInstant) {
      opened = 1
      aim()
      render()
      return
    }
    for (const [i, { fruit, pineapple, speed: velocity, spin, tomato }] of fruits.entries()) {
      const direction = (i / fruits.length) * TAU
      const x = Math.cos(direction)
      const z = Math.sin(direction)
      tomato.visible = !isBreakCan
      pineapple.visible = isBreakCan
      fruit.position.set(x * 0.4, TOP - 0.2 - (i % 3) * 0.25, z * 0.35)
      velocity.set(x * 1.9, 4.9 + (i % 4) * 0.5, z * 1.2 + 0.9)
      spin.set(3 + i, 5 - i)
      fruit.visible = true
    }
  }

  /**
   * @param {number} duration 距離上一格幾秒，0 是直接到定位
   * @param {number} progress 這一輪過了多少，0 到 1
   */
  const update = (duration, progress) => {
    const target = -TURN * (1 - progress)
    angle += (target - angle) * (duration > 0 ? Math.min(1, duration * 9) : 1)
    let isMoving = Math.abs(angle - drawnAngle) > 0.002

    if (height > 0 || speed !== 0) {
      isMoving = true
      speed -= 26 * duration
      height += speed * duration
      if (height <= 0) {
        height = 0
        // 落地時彈一下
        speed = speed < -2 ? -speed * 0.28 : 0
      }
    }
    if (isOpening && opened < 1) {
      isMoving = true
      opened = Math.min(1, opened + duration * 3)
      aim()
    }
    for (const { fruit, speed: velocity, spin } of fruits) {
      if (!fruit.visible) continue
      isMoving = true
      velocity.y -= 11 * duration
      fruit.position.addScaledVector(velocity, duration)
      fruit.rotation.x += spin.x * duration
      fruit.rotation.z += spin.y * duration
      if (fruit.position.y < -5) fruit.visible = false
    }

    // 平常轉得很慢，有變才需要重畫，比較省電
    if (isMoving || duration === 0) render()
  }

  // 手機切到背景太久，瀏覽器會收回 WebGL，回來之後要重新打光再畫一次
  canvas.addEventListener('webglcontextrestored', () => {
    lightUp()
    render()
  })

  let isDisposed = false

  // 標籤是畫成一張圖，不會自己換字型，所以下載好之後要再畫一次
  const applyFonts = async () => {
    try {
      await Promise.all([
        document.fonts.load(`66px ${LABEL_FONT}`, '番茄鐘休息鳳梨罐頭專心工作淨重 25 分鐘時間到'),
        document.fonts.load(`116px ${NUMBER_FONT}`, '0123456789'),
      ])
    } catch {
      // 沒有網路就用內建的字型
      return
    }
    if (isDisposed) return
    updateLabels()
    render()
  }

  const dispose = () => {
    isDisposed = true
    scene.traverse(({ geometry, material }) => {
      geometry?.dispose()
      material?.map?.dispose()
      material?.dispose()
    })
    for (const label of Object.values(labels)) label.dispose()
    environment.dispose()
    renderer.dispose()
    // 瀏覽器同時能用的 WebGL 有限，換主題時要還回去
    renderer.forceContextLoss()
  }

  return { applyFonts, dispose, open, reset, resize, setDark, update }
}
