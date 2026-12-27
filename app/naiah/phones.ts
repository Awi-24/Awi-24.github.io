import * as THREE from "three"
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js"

// Cena 3D do celular. Unidades: a altura visível vai de -1 a 1; `hw` é metade da largura visível.
const H = 1.5
const W = H * 0.462
const DEPTH = 0.052
const BEVEL = 0.014
const RADIUS = W * 0.13
const LAST = 5

type Rect = [x0: number, y0: number, x1: number, y1: number]
/** Tela de cada trecho e o cartão dela (em fração da imagem) que salta para fora. */
const SCREENS: { src: string; card?: Rect }[] = [
  { src: "/naiah/home.mp4", card: [0.058, 0.53, 0.942, 0.762] },
  { src: "/naiah/swamp.webp", card: [0.058, 0.18, 0.942, 0.632] },
  { src: "/naiah/supernova.webp", card: [0.058, 0.569, 0.942, 0.8] },
  { src: "/naiah/pink.webp", card: [0.058, 0.18, 0.942, 0.514] },
]

type Pose = { x: number; y: number; z: number; rx: number; ry: number; rz: number; s: number }
const T = Math.PI * 2
/** `x` em fração de hw. Cada troca dá uma volta, e a tela muda enquanto o aparelho está de costas. */
const WIDE: Pose[] = [
  { x: 0.5, y: 0, z: 0, rx: 0.12, ry: -0.5, rz: 0.06, s: 1 },
  { x: -0.5, y: 0, z: 0, rx: 0.08, ry: T + 0.52, rz: -0.07, s: 1.04 },
  { x: 0, y: 0.03, z: 0.1, rx: 0.2, ry: 2 * T - 0.12, rz: 0, s: 1.06 },
  { x: 0.48, y: -0.04, z: 0.1, rx: -0.1, ry: 3 * T - 0.42, rz: -0.24, s: 1.08 },
  { x: -0.62, y: -0.3, z: 0.2, rx: 0.16, ry: 3.5 * T + 0.5, rz: 0.16, s: 1.32 },
  { x: -0.34, y: -0.28, z: 0, rx: 0.06, ry: 4 * T + 0.62, rz: 0, s: 0.74 },
]
// No celular, `s` = 1 preenche o espaço entre o cabeçalho e o texto, e `y` parte do centro dele (ver frame()).
const HEAD_PX = 60
const TEXT_PX = 268
const TALL: Pose[] = [
  { x: 0.1, y: 0, z: 0, rx: 0.12, ry: -0.42, rz: 0.06, s: 1 },
  { x: -0.12, y: 0, z: 0, rx: 0.08, ry: T + 0.42, rz: -0.07, s: 1 },
  { x: 0, y: 0, z: 0, rx: 0.16, ry: 2 * T - 0.12, rz: 0, s: 1 },
  { x: 0.08, y: 0, z: 0, rx: -0.08, ry: 3 * T - 0.38, rz: -0.16, s: 0.95 },
  { x: 0.04, y: 0, z: 0, rx: 0.14, ry: 3.5 * T + 0.5, rz: 0.16, s: 0.95 },
  { x: -0.45, y: -0.03, z: 0, rx: 0.06, ry: 4 * T + 0.6, rz: 0, s: 0.72 },
]

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const smooth = (v: number) => { const t = clamp01(v); return t * t * t * (t * (t * 6 - 15) + 10) }
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

function roundRect(w: number, h: number, r: number) {
  const s = new THREE.Shape()
  const x = w / 2, y = h / 2
  s.moveTo(-x + r, -y)
  s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false)
  s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2, false)
  s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false)
  s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false)
  return s
}

/** Placa arredondada com um recorte `rect` da textura. */
function panel(w: number, h: number, r: number, [x0, y0, x1, y1]: Rect = [0, 0, 1, 1]) {
  const g = new THREE.ShapeGeometry(roundRect(w, h, r), 16)
  const p = g.attributes.position!
  const uv = new Float32Array(p.count * 2)
  for (let i = 0; i < p.count; i++) {
    uv[i * 2] = lerp(x0, x1, p.getX(i) / w + 0.5)
    uv[i * 2 + 1] = 1 - lerp(y1, y0, p.getY(i) / h + 0.5)
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2))
  return g
}

function slab(w: number, h: number, r: number, depth: number, bevel: number) {
  const g = new THREE.ExtrudeGeometry(roundRect(w - bevel * 2, h - bevel * 2, r - bevel), { depth: depth - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 8, curveSegments: 24 })
  g.translate(0, 0, -(depth - bevel * 2) / 2)
  return g
}

