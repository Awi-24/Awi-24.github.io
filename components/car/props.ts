import * as THREE from "three";

// Objetos em que o carro se transforma. Mesmas primitivas e mesma paleta do carro;
// cada um cabe em ~3 x 2,8 unidades, centrado em (0, 0.8, 0) e de frente para +z.
// Só fica em 3D o que se lê melhor assim (omni, bolt, network): em ASCII, silhueta e contraste valem mais que volume.
// Um objeto pode devolver uma animação: recebe o tempo e `b`, o quanto a rolagem já o montou (0 a 1).

type V3 = [number, number, number];
type Color = string;
export type Kit = {
  add: (geo: THREE.BufferGeometry, color: Color, pos?: V3, rot?: V3) => THREE.Mesh;
  flat: () => void; // figura 2D: sem luz nem contorno, sempre de frente
  group: THREE.Group;
  car: Color;
  ink: Color;
  steel: Color;
  white: Color;
  lamp: Color;
  glass: Color;
};

const Q = Math.PI / 2;
const box = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
const cyl = (r: number, h: number, seg = 28) => new THREE.CylinderGeometry(r, r, h, seg);

// ---------- figuras 2D ----------
type P = [number, number];
const HOLE = "#000000"; // recorte: o ASCII não imprime nada no preto
const DIM = "#33235e";
const poly = (pts: P[]) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
const rect = (w: number, h: number, x = 0, y = 0) => poly([[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]]);
const disc = (r: number, x = 0, y = 0) => new THREE.Shape().absarc(x, y, r, 0, Math.PI * 2, false) as THREE.Shape;
// fatia de anel, de `from` a `to` em radianos
const band = (r0: number, r1: number, from: number, to: number) =>
  poly([0, 1].flatMap((side) => Array.from({ length: 41 }, (_, i): P => {
    const a = from + (to - from) * (side ? 1 - i / 40 : i / 40);
    return [Math.cos(a) * (side ? r0 : r1), Math.sin(a) * (side ? r0 : r1)];
  })));
// linha grossa com cantos redondos
const stroke = (pts: P[], w: number) =>
  pts.flatMap(([x, y], i) => {
    const joint = disc(w / 2, x, y);
    if (!i) return [joint];
    const [px, py] = pts[i - 1];
    if (px === x && py === y) return [];
    const f = w / 2 / Math.hypot(x - px, y - py);
    const nx = -(y - py) * f;
    const ny = (x - px) * f;
    return [joint, poly([[px + nx, py + ny], [x + nx, y + ny], [x - nx, y - ny], [px - nx, py - ny]])];
  });
const ARCH: P[] = [[-0.33, 0], [-0.33, 0.4], [-0.18, 0.6], [0.18, 0.6], [0.33, 0.4], [0.33, 0]]; // alça de cadeado

// Desenha em 2D: cor chapada, sem contorno, cada figura por cima da anterior.
function pen(k: Kit) {
  k.flat();
  let z = 0;
  return (s: THREE.Shape | THREE.Shape[], color: Color, x = 0, y = 0, rot = 0) => k.add(new THREE.ShapeGeometry(s, 16), color, [x, y, (z += 0.012)], [0, 0, rot]);
}

function rounded(w: number, h: number, r: number, x = 0, y = 0) {
  const s = new THREE.Shape();
  s.absarc(x + w / 2 - r, y + h / 2 - r, r, 0, Q, false);
  s.absarc(x - w / 2 + r, y + h / 2 - r, r, Q, 2 * Q, false);
  s.absarc(x - w / 2 + r, y - h / 2 + r, r, 2 * Q, 3 * Q, false);
  s.absarc(x + w / 2 - r, y - h / 2 + r, r, 3 * Q, 4 * Q, false);
  s.closePath();
  return s;
}

function star(r: number, inner: number, points = 4) {
  return poly(
    Array.from({ length: points * 2 }, (_, i) => {
      const a = (i / (points * 2)) * Math.PI * 2 + Q;
      const d = i % 2 ? inner : r;
      return [Math.cos(a) * d, Math.sin(a) * d];
    }),
  );
}

type Anim = (t: number, b: number) => void;
type Pose = { home: THREE.Vector3; rest: THREE.Vector3; turn: THREE.Quaternion; size: THREE.Vector3 };
const pose = (m: THREE.Mesh) => m.userData as Pose;
const euler = new THREE.Euler();
const turn = (m: THREE.Mesh, x: number, y: number, z: number) => pose(m).turn.setFromEuler(euler.set(x, y, z));
const shift = (m: THREE.Mesh, x: number, y: number, z = 0) => pose(m).home.copy(pose(m).rest).add({ x, y, z } as THREE.Vector3);
const step = THREE.MathUtils.smoothstep;
// cresce a partir da base (ou da esquerda), sem sair do lugar
function grow(m: THREE.Mesh, axis: "x" | "y", length: number, g: number) {
  const f = Math.max(g, 0.001);
  pose(m).size[axis] = f;
  pose(m).home[axis] = pose(m).rest[axis] - (length * (1 - f)) / 2;
}

// Haste entre dois pontos; a função devolvida a estende de `a` até `b`.
function rod(k: Kit, a: V3, b: V3, r: number, color: Color) {
  const from = new THREE.Vector3(...a);
  const way = new THREE.Vector3(...b).sub(from);
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.clone().normalize()));
  const mid = from.clone().addScaledVector(way, 0.5);
  const m = k.add(cyl(r, way.length(), 14), color, [mid.x, mid.y, mid.z], [e.x, e.y, e.z]);
  return (g: number) => {
    pose(m).size.y = Math.max(g, 0.001);
    pose(m).home.copy(from).addScaledVector(way, g / 2);
  };
}

