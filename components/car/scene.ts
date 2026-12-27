import * as THREE from "three";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js";
import { createAscii } from "./ascii";
import * as body from "./body";
import { PROPS, type PropId } from "./props";

// Um cupê genérico (superfícies em body.ts): cada grupo é uma peça que se afasta do centro
// conforme `explode`, e cada peça aponta para uma seção da página (`part`).
// Eixos: +x é a frente do carro, +y é para cima, +z é o lado do passageiro mais perto da câmera.

export type PartId = "floor" | "lights" | "body" | "engine" | "wheels";
// O que está sendo lido: seção (índice em VIEWS), objeto, lado do objeto na tela (-1 esquerda, 1 direita) e quanto ele desce (fração da altura) para dar lugar ao título.
// `build` (0 a 1) é o quanto a rolagem já trouxe o texto ao centro: monta o objeto, desmonta o carro.
// `slots`: vários objetos ao mesmo tempo, cada um desenhado dentro do seu elemento na página.
export type Slot = { shape: PropId; el: HTMLElement };
export type Reading = { section: number; shape: ShapeId | null; slots?: Slot[]; side: number; low: number; build: number };
// Preto, branco e roxo: tudo aqui é branco, cinza ou um tom do mesmo roxo.
export const PURPLE = "#a566ff";
// Elipse que o carro ocupa na tela, em pixels da janela.
export type Bounds = { x: number; y: number; rx: number; ry: number };
const GHOST = "#73737f"; // peças fora de foco

type View = { explode: number; yaw: number; pitch: number; dist: number; focus?: PartId };

// Um estado por seção, na ordem da página (os fundos em ascii.ts seguem a mesma ordem).
const VIEWS: View[] = [
  { explode: 0, yaw: -0.62, pitch: 0.16, dist: 9 },
  { explode: 0.8, yaw: -0.7, pitch: -0.42, dist: 12, focus: "floor" },
  { explode: 0.5, yaw: -1.08, pitch: 0.12, dist: 8.8, focus: "lights" },
  { explode: 0.85, yaw: -0.5, pitch: 0.3, dist: 12.6, focus: "body" },
  { explode: 0.8, yaw: -0.95, pitch: 0.42, dist: 12.4, focus: "engine" },
  { explode: 0.75, yaw: -0.38, pitch: 0.16, dist: 12, focus: "wheels" },
  { explode: 0, yaw: -0.85, pitch: 0.16, dist: 7.4 },
];

// "car" = o próprio carro montado, para o texto que fala de carros
export type ShapeId = PropId | "car";
const PROP_VIEW: View = { explode: 0.5, yaw: -0.42, pitch: 0.17, dist: 9.6 };
const GROUP_VIEW: View = { explode: 0.5, yaw: -0.36, pitch: 0.17, dist: 16 }; // de longe: menos distorção nas bordas

// Uma forma é o carro ou um dos objetos. `presence` vai de 0 (peças soltas e encolhidas) a 1 (montada).
type Shape = { flat?: boolean; holder: THREE.Group; slot?: HTMLElement; group: THREE.Group; presence: number; build: number; parts: Part[]; animate?: (time: number, build: number) => void };
type Part = { mesh: THREE.Mesh; home: THREE.Vector3; turn: THREE.Quaternion; size: THREE.Vector3; cloud: THREE.Vector3; spin: THREE.Quaternion };

// Altura de cada peça já desmontada, para a câmera mirar nela. Na horizontal o carro gira sempre no próprio eixo.
const HEIGHT: Record<PartId, number> = { floor: 0.2, lights: 0.68, body: 1.05, engine: 1.05, wheels: 0.3 };

type Piece = {
  shape: Shape;
  group: THREE.Group;
  offset: THREE.Vector3;
  part?: PartId;
  materials: { mat: THREE.MeshPhongMaterial | THREE.MeshBasicMaterial; color: string }[];
};