function buildPhone() {
  const metal = new THREE.MeshPhysicalMaterial({ color: "#c98593", metalness: 1, roughness: 0.24 })
  const glass = new THREE.MeshPhysicalMaterial({ color: "#d96a84", metalness: 0.1, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.3 })
  const black = new THREE.MeshPhysicalMaterial({ color: "#060507", roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 })
  const dark = new THREE.MeshStandardMaterial({ color: "#1b1416", metalness: 0.6, roughness: 0.4 })

  const phone = new THREE.Group()
  const add = (parent: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(g, m)
    mesh.position.set(x, y, z)
    mesh.castShadow = mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }
  const front = DEPTH / 2
  add(phone, slab(W, H, RADIUS, DEPTH, BEVEL), [glass, metal])
  add(phone, panel(W - BEVEL * 1.7, H - BEVEL * 1.7, RADIUS - BEVEL * 0.85), black, 0, 0, front + 0.0006).castShadow = false

  // Botões laterais, conector e alto-falante
  const key = (len: number, y: number, side: number) => add(phone, new THREE.CapsuleGeometry(0.0085, len, 6, 12), metal, (W / 2 + 0.001) * side, y, 0)
  key(0.16, 0.24, 1)
  key(0.09, 0.44, 1)
  const port = add(phone, new THREE.CapsuleGeometry(0.0075, 0.05, 6, 12), dark, 0, -H / 2 + 0.0015, 0)
  port.rotation.z = Math.PI / 2
  for (const i of [-4, -3, -2, 2, 3, 4]) add(phone, new THREE.SphereGeometry(0.0045, 10, 8), dark, i * 0.03, -H / 2 + 0.001, 0)

  // Traseira: módulo elevado, lentes com aro de metal e vidro, e flash
  const back = new THREE.Group()
  back.rotation.y = Math.PI
  back.position.z = -front
  phone.add(back)
  const mw = W * 0.31, mh = W * 0.62, mx = -W / 2 + mw / 2 + W * 0.075, my = H / 2 - mh / 2 - W * 0.075
  const bump = 0.026
  add(back, slab(mw, mh, mw * 0.46, bump * 2, 0.009), [glass, metal], mx, my, 0)
  const lens = (y: number, r: number) => {
    const g = new THREE.Group()
    g.position.set(mx, y, bump)
    back.add(g)
    const cyl = (rt: number, rb: number, h: number, m: THREE.Material, z: number) => {
      const c = add(g, new THREE.CylinderGeometry(rt, rb, h, 48), m, 0, 0, z)
      c.rotation.x = Math.PI / 2
      return c
    }
    cyl(r, r * 1.06, 0.022, metal, 0.011)
    add(g, new THREE.TorusGeometry(r * 0.94, 0.004, 10, 48), metal, 0, 0, 0.022)
    cyl(r * 0.86, r * 0.86, 0.004, black, 0.0215)
    add(g, new THREE.TorusGeometry(r * 0.56, 0.003, 8, 40), dark, 0, 0, 0.0238)
    const eye = add(g, new THREE.SphereGeometry(r * 0.4, 28, 16), new THREE.MeshPhysicalMaterial({ color: "#0d1230", roughness: 0.02, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.8 }), 0, 0, 0.0225)
    eye.scale.z = 0.22
  }
  lens(my + mh * 0.235, mw * 0.36)
  lens(my - mh * 0.235, mw * 0.36)
  const flash = add(back, new THREE.CylinderGeometry(0.017, 0.017, 0.004, 24), new THREE.MeshStandardMaterial({ color: "#fff3dc", emissive: "#fff0d0", emissiveIntensity: 0.25, roughness: 0.3 }), mx + mw * 0.82, my + mh * 0.32, 0.002)
  flash.rotation.x = Math.PI / 2

  // Tela acesa + vidro que só soma reflexo
  const sw = W - 0.052, sh = sw / 0.45
  const screen = new THREE.Mesh(panel(sw, sh, RADIUS - 0.026), new THREE.MeshBasicMaterial({ toneMapped: false }))
  screen.position.z = front + 0.0012
  phone.add(screen)
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.0115, 24), black)
  hole.position.set(0, sh / 2 - 0.032, front + 0.0018)
  phone.add(hole)
  const shine = new THREE.Mesh(panel(sw, sh, RADIUS - 0.026), new THREE.MeshPhysicalMaterial({ color: "#000", roughness: 0.12, envMapIntensity: 0.5, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }))
  shine.position.z = front + 0.0022
  phone.add(shine)
  return { phone, screen, sw, sh, front }
}

