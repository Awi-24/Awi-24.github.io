import * as THREE from "three";

// Superfícies curvas de um cupê fastback genérico. Tudo sai de poucas curvas:
// a linha de cintura, a linha do teto e a largura; cada painel é um recorte delas.

type P3 = [number, number, number];

export const WHEELS = [1.42, -1.32]; // posição dos eixos em x
export const WHEEL_Y = 0.36;
const ARCH = 0.435;
const FLOOR = 0.3;

// Hermite por pontos (x decrescente, da frente para trás)
function curve(points: [number, number][]) {
  const slope = points.map((_, i) => {
    const a = points[Math.max(0, i - 1)];
    const b = points[Math.min(points.length - 1, i + 1)];
    return (b[1] - a[1]) / (b[0] - a[0]);
  });
  return (x: number) => {
    let i = 0;
    while (i < points.length - 2 && x < points[i + 1][0]) i++;
    const [x0, y0] = points[i];
    const [x1, y1] = points[i + 1];
    const h = x1 - x0;
    const t = Math.min(1, Math.max(0, (x - x0) / h));
    const t2 = t * t;
    const t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * slope[i] + (3 * t2 - 2 * t3) * y1 + (t3 - t2) * h * slope[i + 1];
  };
}

export const belt = curve([[2.3, 0.78], [1.9, 0.87], [1.3, 0.93], [0.75, 0.96], [0, 0.95], [-0.6, 0.97], [-1.3, 1.05], [-1.9, 1.04], [-2.3, 0.99]]);
const roof = curve([[0.85, 0.97], [0.5, 1.2], [0.12, 1.38], [-0.3, 1.44], [-0.75, 1.42], [-1.3, 1.27], [-1.95, 1.05]]);

const ends = (x: number) => THREE.MathUtils.smoothstep(Math.abs(x), 1, 2.3);
// Bico e traseira arredondados quando vistos de cima.
const bend = ([x, y, z]: P3): P3 => [x - Math.sign(x) * 0.26 * (z / 0.9) ** 2 * ends(x), y, z];

export function sideZ(x: number, y: number) {
  const s = Math.min(1, Math.max(0, (y - FLOOR) / (belt(x) - FLOOR)));
  const flare = WHEELS.reduce((sum, c) => sum + Math.exp(-(((x - c) / 0.42) ** 2)), 0) * 0.05 * Math.sin(Math.PI * (0.15 + 0.8 * s));
  return 0.9 * (1 - 0.08 * ends(x)) * (0.93 + 0.07 * Math.sin(Math.PI * (0.12 + 0.75 * s))) + flare;
}
const cabinZ = (x: number, y: number) => THREE.MathUtils.lerp(0.81, 0.56, Math.min(1, Math.max(0, (y - 0.97) / 0.47))) * (1 - 0.1 * ends(x));

function low(x: number) {
  for (const c of WHEELS) {
    const d = Math.abs(x - c);
    if (d < ARCH) return Math.max(FLOOR, WHEEL_Y + Math.sqrt(ARCH * ARCH - d * d));
  }
  return FLOOR + 0.05 * ends(x);
}

// Malha a partir de uma função (u, v) -> ponto
export function patch(f: (u: number, v: number) => P3, nu = 24, nv = 10) {
  const g = new THREE.PlaneGeometry(1, 1, nu, nv);
  const p = g.attributes.position;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) p.setXYZ(j * (nu + 1) + i, ...bend(f(i / nu, j / nv)));
  g.computeVertexNormals();
  return g;
}
const mix = THREE.MathUtils.lerp;

export const sidePanel = (from: number, to: number, side: number) =>
  patch((u, v) => {
    const x = mix(from, to, u);
    const y = mix(low(x), belt(x), v);
    return [x, y, side * sideZ(x, y)];
  }, Math.ceil((from - to) * 44), 12);

// degrau entre a lateral e a base dos vidros
export const shoulder = (from: number, to: number, side: number) =>
  patch((u, v) => {
    const x = mix(from, to, u);
    return [x, belt(x) + 0.012 * v, side * mix(sideZ(x, belt(x)), cabinZ(x, 0.97) - 0.01, v)];
  }, 24, 2);

// parede da cabine: vidro lateral ou coluna traseira
export const cabinSide = (from: number, to: number, side: number, inset = 0) =>
  patch((u, v) => {
    const x = mix(from, to, u);
    const y = mix(belt(x) + inset, Math.max(belt(x) + inset, roof(x) - inset), v);
    return [x, y, side * (cabinZ(x, y) - inset * 0.3)];
  }, 28, 6);

// faixa do teto entre dois x: para-brisa, teto, vidro traseiro
export const cabinTop = (from: number, to: number, width = 1, lift = 0) =>
  patch((u, v) => {
    const x = mix(from, to, u);
    const w = cabinZ(x, roof(x)) * width;
    const z = mix(-w, w, v);
    return [x, roof(x) + lift + 0.05 * (1 - (z / cabinZ(x, roof(x))) ** 2) * Math.min(1, (0.9 - x) * 3), z];
  }, 24, 14);

export const roofRail = (side: number) => {
  const pts = Array.from({ length: 24 }, (_, i) => {
    const x = mix(0.84, -1, i / 23);
    return new THREE.Vector3(x, roof(x), side * cabinZ(x, roof(x)));
  });
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.028, 6);
};

// capô e tampa traseira
export const deck = (from: number, to: number, bulge: number) =>
  patch((u, v) => {
    const x = mix(from, to, u);
    const w = sideZ(x, belt(x));
    const z = mix(-w, w, v);
    const scoop = bulge * Math.exp(-((z / 0.3) ** 4)) * Math.sin(Math.PI * Math.min(1, u * 1.15)) ** 0.5;
    return [x, belt(x) + 0.055 * (1 - (z / w) ** 2) + (scoop || 0), z];
  }, 28, 28);

// frente e traseira; `out` empurra para fora
export const fascia = (x: number, y0: number, y1: number, width: number, out = 0) =>
  patch((u, v) => {
    const y = mix(y0, y1, v);
    const w = sideZ(x, y) * width;
    return [x + Math.sign(x) * (out - 0.09 * ((y - 0.62) / 0.3) ** 2), y, mix(-w, w, u)];
  }, 28, 8);

// x real da superfície da frente/traseira em um dado (y, z), para encaixar faróis e lanternas
export const endX = (x: number, y: number, z: number) => bend([x - Math.sign(x) * 0.09 * ((y - 0.62) / 0.3) ** 2, y, z])[0];

export function tire() {
  const w = 0.13;
  const pts = [[0.235, -w], [0.32, -w], [0.352, -w * 0.72], [0.36, -w * 0.3], [0.36, w * 0.3], [0.352, w * 0.72], [0.32, w], [0.235, w]];
  return new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 40);
}

// aro com cinco raios duplos
export function rim() {
  const s = new THREE.Shape().absarc(0, 0, 0.25, 0, Math.PI * 2, false) as THREE.Shape;
  for (let i = 0; i < 5; i++) {
    const a = ((i + 0.5) / 5) * Math.PI * 2;
    const hole = new THREE.Path();
    hole.moveTo(Math.cos(a) * 0.09, Math.sin(a) * 0.09);
    hole.lineTo(Math.cos(a - 0.42) * 0.215, Math.sin(a - 0.42) * 0.215);
    hole.absarc(0, 0, 0.215, a - 0.42, a + 0.42, false);
    hole.closePath();
    s.holes.push(hole);
  }
  return new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false, curveSegments: 40 });
}