// Bolinha de dado que viaja de `a` até `b` sem parar.
function packet(k: Kit, a: V3, b: V3, r: number, color: Color, phase: number) {
  const m = k.add(ball(r), color, a);
  const from = new THREE.Vector3(...a);
  const to = new THREE.Vector3(...b);
  return (t: number, on: number) => {
    const f = (t * 0.55 + phase) % 1;
    pose(m).home.lerpVectors(from, to, f);
    pose(m).size.setScalar(Math.max(0.001, on * Math.sin(Math.PI * f) ** 0.5));
  };
}

function gear(r: number, teeth: number) {
  const pts: P[] = [];
  for (let i = 0; i < teeth; i++)
    for (const [f, d] of [[0, 0.8], [0.18, 1], [0.5, 1], [0.68, 0.8]]) {
      const a = ((i + f) / teeth) * Math.PI * 2;
      pts.push([Math.cos(a) * r * d, Math.sin(a) * r * d]);
    }
  const s = poly(pts);
  s.holes.push(new THREE.Path().absarc(0, 0, r * 0.32, 0, Math.PI * 2, true) as THREE.Path);
  return s;
}

const ball = (r: number) => new THREE.IcosahedronGeometry(r, 1);

export type PropId =
  | "dashboard"
  | "omni"
  | "chat"
  | "bolt"
  | "rov"
  | "eeg"
  | "coins"
  | "ballot"
  | "search"
  | "raven"
  | "asterisks"
  | "moon"
  | "wheel"
  | "network"
  | "shield"
  | "cloud"
  | "gauge"
  | "flask"
  | "regression"
  | "histogram"
  | "terminal"
  | "chip"
  | "gears";