/** Algarismo em relevo, com 1 de altura: um anel para o 0 e uma haste com bandeira e base para o 1. */
function digit(one: boolean) {
  let shape: THREE.Shape
  if (one) {
    shape = new THREE.Shape(([[-0.24, -0.5], [0.24, -0.5], [0.24, -0.36], [0.08, -0.36], [0.08, 0.5], [-0.05, 0.5], [-0.24, 0.32], [-0.24, 0.16], [-0.08, 0.28], [-0.08, -0.36], [-0.24, -0.36]] as const).map(([x, y]) => new THREE.Vector2(x, y)))
  } else {
    shape = roundRect(0.6, 1, 0.3)
    shape.holes.push(new THREE.Path(roundRect(0.28, 0.68, 0.14).getPoints(16).reverse()))
  }
  const g = new THREE.ExtrudeGeometry(shape, { depth: 0.2, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2, curveSegments: 16 })
  g.translate(0, 0, -0.1)
  return g
}

const QR = 25
/** Desenho ilustrativo no formato de um QR code; não contém dado nenhum. */
function drawQr(ctx: CanvasRenderingContext2D, seed: number) {
  const cw = ctx.canvas.width, ch = ctx.canvas.height
  ctx.fillStyle = "#F7F2EA"; ctx.fillRect(0, 0, cw, ch)
  const cell = Math.floor((cw * 0.78) / QR), size = cell * QR, ox = (cw - size) / 2, oy = (ch - size) / 2
  ctx.fillStyle = "#fff"; ctx.fillRect(ox - cell * 2, oy - cell * 2, size + cell * 4, size + cell * 4)
  ctx.fillStyle = "#1A1714"
  let v = seed * 7919 + 17
  for (let y = 0; y < QR; y++) for (let x = 0; x < QR; x++) {
    v = (v * 48271) % 2147483647
    let on = v / 2147483647 > 0.52
    for (const [fx, fy] of [[0, 0], [QR - 7, 0], [0, QR - 7]] as const) {
      const dx = x - fx, dy = y - fy
      if (dx >= -1 && dx <= 7 && dy >= -1 && dy <= 7) { const ring = Math.max(Math.abs(dx - 3), Math.abs(dy - 3)); on = ring === 3 || ring <= 1 }
    }
    if (on) ctx.fillRect(ox + x * cell, oy + y * cell, cell, cell)
  }
}

function shadowTexture() {
  const c = document.createElement("canvas")
  c.width = c.height = 128
  const ctx = c.getContext("2d")!
  ctx.fillStyle = "#000"
  ctx.fillRect(0, 0, 128, 128)
  ctx.filter = "blur(10px)"
  ctx.fillStyle = "#fff"
  ctx.fillRect(30, 30, 68, 68)
  return new THREE.CanvasTexture(c)
}