export function createCarScene(
  canvas: HTMLCanvasElement,
  opts: { reducedMotion: boolean; maxWidth: number; onPick: (p: PartId) => void; onFrame: (b: Bounds) => void },
) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const ascii = createAscii(renderer);
  ascii.uniforms.accent.value.set(PURPLE);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);
  const stage = new THREE.Group();
  scene.add(stage);
  const newShape = (presence: number): Shape => {
    const shape: Shape = { holder: new THREE.Group(), group: new THREE.Group(), presence, build: 1, parts: [] };
    if (presence) stage.add(shape.group); // o carro
    else {
      // objetos giram e crescem em torno do próprio centro
      const centred = new THREE.Group().add(shape.group);
      centred.position.y = -0.8;
      scene.add(shape.holder.add(centred));
    }
    return shape;
  };
  const carShape = newShape(1);
  const car = carShape.group;

  scene.add(new THREE.AmbientLight(0xffffff, 1.5));
  const sun = new THREE.DirectionalLight(0xffffff, 2.3);
  sun.position.set(3, 7, 6);
  scene.add(sun);

  const rim = new THREE.DirectionalLight(0xffffff, 1.6); // contraluz, desenha a silhueta
  rim.position.set(-5, 4, -4);
  scene.add(rim);

  const line = new LineMaterial({ color: "#000000", linewidth: 2 });
  const thin = new LineMaterial({ color: "#000000", linewidth: 1.8 });

  const pieces: Piece[] = [];
  const carColor = PURPLE;
  const ink = "#6a42d6";
  const TIRE = "#3a2a66";
  const WINDOW = "#2c2440"; // vidro escuro, vive do reflexo
  const STEEL = "#a9a9b4";
  const WHITE = "#ffffff";
  const LAMP = "#d9c2ff";
  const GLASS = "#e9e6f2";

  function piece(offset: [number, number, number], part?: PartId, shape = carShape) {
    const p: Piece = { shape, group: new THREE.Group(), offset: new THREE.Vector3(...offset), part, materials: [] };
    shape.group.add(p.group);
    pieces.push(p);
    return p;
  }

  function add(
    p: Piece,
    geo: THREE.BufferGeometry,
    color: string,
    pos: [number, number, number] = [0, 0, 0],
    rot: [number, number, number] = [0, 0, 0],
  ) {
    const mat = p.shape.flat ? new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }) : new THREE.MeshPhongMaterial({
      color,
      specular: color === WINDOW ? "#ffffff" : "#666666",
      shininess: color === WINDOW ? 18 : 45,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: 1.5,
      polygonOffsetUnits: 1.5,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    mesh.rotation.set(...rot);
    mesh.userData.part = p.part;
    if (!p.shape.flat) {
      const edges = new THREE.EdgesGeometry(geo, 28);
      mesh.add(new LineSegments2(new LineSegmentsGeometry().fromEdgesGeometry(edges), p.shape === carShape ? line : thin));
      edges.dispose();
    }
    p.group.add(mesh);
    p.materials.push({ mat, color });
    // Nuvem comum a todas as formas: as peças de uma chegam onde as da outra partem.
    const n = p.shape.parts.length;
    const a = n * 2.4;
    const h = ((n * 0.618) % 1) * 2 - 1;
    const ring = Math.sqrt(1 - h * h) * 1.5;
    const home = mesh.position.clone();
    const turn = mesh.quaternion.clone();
    const size = new THREE.Vector3(1, 1, 1);
    Object.assign(mesh.userData, { home, turn, size, rest: home.clone() }); // as animações mexem aqui
    p.shape.parts.push({
      mesh,
      home,
      turn,
      size,
      cloud: new THREE.Vector3(Math.cos(a) * ring, 0.85 + h * 1.2, Math.sin(a) * ring),
      spin: new THREE.Quaternion().setFromEuler(new THREE.Euler(a, n, 0)),
    });
    return mesh;
  }

  const box = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
  const cyl = (r: number, h: number, seg = 28, r2 = r) => new THREE.CylinderGeometry(r2, r, h, seg);
  const Q = Math.PI / 2;

  // ---------- assoalho ----------
  const floor = piece([0, -0.95, 0], "floor");
  add(floor, box(3.7, 0.07, 1.45), carColor, [0, 0.4, 0]);
  for (const z of [-0.56, 0.56]) add(floor, box(3.85, 0.13, 0.13), STEEL, [0, 0.3, z]);
  for (const x of [-1.75, -0.75, 0.55, 1.75]) add(floor, box(0.12, 0.1, 1.2), STEEL, [x, 0.31, 0]);
  add(floor, box(2.3, 0.14, 0.26), carColor, [-0.35, 0.49, 0]);
  add(floor, cyl(0.045, 2.9, 14), STEEL, [-0.35, 0.24, 0.24], [0, 0, Q]);
  add(floor, cyl(0.12, 0.62, 20), WHITE, [-1.15, 0.22, 0.24], [0, 0, Q]);
  add(floor, box(0.62, 0.18, 0.62), ink, [-1.0, 0.25, -0.22]);
  for (const x of body.WHEELS) add(floor, cyl(0.05, 1.5, 14), ink, [x, 0.34, 0], [Q, 0, 0]);

  // ---------- motor ----------
  const engine = piece([0.55, 0.62, 0], "engine");
  add(engine, box(0.62, 0.34, 0.5), STEEL, [1.32, 0.66, 0]);
  add(engine, box(0.54, 0.1, 0.2), carColor, [1.32, 0.88, 0.13], [0.3, 0, 0]);
  add(engine, box(0.54, 0.1, 0.2), carColor, [1.32, 0.88, -0.13], [-0.3, 0, 0]);
  add(engine, cyl(0.17, 0.09), LAMP, [1.32, 0.98, 0]);
  add(engine, cyl(0.05, 0.05, 6), ink, [1.32, 1.04, 0]);
  for (const x of [1.13, 1.32, 1.51])
    for (const z of [-0.3, 0.3]) add(engine, cyl(0.045, 0.2, 12), WHITE, [x, 0.68, z], [z > 0 ? Q : -Q, 0, 0]);
  add(engine, cyl(0.12, 0.05, 20), ink, [1.67, 0.6, 0.08], [0, 0, Q]);
  add(engine, cyl(0.07, 0.05, 16), WHITE, [1.67, 0.79, -0.12], [0, 0, Q]);
  for (let i = 0; i < 4; i++) add(engine, box(0.02, 0.4, 0.07), WHITE, [1.76, 0.66, 0], [(i * Math.PI) / 4, 0, 0]);
  add(engine, cyl(0.12, 0.5, 18, 0.18), STEEL, [0.78, 0.6, 0], [0, 0, -Q]);

  for (const m of carShape.parts) if (m.mesh.userData.part === "engine") m.home.y -= 0.1; // cabe sob o capô

  // ---------- bancos e volante ----------
  const cabin = piece([0, 0.18, 0]);
  for (const z of [-0.36, 0.36]) {
    add(cabin, box(0.5, 0.14, 0.48), WHITE, [0.05, 0.62, z]);
    add(cabin, box(0.13, 0.56, 0.48), WHITE, [-0.24, 0.9, z], [0, 0, 0.18]);
  }
  add(cabin, box(0.45, 0.14, 1.22), WHITE, [-0.8, 0.62, 0]);
  add(cabin, box(0.12, 0.48, 1.22), WHITE, [-1.08, 0.86, 0], [0, 0, 0.22]);
  add(cabin, new THREE.TorusGeometry(0.16, 0.022, 8, 28), ink, [0.46, 0.98, -0.36], [0, Q, 0]);
  add(cabin, box(0.16, 0.16, 1.3), ink, [0.68, 0.92, 0]);

  // ---------- lataria ----------
  for (const s of [1, -1]) {
    const panel = piece([0, 0, s * 0.85], "body");
    add(panel, body.sidePanel(2.3, 0.74, s), carColor);
    add(panel, body.sidePanel(-0.46, -2.3, s), carColor);
    add(panel, body.shoulder(-0.46, -1.95, s), carColor);
    add(panel, body.cabinSide(-0.95, -1.95, s), carColor);
    add(panel, body.cabinSide(-0.48, -0.93, s, 0.03), WINDOW);
    for (const x of body.WHEELS) add(panel, new THREE.TorusGeometry(0.44, 0.02, 6, 30, Math.PI), carColor, [x, body.WHEEL_Y, s * body.sideZ(x, 0.62)]);

    const door = piece([0, 0, s * 1.5], "body");
    add(door, body.sidePanel(0.72, -0.44, s), carColor);
    add(door, body.shoulder(0.8, -0.44, s), carColor);
    add(door, body.cabinSide(0.74, -0.45, s, 0.03), WINDOW);
    add(door, box(0.17, 0.025, 0.03), WHITE, [-0.26, 0.82, s * (body.sideZ(-0.26, 0.82) + 0.015)]);
    add(door, new THREE.SphereGeometry(0.085, 14, 10).scale(0.8, 0.7, 1.1), carColor, [0.6, 1.03, s * 0.95]);
  }

  const hood = piece([0.35, 1.3, 0], "body");
  add(hood, body.deck(2.27, 0.82, 0.045), carColor);
  const roof = piece([0, 1.05, 0], "body");
  add(roof, body.cabinTop(0.84, 0.14, 0.94), WINDOW);
  add(roof, body.cabinTop(0.12, -0.78), carColor);
  add(roof, body.cabinTop(-0.78, -1.95, 1, -0.012), carColor);
  add(roof, body.cabinTop(-0.86, -1.6, 0.76, 0.01), WINDOW);
  for (const s of [1, -1]) add(roof, body.roofRail(s), carColor);
  const trunk = piece([-0.75, 0.8, 0], "body");
  add(trunk, body.deck(-1.9, -2.28, 0), carColor);
  add(trunk, body.fascia(-2.3, 0.985, 1.07, 0.93, -0.02), carColor); // aerofólio

  const front = piece([0.75, 0, 0], "body");
  add(front, body.fascia(2.3, 0.34, 0.79, 1), carColor);
  add(front, body.fascia(2.3, 0.57, 0.73, 0.88, 0.012), ink);
  for (const y of [0.61, 0.65, 0.69]) add(front, body.fascia(2.3, y - 0.006, y + 0.006, 0.6, 0.025), WHITE);
  add(front, body.fascia(2.3, 0.38, 0.47, 0.62, 0.012), ink);
  add(front, body.fascia(2.3, 0.3, 0.35, 0.98, 0.07), WHITE);

  const rear = piece([-0.95, 0, 0], "body");
  add(rear, body.fascia(-2.3, 0.34, 1.0, 1), carColor);
  add(rear, body.fascia(-2.3, 0.76, 0.88, 0.9, 0.012), ink);
  add(rear, body.fascia(-2.3, 0.8, 0.84, 0.84, 0.025), LAMP);
  add(rear, body.fascia(-2.3, 0.3, 0.42, 0.7, 0.03), ink);
  for (const z of [-0.42, 0.42]) add(rear, cyl(0.05, 0.14, 18), WHITE, [-2.24, 0.35, z], [0, 0, Q]);

  // ---------- faróis ----------
  const lights = piece([1.75, 0.05, 0], "lights");
  for (const z of [-0.66, 0.66]) {
    const x = body.endX(2.3, 0.65, z);
    add(lights, cyl(0.105, 0.08), WHITE, [x, 0.65, z], [0, 0, Q]);
    add(lights, cyl(0.08, 0.05), LAMP, [x + 0.04, 0.65, z], [0, 0, Q]);
    add(lights, cyl(0.055, 0.06), LAMP, [body.endX(2.3, 0.65, z * 0.68) + 0.02, 0.65, z * 0.68], [0, 0, Q]);
  }

  // ---------- rodas e porcas ----------
  for (const x of body.WHEELS)
    for (const s of [1, -1]) {
      const z = s * 0.77;
      const wheel = piece([0, -0.45, s * 1.05], "wheels");
      add(wheel, body.tire(), TIRE, [x, body.WHEEL_Y, z], [Q, 0, 0]);
      add(wheel, cyl(0.2, 0.05, 30), GHOST, [x, body.WHEEL_Y, z + s * 0.02], [Q, 0, 0]); // disco de freio
      add(wheel, body.rim(), WHITE, [x, body.WHEEL_Y, z + s * 0.09 - 0.025]);
      const nuts = piece([0, -0.45, s * 1.62], "wheels");
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        add(nuts, cyl(0.016, 0.04, 6), LAMP, [x + Math.cos(a) * 0.055, body.WHEEL_Y + Math.sin(a) * 0.055, z + s * 0.125], [Q, 0, 0]);
      }
    }

  // ---------- objetos ----------
  const props = {} as Record<PropId, Shape>;
  for (const id of Object.keys(PROPS) as PropId[]) {
    const shape = (props[id] = newShape(0));
    const p = piece([0, 0, 0], undefined, shape);
    shape.animate =
      PROPS[id]({
      add: (geo, color, pos, rot) => add(p, geo, color, pos, rot),
      flat: () => (shape.flat = true),
      group: shape.group,
      car: carColor,
      ink,
      steel: STEEL,
      white: WHITE,
      lamp: LAMP,
      glass: GLASS,
    }) ?? undefined;
  }
  const shapes = [carShape, ...Object.values(props)];

  // ---------- estado ----------
  // `now` persegue o alvo definido pela rolagem. Começa desmontado: o carro se monta ao abrir.
  const now = { explode: opts.reducedMotion ? 0 : 1.25, yaw: opts.reducedMotion ? VIEWS[0].yaw : -1.5, pitch: 0.3, dist: 17, side: 0, low: 0.1, y: 0.8 };
  const lit: Record<PartId, number> = { floor: 1, lights: 1, body: 1, engine: 1, wheels: 1 };
  let ghostRest = 0; // peças sem seção (bancos) acompanham quem estiver apagado
  let drag = 0;
  let reading: Reading = { section: 0, shape: null, side: 0, low: 0.1, build: 1 };
  let dirty = true;
  let width = 1;
  let height = 1;
  let wide = true;

  const ghost = new THREE.Color(GHOST);
  const tint = new THREE.Color();
  const lerp = THREE.MathUtils.lerp;

  function target(): typeof now & { focus?: PartId } {
    const { shape, section } = reading;
    const v = reading.slots ? GROUP_VIEW : !shape ? VIEWS[section] : shape === "car" ? VIEWS[0] : PROP_VIEW;
    return {
      explode: v.explode * (0.25 + 0.75 * reading.build),
      yaw: v.yaw * (shape && reading.side ? reading.side : 1) + drag, // o objeto olha para o lado do texto
      pitch: v.pitch,
      dist: reading.slots || reading.side || reading.low ? v.dist : Math.max(v.dist, 11), // cercado de texto: enquadra de longe
      side: reading.side,
      low: reading.low,
      y: v.focus ? HEIGHT[v.focus] : 0.8,
      focus: v.focus,
    };
  }

  const bounds: Bounds = { x: 0, y: 0, rx: 1, ry: 1 };
  const corner = new THREE.Vector3();
  function measureCar() {
    stage.updateMatrixWorld();
    camera.updateMatrixWorld();
    const min = [Infinity, Infinity];
    const max = [-Infinity, -Infinity];
    const grow = 1 + now.explode * 0.35;
    for (const x of [-2.3, 2.3])
      for (const y of [0, 1.45])
        for (const z of [-0.9, 0.9]) {
          corner.set(x * grow, 0.72 + (y - 0.72) * grow, z * grow).applyMatrix4(stage.matrixWorld).project(camera);
          const p = [((corner.x + 1) / 2) * width, ((1 - corner.y) / 2) * height];
          for (const i of [0, 1]) {
            min[i] = Math.min(min[i], p[i]);
            max[i] = Math.max(max[i], p[i]);
          }
        }
    bounds.x = (min[0] + max[0]) / 2;
    bounds.y = (min[1] + max[1]) / 2;
    bounds.rx = (max[0] - min[0]) / 2;
    bounds.ry = (max[1] - min[1]) / 2;
  }

  const eye = new THREE.Raycaster();
  const plane = new THREE.Plane();
  const middle = new THREE.Vector3(0, 0.8, 0);
  const toward = new THREE.Vector3();
  // Objeto com espaço próprio na página vai para lá; sem espaço, ocupa o lugar do carro.
  function place(shape: Shape, angle: number, dist: number) {
    const { holder, slot } = shape;
    holder.rotation.y = shape.flat ? angle * 0.3 : angle;
    if (!slot) {
      holder.position.copy(stage.position).add(middle);
      holder.scale.setScalar(1);
      return;
    }
    const box = slot.getBoundingClientRect();
    corner.set(((box.left + box.width / 2) / width) * 2 - 1, 1 - ((box.top + box.height / 2) / height) * 2, 0);
    eye.setFromCamera(corner as unknown as THREE.Vector2, camera);
    plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(toward), middle);
    eye.ray.intersectPlane(plane, holder.position);
    const unit = height / (2 * dist * Math.tan((camera.fov * Math.PI) / 360)); // pixels por unidade
    holder.scale.setScalar(Math.min(box.width / 4, box.height / 3.4) / unit);
  }

  let raf = 0;
  let last = performance.now();
  let drawn = 0;
  let lastScroll = -1;
  function frame(t: number) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((t - last) / 1000, 0.05);
    last = t;
    const goal = target();
    const k = opts.reducedMotion ? 1 : 1 - Math.exp(-dt * 6.5);
    let moved = 0;
    for (const key of ["explode", "yaw", "pitch", "dist", "side", "low", "y"] as const) {
      const d = goal[key] - now[key];
      moved += Math.abs(d);
      now[key] += d * k;
    }
    const focus = goal.focus;
    for (const id of Object.keys(lit) as PartId[]) {
      const d = (!focus || focus === id ? 1 : 0) - lit[id];
      moved += Math.abs(d);
      lit[id] += d * k;
    }
    const dg = (focus ? 0 : 1) - ghostRest;
    moved += Math.abs(dg);
    ghostRest += dg * k;
    const active = reading.slots
      ? reading.slots.map((x) => Object.assign(props[x.shape], { slot: x.el }))
      : [reading.shape && reading.shape !== "car" ? Object.assign(props[reading.shape], { slot: undefined }) : carShape];
    const u = ascii.uniforms;
    if (reading.section !== u.after.value) {
      // mudou de seção: o fundo novo varre o antigo (e volta do ponto em que está, se a pessoa voltar)
      u.wipe.value = reading.section === u.before.value ? 1 - u.wipe.value : 0;
      u.before.value = u.after.value;
      u.after.value = reading.section;
    }
    if (u.wipe.value < 1) {
      u.wipe.value = opts.reducedMotion ? 1 : Math.min(1, u.wipe.value + dt / 1.3);
      moved = 1;
    }
    if (reading.slots && window.scrollY !== lastScroll) moved = 1; // os espaços andam com a página
    lastScroll = window.scrollY;
    for (const shape of shapes) {
      const order = active.indexOf(shape);
      const d = (order >= 0 ? 1 : 0) - shape.presence;
      moved += Math.abs(d);
      shape.presence += d * k;
      if (order >= 0) {
        // num grupo, um objeto se monta depois do outro
        const late = active.length > 1 ? (order / active.length) * 0.5 : 0;
        const db = (opts.reducedMotion ? 1 : Math.min(1, Math.max(0, reading.build * (1 + late) - late))) - shape.build;
        moved += Math.abs(db);
        shape.build += db * k;
      }
    }
    opts.onFrame(bounds); // antes do limite de quadros: o texto responde à rolagem na hora
    // parado: só o balanço, a ~30 quadros por segundo (ou nada, com movimento reduzido)
    if (moved < 0.0008 && !dirty && (opts.reducedMotion || t - drawn < 32)) return;
    dirty = false;
    drawn = t;

    for (const shape of shapes) {
      const w = THREE.MathUtils.smoothstep(shape.presence, 0, 1);
      shape.group.visible = w > 0.004;
      if (!shape.group.visible) continue;
      shape.animate?.(opts.reducedMotion ? 0 : t / 1000, shape.build);
      shape.parts.forEach((m, i) => {
        // as peças assentam uma depois da outra, no ritmo da rolagem
        const set = shape === carShape ? 1 : THREE.MathUtils.smoothstep(shape.build * 1.5 - (i / shape.parts.length) * 0.7, 0, 0.8);
        m.mesh.position.lerpVectors(m.cloud, m.home, w * set);
        m.mesh.quaternion.slerpQuaternions(m.spin, m.turn, w * set);
        m.mesh.scale.copy(m.size).multiplyScalar(Math.max(0.001, w * (0.4 + 0.6 * set)));
      });
    }
    for (const p of pieces) {
      if (!p.shape.group.visible) continue;
      p.group.position.copy(p.offset).multiplyScalar(now.explode);
      const amount = p.shape !== carShape ? 1 : p.part ? lit[p.part] : ghostRest;
      for (const m of p.materials) m.mat.color.copy(ghost).lerp(tint.set(m.color), amount);
    }
    const angle = now.yaw + (opts.reducedMotion ? 0 : Math.sin(t / 1700) * 0.14);
    stage.rotation.y = angle;
    stage.position.y = 0.8 - now.y;

    // no desktop o objeto fica do lado oposto ao texto
    const usable = wide ? lerp(lerp(0.42, 0.9, Math.min(1, now.low * 10)), 0.56, Math.abs(now.side)) : 1;
    const room = Math.min(width, opts.maxWidth); // em tela larga, tudo fica dentro da coluna da página
    const fit = Math.max(1, 1.3 / ((room * usable) / height));
    const dist = now.dist * fit;
    const midY = 0.8;
    camera.position.set(0, midY + Math.sin(now.pitch) * dist, Math.cos(now.pitch) * dist);
    camera.lookAt(0, midY, 0);
    const shiftX = wide ? -0.22 * now.side * room : 0;
    const shiftY = wide ? -now.low * height : 0;
    camera.setViewOffset(width, height, shiftX, shiftY, width, height);
    camera.updateMatrixWorld();
    for (const shape of shapes) if (shape !== carShape && shape.group.visible) place(shape, angle, dist);
    u.scroll.value += (window.scrollY - u.scroll.value) * k;
    u.glitch.value = opts.reducedMotion ? 0 : 1 - Math.abs(2 * active[0].presence - 1);
    u.tick.value = Math.floor(t / 60) % 997;
    u.time.value = opts.reducedMotion ? 0 : t / 1000;
    ascii.render(scene, camera);
    measureCar();
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    wide = window.innerWidth >= 900;
    camera.aspect = width / height;
    renderer.setSize(width, height, false);
    ascii.resize(width, height, !wide);
    dirty = true;
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  raf = requestAnimationFrame(frame);

  // ---------- ponteiro ----------
  const ray = new THREE.Raycaster();
  const point = new THREE.Vector2();
  function partAt(e: PointerEvent): PartId | null {
    if (carShape.presence < 0.5) return null; // há um objeto no lugar do carro
    const r = canvas.getBoundingClientRect();
    point.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(point, camera);
    // só malhas: o raycast das linhas grossas exige outra configuração
    const meshes: THREE.Object3D[] = [];
    for (const p of pieces) if (p.part) meshes.push(...p.group.children);
    return ray.intersectObjects(meshes, false)[0]?.object.userData.part ?? null;
  }
  let down: { x: number; drag: number; moved: boolean } | null = null;
  function onDown(e: PointerEvent) {
    down = { x: e.clientX, drag, moved: false };
    if (e.pointerType === "mouse") canvas.setPointerCapture(e.pointerId);
  }
  function onMove(e: PointerEvent) {
    if (down) {
      const dx = e.clientX - down.x;
      if (Math.abs(dx) > 5) down.moved = true;
      if (down.moved) drag = down.drag + dx * 0.008;
      return;
    }
    if (e.pointerType !== "mouse") return;
    canvas.style.cursor = partAt(e) ? "pointer" : "grab";
  }
  function onUp(e: PointerEvent) {
    const hit = down && !down.moved ? partAt(e) : null;
    down = null;
    if (hit) opts.onPick(hit);
  }
  function onCancel() {
    down = null;
  }
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onCancel);

  return {
    setReading(next: Reading) {
      if (next.shape !== reading.shape || next.slots !== reading.slots || next.section !== reading.section) drag = 0;
      reading = next;
    },
    dispose() {
      cancelAnimationFrame(raf);
      observer.disconnect();
      ascii.dispose();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onCancel);
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          (o.material as THREE.Material).dispose();
        }
      });
      renderer.dispose();
    },
  };
}

export type CarScene = ReturnType<typeof createCarScene>;