export const PROPS: Record<PropId, (k: Kit) => Anim | void> = {
  // Ford: metas de redução de custo caindo, com o assistente ao lado
  dashboard(k) {
    const draw = pen(k);
    draw(rounded(3.3, 2.15, 0.16), k.car, 0, 1.05);
    draw(rounded(3.06, 1.91, 0.08), HOLE, 0, 1.05);
    draw(rect(0.4, 0.3), k.car, 0, -0.16);
    draw(rounded(1.5, 0.14, 0.07), k.car, 0, -0.36);
    const heights = [1.4, 1.12, 0.86, 0.6, 0.38];
    const bars = heights.map((h, i) => draw(rect(0.27, h), i === 4 ? k.white : k.car, -1.2 + i * 0.37, 0.26 + h / 2));
    draw(band(0.24, 0.42, 0, Math.PI * 2), DIM, 1.0, 0.72);
    const slice = draw(band(0.24, 0.42, 0, 2.3), k.white, 1.0, 0.72);
    draw(rounded(1.5, 0.92, 0.28), HOLE, 1.15, 1.85);
    draw([rounded(1.3, 0.72, 0.22), poly([[-0.4, -0.3], [0, -0.3], [-0.42, -0.6]])], k.lamp, 1.15, 1.85);
    const dots = [-0.32, 0, 0.32].map((x) => draw(disc(0.1), HOLE, 1.15 + x, 1.85));
    return (t, b) => {
      bars.forEach((m, i) => grow(m, "y", heights[i], step(b, 0.2 + i * 0.12, 0.5 + i * 0.12)));
      turn(slice, 0, 0, t * 0.8);
      dots.forEach((m, i) => shift(m, 0, Math.max(0, Math.sin(t * 5 - i * 0.7)) * 0.12));
    };
  },
  // Ford: portais, planilhas e bancos soltos que a rolagem liga, um a um, a um núcleo só
  omni(k) {
    const core: V3 = [0, 0.85, 0];
    const places: V3[] = [[-1.45, 1.75, 0.25], [0.05, 2.35, -0.3], [1.5, 1.7, 0.2], [1.6, 0.25, -0.2], [0.35, -0.6, 0.35], [-1.35, -0.1, 0.1]];
    const sources = places.map(([x, y, z], i) => {
      if (i % 3 === 1) return [0, 1, 2].map((n) => k.add(cyl(0.27, 0.13, 26), n === 1 ? k.car : k.white, [x, y + (n - 1) * 0.17, z])); // banco
      if (i % 3 === 2) // planilha
        return [k.add(box(0.62, 0.56, 0.08), k.white, [x, y, z]), ...[-0.13, 0.05].map((o) => k.add(box(0.62, 0.035, 0.05), k.ink, [x, y + o, z + 0.05])), k.add(box(0.035, 0.56, 0.05), k.ink, [x - 0.1, y, z + 0.05])];
      return [k.add(box(0.72, 0.5, 0.08), k.steel, [x, y, z]), k.add(box(0.72, 0.13, 0.1), k.car, [x, y + 0.2, z])]; // portal
    });
    const links = places.map((p) => rod(k, p, core, 0.035, k.lamp));
    const packets = places.flatMap((p, i) => [0, 0.5].map((o) => packet(k, p, core, 0.075, k.white, o + i * 0.17)));
    const heart = k.add(new THREE.IcosahedronGeometry(0.36, 0), k.car, core);
    const rings = [0.56, 0.68, 0.8].map((q, i) => k.add(new THREE.TorusGeometry(q, 0.045, 8, 44), [k.white, k.lamp, k.car][i], core));
    return (t, b) => {
      sources.forEach((group, i) => group.forEach((m) => shift(m, 0, Math.sin(t * 1.1 + i * 1.7) * 0.05)));
      const on = places.map((_, i) => step(b, 0.3 + i * 0.09, 0.5 + i * 0.09));
      links.forEach((set, i) => set(on[i]));
      packets.forEach((run, i) => run(t, on[i >> 1]));
      pose(heart).size.setScalar(0.5 + 0.5 * b + Math.sin(t * 3) * 0.05 * b);
      turn(heart, t * 0.5, t * 0.7, 0);
      rings.forEach((m, i) => turn(m, t * (0.5 + i * 0.17) + i, t * (0.35 - i * 0.2) + i * 2, 0));
    };
  },
  // Ford: conversa com os catálogos
  chat(k) {
    const draw = pen(k);
    draw([rounded(2.3, 1.2, 0.3), poly([[0.5, -0.5], [1, -0.5], [1, -0.95]])], k.white, 0.45, 1.65);
    const widths = [1.6, 1.6, 0.9];
    const lines = widths.map((w, i) => draw(rounded(w, 0.13, 0.06), HOLE, 0.45 - (1.6 - w) / 2, 1.95 - i * 0.3));
    draw([rounded(2.5, 1.36, 0.36), poly([[-1.1, -0.4], [-0.4, -0.5], [-1.1, -1.1]])], HOLE, -0.4, 0.42);
    draw([rounded(2.3, 1.16, 0.3), poly([[-1, -0.4], [-0.5, -0.5], [-1, -0.95]])], k.car, -0.4, 0.42);
    const dots = [-0.55, 0, 0.55].map((x) => draw(disc(0.16), k.white, -0.4 + x, 0.42));
    return (t, b) => {
      lines.forEach((m, i) => grow(m, "x", widths[i], step(b, 0.45 + i * 0.17, 0.65 + i * 0.17)));
      dots.forEach((m, i) => shift(m, 0, Math.max(0, Math.sin(t * 5 - i * 0.7)) * 0.2));
    };
  },
  // Ford: o parafuso certo entre milhares
  bolt(k) {
    // prisma sextavado em pé; com `hole`, vira porca
    const hex = (r: number, h: number, hole = 0) => {
      const outline = poly(Array.from({ length: 6 }, (_, i): P => [Math.cos((i * Math.PI) / 3) * r, Math.sin((i * Math.PI) / 3) * r]));
      if (hole) outline.holes.push(disc(hole));
      return new THREE.ExtrudeGeometry(outline, { depth: h - 0.12, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 1, curveSegments: 20 }).translate(0, 0, 0.06 - h / 2).rotateX(Q);
    };
    k.add(hex(0.84, 0.6), k.car, [0, 2.0, 0]);
    k.add(cyl(1.02, 0.12, 36), k.lamp, [0, 1.62, 0]);
    k.add(cyl(0.38, 2.4), k.steel, [0, 0.4, 0]);
    for (let i = 0; i < 8; i++) k.add(new THREE.TorusGeometry(0.4, 0.07, 6, 28), k.white, [0, 0.62 - i * 0.19, 0], [Q + 0.08, 0, 0]);
    const nut = k.add(hex(0.84, 0.5, 0.48), k.car, [0, 0.65, 0]);
    k.group.rotation.z = -0.42;
    k.group.position.set(-0.3, 0.12, 0);
    return (t, b) => {
      const climb = step(b, 0.35, 1); // a porca sobe pela rosca, girando
      shift(nut, 0, -1.1 * (1 - climb));
      turn(nut, 0, climb * 9 + t * 0.4, 0);
    };
  },
  // Pesquisa: robô submarino iluminando um duto que vaza
  rov(k) {
    const draw = pen(k);
    const beam = draw(poly([[0, 0.1], [0, -0.1], [1.5, -1.75], [-0.35, -1.75]]), DIM, 0.35, 1.45);
    draw(rounded(3.6, 0.55, 0.06), k.steel, 0, -0.35);
    for (const x of [-1.25, 1.35]) {
      draw(rect(0.36, 0.8), HOLE, x, -0.35);
      draw(rect(0.22, 0.74), k.white, x, -0.35);
    }
    draw(stroke([[-0.16, 0.3], [0.04, 0.1], [-0.06, -0.02], [0.12, -0.2]], 0.07), HOLE, 0.85, -0.35);
    draw(rounded(1.9, 0.46, 0.2), k.lamp, -0.55, 2.15);
    draw(rounded(1.6, 0.62, 0.08), k.car, -0.55, 1.52);
    for (const x of [-1.0, -0.62]) draw(disc(0.17), HOLE, x, 1.52);
    draw(stroke([[-0.75, 0.3], [-0.75, -0.25], [0.75, -0.25], [0.75, 0.3]], 0.09), k.steel, -0.55, 1.15);
    draw(rounded(0.34, 0.4, 0.08), k.white, 0.3, 1.5);
    const fan = draw(rect(0.1, 0.62), k.white, -1.55, 1.52);
    const oil = [0.13, 0.17, 0.11, 0.2, 0.14].map((r) => draw(disc(r), k.car, 0.85, 0));
    return (t, b) => {
      pose(fan).size.y = Math.cos(t * 12);
      pose(beam).size.setScalar(Math.max(0.001, step(b, 0.4, 0.8)));
      oil.forEach((m, i) => {
        const f = (t * 0.2 + i / oil.length) % 1; // o óleo sobe sem parar
        shift(m, Math.sin(t * 1.6 + i * 2) * 0.12 + f * 0.35, f * 2.1);
        pose(m).size.setScalar(Math.max(0.001, Math.sin(Math.PI * f) ** 0.6));
      });
    };
  },
  // Pesquisa: quatro canais de EEG, com a crise em branco e a marca da detecção
  eeg(k) {
    const draw = pen(k);
    const wave = (c: number) =>
      Array.from({ length: 53 }, (_, i): P => {
        const u = i / 52;
        const burst = Math.exp(-(((u - 0.6) / 0.13) ** 2));
        return [-1.7 + u * 3.4, (i % 2 ? 1 : -1) * (0.035 + burst * 0.27) * (0.75 + 0.25 * Math.sin(i * 1.7 + c))];
      });
    const traces = [0, 1, 2, 3].map((c) => {
      const w = wave(c);
      const y = 1.85 - c * 0.7;
      return [draw(stroke(w, 0.045), k.car, 0, y), draw(stroke(w.slice(23, 40), 0.055), k.white, 0, y)];
    });
    const marks = [draw(stroke([[-0.25, 0], [0, 0], [0, 2.9], [-0.25, 2.9]], 0.06), k.lamp, 1.05, -0.65), draw(stroke([[0.25, 0], [0, 0], [0, 2.9], [0.25, 2.9]], 0.06), k.lamp, -0.35, -0.65)];
    return (t, b) => {
      traces.forEach((pair, i) =>
        pair.forEach((m) => {
          grow(m, "x", 3.4, step(b, 0.2 + i * 0.07, 0.75 + i * 0.07)); // o registro é traçado
          pose(m).size.y = 0.85 + Math.sin(t * 6 + i * 2) * 0.25;
        }),
      );
      const seen = step(b, 0.85, 1); // detectou: os colchetes se fecham na crise
      marks.forEach((m, i) => shift(m, (i ? -1 : 1) * ((1 - seen) * 1.2 + Math.sin(t * 2) * 0.03), 0));
    };
  },
  // Pesquisa: gastos públicos, com uma pilha acima do limite
  coins(k) {
    const draw = pen(k);
    const coins = [3, 4, 11, 3, 5].map((n, s) =>
      Array.from({ length: n }, (_, i) => draw(rounded(0.62, 0.17, 0.08), s === 2 ? k.car : k.lamp, -1.44 + s * 0.72 + (((i * 7) % 3) - 1) * 0.02, -0.28 + i * 0.235)),
    );
    draw(rounded(3.8, 0.1, 0.05), k.white, 0, -0.5);
    const limit = Array.from({ length: 9 }, (_, i) => draw(rect(0.24, 0.07), k.white, -1.72 + i * 0.43, 1.14));
    return (t, b) => {
      coins.forEach((pile, s) =>
        pile.forEach((m, i) => {
          const fall = 1 - step(b, 0.2 + i * 0.055, 0.42 + i * 0.055);
          const sway = s === 2 ? Math.sin(t * 1.6) * 0.0016 * i * i : 0; // a pilha suspeita balança
          shift(m, sway, fall * 1.6);
        }),
      );
      limit.forEach((m, i) => pose(m).size.setScalar(Math.max(0.001, step(b, 0.6 + i * 0.03, 0.75 + i * 0.03))));
    };
  },
  // Agamoto: urna eletrônica
  ballot(k) {
    const draw = pen(k);
    draw(rounded(3.6, 2.3, 0.14), k.steel, 0, 0.9);
    draw(rounded(3.9, 0.2, 0.08), k.steel, 0, -0.42);
    draw(rounded(1.95, 1.85, 0.06), HOLE, -0.68, 0.92);
    const photo = draw(rect(0.62, 0.78), k.car, -0.12, 1.32);
    const face = [draw(disc(0.15), k.white, -0.12, 1.42), draw(band(0, 0.25, 0, Math.PI), k.white, -0.12, 0.96)];
    const widths = [0.75, 0.55, 1.6];
    const rows = widths.map((w, i) => draw(rect(w, 0.12), k.white, -1.5 + w / 2, [1.62, 1.32, 0.55][i]));
    const vote = [0, 1].map((i) => draw(stroke([[-0.12, -0.16], [0.12, -0.16], [0.12, 0.16], [-0.12, 0.16], [-0.12, -0.16]], 0.05), k.lamp, -1.35 + i * 0.36, 0.98));
    draw(rounded(1.2, 1.85, 0.06), HOLE, 1.05, 0.92);
    const keys = Array.from({ length: 10 }, (_, i) => draw(rounded(0.27, 0.23, 0.04), k.lamp, 0.7 + (i === 9 ? 1 : i % 3) * 0.35, 1.64 - Math.floor(i / 3) * 0.33));
    draw(rounded(0.27, 0.22, 0.04), k.white, 0.7, 0.24);
    draw(rounded(0.27, 0.22, 0.04), DIM, 1.05, 0.24);
    const confirm = draw(rounded(0.32, 0.32, 0.04), k.car, 1.42, 0.27);
    return (t, b) => {
      const beat = (t * 0.9) % 4; // digita dois números, confirma, recomeça
      const press = (m: THREE.Mesh, on: boolean) => pose(m).size.setScalar(on ? 0.55 : 1);
      keys.forEach((m, i) => press(m, (i === 1 && beat < 0.35) || (i === 3 && beat > 0.8 && beat < 1.15)));
      press(confirm, beat > 2 && beat < 2.5);
      vote.forEach((m, i) => pose(m).size.setScalar(beat > i * 0.8 + 0.2 ? 1 : 0.001));
      const seen = step(b, 0.6, 1) > 0.5 && beat > 1.1 && beat < 3.8 ? 1 : 0.001;
      [photo, ...face].forEach((m) => pose(m).size.setScalar(seen));
      rows.forEach((m, i) => grow(m, "x", widths[i], Math.min(step(b, 0.5, 0.9), step(beat, 0.9 + i * 0.2, 1.3 + i * 0.2))));
    };
  },
  // JumpShip: a lupa varre o currículo e acha a vaga
  search(k) {
    const draw = pen(k);
    draw(rounded(1.8, 2.5, 0.08), DIM, -0.2, 1.0, -0.14);
    draw(rounded(2.0, 2.7, 0.08), HOLE, -0.5, 0.85, 0.04);
    draw(rounded(1.85, 2.55, 0.08), k.white, -0.5, 0.85, 0.04);
    draw(rect(0.5, 0.55), k.car, -1.02, 1.7, 0.04);
    for (const [i, w] of [0.75, 0.5].entries()) draw(rect(w, 0.12), HOLE, -0.55 + w / 2, 1.85 - i * 0.26, 0.04);
    for (const [i, w] of [1.45, 1.45, 1.1, 1.45, 0.8].entries()) draw(rect(w, 0.1), HOLE, -1.22 + w / 2, 1.12 - i * 0.27, 0.04);
    const lens = [draw(disc(0.86), HOLE, 0.5, 0.55), draw(stroke([[0.5, -0.5], [1.05, -1.05]], 0.24), k.car, 0.5, 0.55), draw(disc(0.76), k.car, 0.5, 0.55), draw(disc(0.6), HOLE, 0.5, 0.55), draw(stroke([[-0.28, 0.02], [-0.08, -0.2], [0.3, 0.24]], 0.13), k.white, 0.5, 0.55)];
    const sparks = [draw(star(0.5, 0.15), k.lamp, 1.2, 1.95), draw(star(0.26, 0.08), k.white, 1.65, 1.45)];
    return (t, b) => {
      const x = Math.sin(t * 0.9) * 0.35 - 0.15;
      const y = Math.cos(t * 1.3) * 0.35 + 0.1;
      lens.forEach((m) => shift(m, x, y));
      pose(lens[4]).size.setScalar(Math.max(0.001, step(b, 0.7, 1) * (0.9 + Math.sin(t * 3) * 0.12)));
      sparks.forEach((m, i) => {
        pose(m).size.setScalar(Math.max(0.001, step(b, 0.7, 1) * (0.8 + Math.sin(t * 3 + i * 2) * 0.25)));
        turn(m, 0, 0, Math.sin(t + i) * 0.3);
      });
    };
  },
  // Archivist: o corvo do app em cima dos livros
  raven(k) {
    const draw = pen(k);
    const book = (x: number, y: number, w: number, color: Color) => {
      draw(rounded(w, 0.36, 0.07), color, x, y);
      for (const o of [-0.36, 0.36]) draw(rect(0.08, 0.36), HOLE, x + o * w, y);
      draw(rect(w * 0.34, 0.08), HOLE, x, y);
    };
    book(0, -0.42, 3.1, k.car);
    book(-0.14, 0, 2.7, k.white);
    book(0.1, 0.42, 2.85, k.lamp);
    const body = poly([[-1.5, 0.1], [-0.75, 0.42], [-0.2, 0.98], [0.12, 1.4], [0.38, 1.6], [0.66, 1.58], [0.84, 1.42], [1.34, 1.2], [0.84, 1.16], [0.74, 0.8], [0.6, 0.45], [0.28, 0.22], [-0.2, 0.14], [-0.8, 0.2]]);
    const legs = [0, 0.26].map((x) => draw(stroke([[x, 0.22], [x + 0.04, -0.02], [x + 0.2, -0.02]], 0.06), k.lamp, 0, 0.66));
    const bird = [draw(body, k.car, 0, 0.66), draw(disc(0.08), HOLE, 0.58, 2.06), ...legs];
    const plumage = poly([[0, 0], [0.12, -0.42], [-0.35, -0.72], [-1.2, -0.86], [-0.55, -0.4]]);
    const wing = [draw(stroke([[0, 0], [0.12, -0.42], [-0.35, -0.72], [-1.2, -0.86], [-0.55, -0.4], [0, 0]], 0.1), HOLE, 0.2, 1.66), draw(plumage, k.white, 0.2, 1.66)];
    return (t, b) => {
      const landing = 1 - step(b, 0.35, 0.95); // pousa nos livros
      const hop = Math.max(0, Math.sin(t * 1.4)) ** 12 * 0.16;
      [...bird, ...wing].forEach((m) => shift(m, -landing * 1.4, landing * 1.1 + hop));
      const flap = landing > 0.02 || hop > 0.02 ? 0.5 - 0.5 * Math.cos(t * 16) : 0;
      wing.forEach((m) => (pose(m).size.y = 1 - flap * 1.9));
    };
  },
  // Eddie: a tecla da logo, com os dois asteriscos do negrito
  asterisks(k) {
    const draw = pen(k);
    draw(rounded(3.5, 2.45, 0.6), k.car, 0, 0.7);
    draw(rounded(3.5, 2.2, 0.6), HOLE, 0, 0.98);
    const top = [draw(rounded(3.3, 2.0, 0.5), k.white, 0, 0.98)];
    const spokes = [-0.72, 0.72].map((x) => draw([0, 1, 2].map((i) => stroke([[-Math.sin((i * Math.PI) / 3) * 0.5, Math.cos((i * Math.PI) / 3) * 0.5], [Math.sin((i * Math.PI) / 3) * 0.5, -Math.cos((i * Math.PI) / 3) * 0.5]], 0.22)).flat(), HOLE, x, 0.98));
    return (t, b) => {
      const press = -0.16 * Math.max(0, Math.sin(t * 2)) ** 8;
      [...top, ...spokes].forEach((m) => shift(m, 0, press));
      spokes.forEach((m, n) => turn(m, 0, 0, (n ? 1 : -1) * ((1 - b) * 3 + t * 0.3)));
    };
  },
  // Naiah: a lua cercada pelos dias do ciclo, num celular trancado
  moon(k) {
    const draw = pen(k);
    draw(rounded(2.05, 3.3, 0.32), k.car, -0.3, 0.8);
    draw(rounded(1.83, 3.08, 0.22), HOLE, -0.3, 0.8);
    draw(rounded(0.5, 0.09, 0.04), k.car, -0.3, 2.16);
    const crescent = new THREE.Shape();
    crescent.absarc(0, 0, 0.5, 0.75, Math.PI * 2 - 0.75, false);
    crescent.absarc(0.276, 0, 0.353, -1.32, 1.32, true);
    const moon = draw(crescent, k.white, -0.3, 1.15);
    const days = Array.from({ length: 14 }, (_, i) => {
      const a = Q - (i / 14) * Math.PI * 2;
      return draw(disc(0.07), i < 4 ? k.car : k.lamp, -0.3 + Math.cos(a) * 0.76, 1.15 + Math.sin(a) * 0.76);
    });
    draw(rounded(1.15, 1.0, 0.16), HOLE, 0.85, -0.2);
    const shackle = draw(stroke([[-0.24, 0], [-0.24, 0.28], [-0.12, 0.42], [0.12, 0.42], [0.24, 0.28], [0.24, 0]], 0.11), k.lamp, 0.85, 0.16);
    draw(rounded(0.92, 0.76, 0.1), k.white, 0.85, -0.2);
    draw([disc(0.1), rect(0.08, 0.3, 0, -0.13)], HOLE, 0.85, -0.14);
    return (t, b) => {
      turn(moon, 0, 0, 0.35 + (1 - b) * 2.5 + Math.sin(t * 0.9) * 0.14);
      const today = Math.floor(t * 1.5) % 14; // o ciclo anda dia a dia
      days.forEach((m, i) => pose(m).size.setScalar(b > i / 16 ? (i === today ? 1.7 : 1) : 0.001));
      shift(shackle, 0, 0.26 * (1 - step(b, 0.8, 1))); // o cadeado fecha por último
    };
  },
  // Arena Slop: roleta de quatro cores
  wheel(k) {
    const draw = pen(k);
    const colors = [k.car, k.white, DIM, k.lamp];
    draw([...stroke([[0, 0], [-0.95, -1.75]], 0.16), ...stroke([[0, 0], [0.95, -1.75]], 0.16)], k.car, 0, 1.05);
    draw(disc(1.44), HOLE, 0, 1.05);
    draw(band(1.26, 1.38, 0, Math.PI * 2), k.car, 0, 1.05);
    const slices = Array.from({ length: 8 }, (_, i) => draw(band(0.3, 1.16, (i * Math.PI) / 4 + 0.03, ((i + 1) * Math.PI) / 4 - 0.03), colors[i % 4], 0, 1.05));
    draw(disc(0.2), k.white, 0, 1.05);
    draw(poly([[-0.34, 0.36], [0.34, 0.36], [0, -0.42]]), HOLE, 0, 2.36);
    const pointer = draw(poly([[-0.24, 0.3], [0.24, 0.3], [0, -0.26]]), k.white, 0, 2.36);
    const balls = [k.car, k.white, k.steel, k.lamp].flatMap((c, i) => [draw(disc(0.25), HOLE, -0.84 + i * 0.56, -0.55), draw(disc(0.19), c, -0.84 + i * 0.56, -0.55)]);
    return (t, b) => {
      const a = (1 - b) * 9 + t * 0.6;
      slices.forEach((m) => turn(m, 0, 0, -a));
      turn(pointer, 0, 0, Math.max(0, Math.sin(a * 8)) * 0.25); // bate nos pinos
      balls.forEach((m, i) => shift(m, 0, Math.abs(Math.sin(t * 2.6 + (i >> 1) * 0.8)) * 0.3));
    };
  },
  // ---------- certificações ----------
  network(k) {
    const nodes: V3[] = [[-1.3, 1.9, 0], [0.1, 2.2, 0], [1.4, 1.6, 0], [1.2, 0.0, 0], [-0.1, -0.4, 0], [-1.4, 0.2, 0]];
    const spokes: ((g: number) => void)[] = [];
    const edges: ((g: number) => void)[] = [];
    nodes.forEach((n, i) => {
      spokes.push(rod(k, [0, 0.9, 0], n, 0.05, k.steel));
      edges.push(rod(k, n, nodes[(i + 1) % nodes.length], 0.03, k.ink));
      k.add(ball(0.27), i % 2 ? k.lamp : k.white, n);
    });
    k.add(box(0.95, 0.62, 0.62), k.car, [0, 0.9, 0]);
    const leds = [-0.25, 0, 0.25].map((x) => k.add(box(0.12, 0.12, 0.05), k.lamp, [x, 0.9, 0.33]));
    const packets = nodes.map((n, i) => packet(k, nodes[(i + 5) % 6], n, 0.1, k.car, i * 0.29));
    return (t, b) => {
      spokes.forEach((set, i) => set(step(b, 0.2 + i * 0.06, 0.45 + i * 0.06)));
      edges.forEach((set, i) => set(step(b, 0.5 + i * 0.05, 0.75 + i * 0.05)));
      packets.forEach((run) => run(t, step(b, 0.85, 1)));
      leds.forEach((m, i) => pose(m).size.setScalar(Math.sin(t * 7 + i * 2.1) > 0 ? 1 : 0.4));
    };
  },
  shield(k) {
    const draw = pen(k);
    const half = (f: number, s: number) => poly(([[0, 1.55], [1.35, 1.1], [1.28, 0.1], [0.78, -0.85], [0, -1.55]] as P[]).map(([x, y]) => [x * f * s, y * f]));
    const waves = [0, 0.5].map(() => draw(band(1.55, 1.61, 0, Math.PI * 2), k.lamp, 0, 0.8));
    draw([half(1.08, 1), half(1.08, -1)], HOLE, 0, 0.8);
    draw(half(1, -1), k.car, 0, 0.8);
    draw(half(1, 1), DIM, 0, 0.8);
    draw(rounded(1.3, 1.0, 0.16), HOLE, 0, 0.66);
    const shackle = [draw(stroke(ARCH, 0.32), HOLE, 0, 1.0), draw(stroke(ARCH, 0.15), k.white, 0, 1.0)];
    draw(rounded(1.1, 0.8, 0.1), k.white, 0, 0.66);
    draw([disc(0.13), rect(0.1, 0.36, 0, -0.15)], HOLE, 0, 0.74);
    return (t, b) => {
      shackle.forEach((m) => shift(m, 0, 0.3 * (1 - step(b, 0.7, 1))));
      waves.forEach((m, i) => pose(m).size.setScalar(Math.max(0.001, b * (0.7 + ((t * 0.35 + i * 0.5) % 1) * 0.45))));
    };
  },
  cloud(k) {
    const draw = pen(k);
    const links = [-1.2, 0, 1.2].map((x) => draw(stroke([[x, -0.6], [x, 0], [x * 0.4, 0], [x * 0.4, 0.5]], 0.07), k.lamp, 0, 0.72));
    // uma cor só e sem contorno: os círculos viram uma nuvem inteira
    draw([disc(0.52, -0.95, 0), disc(0.8, -0.15, 0.36), disc(0.6, 0.8, 0.08), rounded(2.6, 0.7, 0.34, 0, -0.17)], k.white, 0, 1.5);
    const up = draw([...stroke([[0, -0.3], [0, 0.26]], 0.14), ...stroke([[-0.26, 0.04], [0, 0.32], [0.26, 0.04]], 0.14)], HOLE, 0, 1.55);
    const packets = [-1.2, 0, 1.2].map((x) => draw(disc(0.12), k.white, x, 0));
    [-1.2, 0, 1.2].forEach((x) => {
      draw(rounded(1.0, 0.95, 0.08), k.car, x, -0.3);
      for (const y of [0.18, -0.18]) {
        draw(rect(0.5, 0.12), HOLE, x - 0.1, -0.3 + y);
        draw(disc(0.08), k.white, x + 0.32, -0.3 + y);
      }
    });
    return (t, b) => {
      const on = step(b, 0.5, 0.9);
      links.forEach((m) => shift(m, 0, -0.9 * (1 - on)));
      packets.forEach((m, i) => {
        const f = (t * 0.45 + i * 0.33) % 1; // sobe pelo cabo até a nuvem
        const x = [-1.2, 0, 1.2][i];
        const across = step(f, 0.35, 0.65);
        shift(m, -x * 0.6 * across, 0.2 + (f < 0.35 ? f / 0.35 : 1) * 0.52 + step(f, 0.65, 1) * 0.5);
        pose(m).size.setScalar(Math.max(0.001, on * (f > 0.95 ? 0 : 1)));
      });
      shift(up, 0, Math.sin(t * 3) * 0.07);
    };
  },
  // SRE: o medidor sobe até a faixa boa; embaixo, o histórico de disponibilidade
  gauge(k) {
    const draw = pen(k);
    [k.lamp, k.white, k.car].forEach((c, i) => draw(band(1.15, 1.65, Math.PI - (i + 1) * 1.047 + 0.04, Math.PI - i * 1.047 - 0.04), c, 0, 0.55));
    const needle = [draw(poly([[-0.13, 0], [0.13, 0], [0.03, 1.32], [-0.03, 1.32]]), k.white, 0, 0.55), draw(disc(0.24), k.white, 0, 0.55), draw(disc(0.1), HOLE, 0, 0.55)];
    const days = Array.from({ length: 14 }, (_, i) => draw(rounded(0.16, 0.6, 0.05), i === 5 ? k.white : k.car, -1.56 + i * 0.24, -0.3));
    return (t, b) => {
      turn(needle[0], 0, 0, 1.3 - 2.3 * step(b, 0.3, 1) + Math.sin(t * 5) * 0.04);
      days.forEach((m, i) => grow(m, "y", 0.6, step(b, 0.3 + i * 0.04, 0.4 + i * 0.04) * (i === 5 ? 0.45 : 0.92 + Math.sin(t * 3 - i * 0.7) * 0.08)));
    };
  },
  flask(k) {
    const draw = pen(k);
    const glass: P[] = [[-0.4, 1.4], [-0.4, 0.55], [-1.4, -1.2], [-1.25, -1.42], [1.25, -1.42], [1.4, -1.2], [0.4, 0.55], [0.4, 1.4]];
    draw(poly(glass), HOLE, 0, 0.85);
    draw(poly([[-0.72, -0.35], [0.72, -0.35], [1.19, -1.18], [1.14, -1.24], [-1.14, -1.24], [-1.19, -1.18]]), k.car, 0, 0.85);
    const surface = draw(rounded(1.3, 0.12, 0.06), k.lamp, 0, 0.52);
    draw(stroke(glass, 0.13), k.white, 0, 0.85);
    draw(rounded(1.15, 0.2, 0.1), k.white, 0, 2.28);
    const bubbles = [0.13, 0.18, 0.1, 0.15, 0.12, 0.09].map((r, i) => draw(disc(r), i < 3 ? k.white : k.lamp, [-0.4, 0.25, 0.02, 0.05, -0.1, 0.1][i], i < 3 ? -0.3 : 0.7));
    return (t, b) => {
      turn(surface, 0, 0, Math.sin(t * 2) * 0.05);
      bubbles.forEach((m, i) => {
        const f = (t * 0.3 + i * 0.37) % 1;
        shift(m, Math.sin(t * 3 + i) * 0.05, f * (i < 3 ? 0.7 : 1.9));
        pose(m).size.setScalar(Math.max(0.001, Math.sin(Math.PI * f) * b));
      });
    };
  },
  regression(k) {
    const draw = pen(k);
    draw(stroke([[-1.65, 2.35], [-1.65, -0.6], [1.75, -0.6]], 0.1), k.white);
    const at = (i: number) => -1.25 + i * 0.34;
    const on = (x: number) => 0.85 + x * 0.78;
    const offs = [0.42, -0.4, 0.3, -0.34, 0.46, -0.42, 0.32, -0.46, 0.3];
    const gaps = offs.map((o, i) => draw(rect(0.05, Math.abs(o)), k.steel, at(i), on(at(i)) + o / 2)); // resíduos
    const fit = draw(stroke([[-1.45, on(-1.45) - 0.85], [1.65, on(1.65) - 0.85]], 0.15), k.car, 0, 0.85);
    const dots = offs.map((o, i) => draw(disc(0.15), k.white, at(i), on(at(i)) + o));
    return (t, b) => {
      const done = step(b, 0.45, 1); // a reta gira até se ajustar aos pontos
      turn(fit, 0, 0, -0.66 * (1 - done) + Math.sin(t * 1.4) * 0.015);
      gaps.forEach((m) => (pose(m).size.y = Math.max(0.001, step(b, 0.85, 1))));
      const loose = 1 - step(b, 0.1, 0.7);
      dots.forEach((m, i) => shift(m, 0, Math.sin(i * 5.1) * loose * 1.1));
    };
  },
  histogram(k) {
    const draw = pen(k);
    const heights = [0.3, 0.65, 1.2, 1.85, 2.2, 1.75, 1.1, 0.6, 0.3];
    const bars = heights.map((h, i) => draw(rect(0.32, h), i === 4 ? k.white : k.car, -1.6 + i * 0.4, -0.5 + h / 2));
    draw(rounded(3.8, 0.1, 0.05), k.white, 0, -0.62);
    const bell = Array.from({ length: 33 }, (_, i): P => [-1.75 + (i / 32) * 3.5, -0.2 + 2.3 * Math.exp(-(((i / 16 - 1) * 1.75) ** 2))]);
    const curve = [draw(stroke(bell, 0.22), HOLE), draw(stroke(bell, 0.09), k.lamp)];
    const probe = draw(disc(0.15), k.white);
    return (t, b) => {
      bars.forEach((m, i) => grow(m, "y", heights[i], step(b, 0.2 + i * 0.05, 0.45 + i * 0.05)));
      curve.forEach((m) => (pose(m).size.x = Math.max(0.001, step(b, 0.6, 1))));
      const [x, y] = bell[Math.round((0.5 + 0.5 * Math.sin(t * 0.7)) * 32)];
      shift(probe, x * step(b, 0.6, 1), y); // percorre a distribuição
    };
  },
  terminal(k) {
    const draw = pen(k);
    draw(rounded(3.6, 2.7, 0.16), k.car, 0, 0.85);
    draw(rounded(3.38, 2.1, 0.08), HOLE, 0, 0.66);
    [0, 1, 2].forEach((i) => draw(disc(0.1), HOLE, -1.5 + i * 0.32, 1.95));
    draw(stroke([[-0.24, 0.3], [0.14, 0], [-0.24, -0.3]], 0.15), k.white, -1.15, 1.15);
    const cursor = draw(rect(0.5, 0.14), k.white, -0.45, 0.88);
    const widths = [2.7, 2.0, 2.4];
    const lines = widths.map((w, i) => draw(rect(w, 0.14), i === 1 ? k.lamp : k.car, -1.42 + w / 2, 0.42 - i * 0.32));
    return (t, b) => {
      pose(cursor).size.x = Math.sin(t * 6) > 0 ? 1 : 0.001;
      const typed = (t * 0.45) % 2; // digita, espera, limpa
      lines.forEach((m, i) => grow(m, "x", widths[i], step(b, 0.6, 0.9) * step(typed, i * 0.4, 0.38 + i * 0.4)));
    };
  },
  chip(k) {
    const draw = pen(k);
    const pins: { m: THREE.Mesh; x: number; y: number; i: number }[] = [];
    for (let i = 0; i < 5; i++) {
      const o = -0.8 + i * 0.4;
      for (const e of [-1, 1]) {
        pins.push({ m: draw(rect(0.16, 0.5), k.lamp, o, 0.8 + e * 1.4), x: 0, y: e, i });
        pins.push({ m: draw(rect(0.5, 0.16), k.lamp, e * 1.4, 0.8 + o), x: e, y: 0, i });
      }
    }
    draw(rounded(2.3, 2.3, 0.16), k.car, 0, 0.8);
    draw(rounded(1.7, 1.7, 0.1), HOLE, 0, 0.8);
    const spark = draw(star(0.8, 0.22), k.white, 0, 0.8);
    return (t, b) => {
      pins.forEach(({ m, x, y, i }) => {
        const out = Math.max(0, Math.sin(t * 4 - i * 0.9)) * 0.12 + (1 - step(b, 0.3, 0.9)) * 0.9; // sinais entrando
        shift(m, x * out, y * out);
      });
      turn(spark, 0, 0, Math.sin(t * 0.8) * 0.4 + (1 - b) * 3);
      pose(spark).size.setScalar(0.9 + Math.sin(t * 3) * 0.12);
    };
  },
  gears(k) {
    const draw = pen(k);
    const way = -0.62; // direção da engrenagem menor, vista da maior
    const x = -0.6 + Math.cos(way) * 1.79;
    const y = 1.15 + Math.sin(way) * 1.79;
    const big = draw(gear(1.2, 12), k.car, -0.6, 1.15);
    const small = draw(gear(0.8, 8), k.white, x, y);
    return (t, b) => {
      const a = t * 0.5 + b * 3;
      turn(big, 0, 0, way - (0.34 / 12) * Math.PI * 2 + a);
      turn(small, 0, 0, way + Math.PI - (0.84 / 8) * Math.PI * 2 - a * 1.5); // dente no vão da outra
      shift(small, (1 - step(b, 0.3, 0.9)) * 1.2, 0); // engrena com a rolagem
    };
  },
};