/** Liga a cena ao canvas. `getProgress` devolve a rolagem em trechos (0 a 5). Lança erro se não houver WebGL. */
export function mountPhones(canvas: HTMLCanvasElement, getProgress: () => number, still: boolean) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap

  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  const env = pmrem.fromScene(new RoomEnvironment(), 0.03)
  scene.environment = env.texture
  scene.environmentIntensity = 0.75
  const DIST = 5
  const camera = new THREE.PerspectiveCamera((Math.atan(1 / DIST) * 360) / Math.PI, 1, 0.1, 20)
  camera.position.z = DIST
  const sun = new THREE.DirectionalLight("#fff6ec", 2.6)
  sun.position.set(-2.4, 3, 3.2)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -2.2, right: 2.2, top: 1.6, bottom: -1.6, near: 1, far: 9 })
  sun.shadow.bias = -0.0004
  sun.shadow.normalBias = 0.004
  sun.shadow.radius = 5
  scene.add(sun)

  const loader = new THREE.TextureLoader()
  const srgb = (t: THREE.Texture) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }
  const video = document.createElement("video")
  Object.assign(video, { src: SCREENS[0]!.src, muted: true, loop: true, playsInline: true, preload: "auto" })
  const poster = srgb(loader.load("/naiah/home.webp"))
  const clip = srgb(new THREE.VideoTexture(video))
  const maps: THREE.Texture[] = [poster, ...SCREENS.slice(1).map((c) => srgb(loader.load(c.src)))]
  const qrCanvas = document.createElement("canvas")
  qrCanvas.width = 540; qrCanvas.height = 1200
  const qrCtx = qrCanvas.getContext("2d")!
  drawQr(qrCtx, 1)
  const qr = srgb(new THREE.CanvasTexture(qrCanvas))
  if (!still) void video.play().then(() => { maps[0] = clip }).catch(() => {})

  const main = buildPhone()
  const other = buildPhone()
  ;(other.screen.material as THREE.MeshBasicMaterial).color.set("#0b0a0c")
  scene.add(main.phone, other.phone)

  const blur = shadowTexture()
  const cards = SCREENS.map(({ card }) => {
    const [x0, y0, x1, y1] = card!
    const w = main.sw * (x1 - x0), h = main.sh * (y1 - y0)
    const g = new THREE.Group()
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.3, h * 1.5), new THREE.MeshBasicMaterial({ color: "#000", alphaMap: blur, transparent: true, depthWrite: false }))
    const face = new THREE.Mesh(panel(w, h, main.sw * 0.034, card), new THREE.MeshBasicMaterial({ toneMapped: false }))
    g.position.set(((x0 + x1) / 2 - 0.5) * main.sw, (0.5 - (y0 + y1) / 2) * main.sh, main.front + 0.003)
    g.add(shadow, face)
    main.phone.add(g)
    return { g, shadow, face }
  })

  // Os registros viram bits: 0 e 1 em relevo que giram e trocam de valor no caminho até a câmera
  const BITS = 30
  const face = new THREE.MeshStandardMaterial({ color: "#1A1714", roughness: 0.45 })
  const side = new THREE.MeshStandardMaterial({ color: "#E24D74", roughness: 0.35 })
  const digits = [false, true].map((one) => new THREE.InstancedMesh(digit(one), [face, side], BITS))
  for (const d of digits) d.frustumCulled = false
  scene.add(...digits)
  const dummy = new THREE.Object3D()
  const HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0)

  let hw = 1
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = hw = w / h
    camera.updateProjectionMatrix()
  }
  const ro = new ResizeObserver(resize)
  ro.observe(canvas)
  resize()

  const mouse = { x: 0, y: 0, sx: 0, sy: 0 }
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return
    mouse.x = (e.clientX / innerWidth) * 2 - 1
    mouse.y = (e.clientY / innerHeight) * 2 - 1
  }
  if (!still) addEventListener("pointermove", onMove)

  let p = getProgress()
  let viewH = innerHeight
  let last = 0
  let qrAt = 0
  let seed = 1
  const from = new THREE.Vector3()
  const to = new THREE.Vector3()

  function frame(ms: number) {
    const dt = Math.min((ms - last) / 1000, 0.1)
    last = ms
    const time = still ? 0 : ms / 1000
    const goal = getProgress()
    p = still ? Math.round(goal) : p + (goal - p) * (1 - Math.exp(-dt * 7))
    mouse.sx += (mouse.x - mouse.sx) * (1 - Math.exp(-dt * 4))
    mouse.sy += (mouse.y - mouse.sy) * (1 - Math.exp(-dt * 4))

    // A barra do navegador some e volta durante a rolagem: o aparelho acompanha a altura visível sem dar tranco.
    viewH += (innerHeight - viewH) * (1 - Math.exp(-dt * 7))
    const full = canvas.clientHeight || 1
    const room = Math.max(180, viewH - HEAD_PX - TEXT_PX)
    const fit = Math.min((1.27 * room) / full, hw * 1.75)
    const mid = 1 - (2 * HEAD_PX + room) / full
    const poses = innerWidth >= 768 ? WIDE : TALL.map((q) => ({ ...q, s: q.s * fit, y: q.y + mid }))
    const i = Math.min(LAST - 1, Math.max(0, Math.floor(p)))
    const f = p - i
    const k = smooth((f - 0.2) / 0.6)
    const a = poses[i]!, b = poses[i + 1]!
    const mix = (key: keyof Pose) => lerp(a[key], b[key], k)
    const travel = Math.sin(k * Math.PI)
    const ph = main.phone
    ph.position.set(mix("x") * hw, mix("y") + Math.sin(time * 0.9) * 0.012 + travel * 0.06, mix("z") - travel * 0.7)
    // Dentro do trecho o aparelho continua girando de leve com a rolagem, e acompanha o mouse.
    ph.rotation.set(mix("rx") + travel * 0.3 + mouse.sy * 0.08, mix("ry") + Math.sin(f * T) * 0.14 + mouse.sx * 0.16, mix("rz") + Math.sin(time * 0.7) * 0.012)
    ph.scale.setScalar(mix("s"))

    const n = Math.round(p)
    const screen = main.screen.material as THREE.MeshBasicMaterial
    const map = p > 4.45 ? qr : maps[Math.min(n, 3)]!
    if (screen.map !== map) { screen.map = map; screen.needsUpdate = true }

    cards.forEach(({ g, shadow, face }, c) => {
      const up = smooth(1 - (Math.abs(p - c) - 0.12) / 0.2)
      g.visible = up > 0.001
      if (!g.visible) return
      const m = face.material as THREE.MeshBasicMaterial
      if (m.map !== maps[c]) { m.map = maps[c]!; m.needsUpdate = true }
      const lift = up * (0.17 + Math.sin(time * 1.3 + c) * 0.012)
      face.position.set(0, up * 0.012, lift)
      face.scale.setScalar(1 + up * 0.1)
      shadow.position.set(0.012, -0.03 * up, 0.001)
      ;(shadow.material as THREE.MeshBasicMaterial).opacity = up * 0.42
    })

    const pair = smooth((p - 4.35) / 0.5)
    other.phone.visible = digits[0]!.visible = digits[1]!.visible = pair > 0.001
    if (other.phone.visible) {
      const e = poses[LAST]!
      other.phone.position.set(lerp(hw + 1, -e.x * hw, pair), e.y - Math.sin(time * 0.9) * 0.012, 0)
      other.phone.rotation.set(e.rx + mouse.sy * 0.08, Math.PI - 0.68 + (1 - pair) * 2.2 + mouse.sx * 0.16, 0)
      other.phone.scale.setScalar(e.s)
      ph.updateMatrixWorld()
      other.phone.updateMatrixWorld()
      from.set(0, 0, DEPTH).applyMatrix4(ph.matrixWorld)
      to.set(W * 0.27, H * 0.38, -DEPTH - 0.02).applyMatrix4(other.phone.matrixWorld)
      const flow = smooth((p - 4.7) / 0.25)
      for (let j = 0; j < BITS; j++) {
        const u = (j / BITS + time * 0.11) % 1
        const arc = Math.sin(u * Math.PI)
        // Sai espalhado do QR code inteiro e se afunila até a lente.
        const open = (1 - u) * (1 - u)
        dummy.position.lerpVectors(from, to, u)
        dummy.position.x += (((j * 7) % 11) / 10 - 0.5) * 0.36 * open
        dummy.position.y += arc * 0.2 + (((j * 5) % 13) / 12 - 0.5) * 0.44 * open
        dummy.position.z += arc * 0.32 + 0.03
        const spin = time * 1.6 + j * 1.9
        dummy.rotation.set(Math.sin(time + j) * 0.25, spin, Math.sin(j * 3.3) * 0.25)
        dummy.scale.setScalar(e.s * 0.1 * flow * Math.min(1, u * 7) * (0.3 + 0.7 * Math.min(1, (1 - u) * 3)))
        dummy.updateMatrix()
        // Troca de algarismo a cada meia-volta, quando está de perfil, para a mudança parecer parte do giro.
        const one = (Math.floor(spin / Math.PI + 0.5) + j) % 2
        digits[one]!.setMatrixAt(j, dummy.matrix)
        digits[1 - one]!.setMatrixAt(j, HIDDEN)
      }
      for (const d of digits) d.instanceMatrix.needsUpdate = true
      if (!still && ms - qrAt > 380) { qrAt = ms; drawQr(qrCtx, ++seed); qr.needsUpdate = true }
    }
    renderer.render(scene, camera)
  }

  // Só desenha com o palco na tela.
  const io = new IntersectionObserver(([e]) => renderer.setAnimationLoop(e!.isIntersecting ? frame : null))
  io.observe(canvas)

  return () => {
    renderer.setAnimationLoop(null)
    io.disconnect()
    ro.disconnect()
    removeEventListener("pointermove", onMove)
    video.pause()
    scene.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); for (const m of [o.material].flat()) m.dispose() } })
    for (const t of [...maps, clip, poster, qr, blur]) t.dispose()
    env.dispose()
    pmrem.dispose()
    renderer.dispose()
  }
}
