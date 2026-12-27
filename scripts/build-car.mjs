// Gera public/car.bin a partir do modelo "Car Concept" (Khronos, CC BY 4.0):
// https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept
// Uso: npm i --no-save meshoptimizer@0.22 && node scripts/build-car.mjs <pasta com CarConcept.gltf e .data.bin>
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
const dir = process.argv[2];
const require = createRequire(pathToFileURL(`${process.argv[3] ?? process.cwd()}/x.js`));
const { MeshoptSimplifier: simplifier } = require("meshoptimizer");
await simplifier.ready;

const g = JSON.parse(readFileSync(`${dir}/CarConcept.gltf`, "utf8"));
const bin = readFileSync(`${dir}/CarConcept.data.bin`);
const SCALE = 0.965;
const SHIFT = 0.23; // centraliza: o modelo é mais comprido para a frente

// nó -> [peça, cor, triângulos que sobram (fração)]
const PLAN = [
  [/^BodyUnderside$/, "floor", "steel", 1],
  [/^Axles$/, "floor", "ink", 1],
  [/^BodyPanelsColor2$/, "floor", "dark", 0.3],
  [/^InteriorSeatsColor/, "cabin", "white", 0.6],
  [/^InteriorSeatsFrame/, "cabin", "ink", 0.25],
  [/^InteriorDash(Mid|Sides)$/, "cabin", "ink", 1],
  [/^InteriorMid$/, "cabin", "dark", 0.4],
  [/^InteriorSteeringWheel0[12]$/, "cabin", "lamp", 0.6],
  [/^Body(Pillars)$/, "roof", "car", 0.5],
  [/^BodyRoofPanel$/, "roof", "dark", 0.4],
  [/^BodyWindshield$/, "roof", "glass", 0.3],
  [/^BodyWindshieldGasket$/, "roof", "dark", 1],
  [/^BodyRearPanelsColor1$/, "rear", "car", 0.4],
  [/^InteriorRear(Hatch|Panels)$/, "rear", "dark", 0.5],
  [/^Body(WindowsRearSides|Rearwindow)$/, "rear", "glass", 0.35],
  [/^BodyTaillightsPanels$/, "rear", "ink", 0.6],
  [/^BodyTaillights$|^BodyTurnsignalsRear$/, "tail", "lamp", 1],
  [/^BodyHood$/, "hood", "car", 0.4],
  [/^BodyHoodInterior01$|^BodyHoodUnder$/, "hood", "dark", 0.4],
  [/^BodyHoodTopgrill$/, "hood", "dark", 0.3],
  [/^BodyHeadlights$/, "lights", "lamp", 1],
  [/^BodyDoor(.)(Color1|MirrorColor1)$/, "door$1", "car", 0.6],
  [/^BodyDoor(.)(Color2|MirrorColor2|WindowGasket)$/, "door$1", "dark", 0.4],
  [/^BodyDoor(.)Window$/, "door$1", "glass", 0.3],
  [/^InteriorDoor(.)0[12]$/, "door$1", "dark", 0.4],
];
// a roda é guardada uma vez, no próprio centro
const WHEEL = [["WheelFrontLRim", "rim", 0.22], ["WheelFrontLBrakeDisc", "disc", 0.5], ["WheelFrontLBrakePad", "pad", 0.12]];

const mul = (a, b) => Array.from({ length: 16 }, (_, i) => [0, 1, 2, 3].reduce((s, k) => s + a[k * 4 + (i % 4)] * b[(i >> 2) * 4 + k], 0));
const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const local = (n) => {
  if (n.matrix) return n.matrix;
  const m = [...I];
  if (n.rotation && Math.abs(n.rotation[3]) < 0.9999) throw new Error(`rotação em ${n.name}`);
  n.translation?.forEach((v, i) => (m[12 + i] = v));
  return m;
};
function read(id) {
  const a = g.accessors[id];
  const v = g.bufferViews[a.bufferView];
  const n = { SCALAR: 1, VEC3: 3 }[a.type];
  const size = { 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
  const step = v.byteStride ?? n * size;
  const out = new Float64Array(a.count * n);
  for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) {
    const at = (v.byteOffset ?? 0) + (a.byteOffset ?? 0) + i * step + k * size;
    out[i * n + k] = size === 2 ? bin.readUInt16LE(at) : a.componentType === 5125 ? bin.readUInt32LE(at) : bin.readFloatLE(at);
  }
  return out;
}

const groups = new Map();
function take(node, matrix, piece, color, keep) {
  for (const p of g.meshes[node.mesh].primitives) {
    const pos = read(p.attributes.POSITION);
    const nor = read(p.attributes.NORMAL);
    // junta vértices repetidos e troca os eixos: a frente (-y) vira +x, a altura (z) vira +y
    const seen = new Map();
    const P = [];
    const N = [];
    const remap = Array.from({ length: pos.length / 3 }, (_, i) => {
      const [x, y, z] = [0, 1, 2].map((r) => matrix[r] * pos[i * 3] + matrix[4 + r] * pos[i * 3 + 1] + matrix[8 + r] * pos[i * 3 + 2] + matrix[12 + r]);
      const [a, b, c] = [0, 1, 2].map((r) => matrix[r] * nor[i * 3] + matrix[4 + r] * nor[i * 3 + 1] + matrix[8 + r] * nor[i * 3 + 2]);
      const key = [x, y, z].map((v) => Math.round(v * 5000)).join() + "/" + [a, b, c].map((v) => Math.round(v * 6)).join();
      if (!seen.has(key)) {
        seen.set(key, P.length / 3);
        P.push(-y * SCALE - SHIFT * (piece !== "wheel"), z * SCALE, -x * SCALE);
        N.push(-b, c, -a);
      }
      return seen.get(key);
    });
    const index = Uint32Array.from(read(p.indices), (i) => remap[i]);
    const [small] = simplifier.simplify(index, Float32Array.from(P), 3, Math.ceil((index.length / 3) * keep) * 3, 0.03);
    const id = `${piece}/${color}`;
    if (!groups.has(id)) groups.set(id, { piece, color, P: [], N: [], I: [] });
    const out = groups.get(id);
    const used = new Map();
    for (const i of small) {
      if (!used.has(i)) {
        used.set(i, out.P.length / 3);
        out.P.push(...P.slice(i * 3, i * 3 + 3));
        out.N.push(...N.slice(i * 3, i * 3 + 3));
      }
      out.I.push(used.get(i));
    }
  }
}
(function walk(ids, parent) {
  for (const id of ids) {
    const n = g.nodes[id];
    const m = id === 0 ? I : mul(parent, local(n));
    for (const [re, piece, color, keep] of PLAN) if (n.mesh !== undefined && re.test(n.name)) take(n, m, n.name.match(re)[0].replace(re, piece), color, keep);
    walk(n.children ?? [], m);
  }
})([0], I);
for (const [name, color, keep] of WHEEL) take(g.nodes.find((n) => n.name === name), I, "wheel", color, keep);
const front = g.nodes.find((n) => n.name === "WheelFrontL");
take(g.nodes[front.children.find((c) => !g.nodes[c].name)], I, "wheel", "tire", 1);

// cabeçalho JSON + posições (int16) + normais (int8, 4 por vértice) + índices (uint16)
const parts = [];
const chunks = [];
let at = 0;
const push = (typed) => {
  const b = Buffer.from(typed.buffer, typed.byteOffset, typed.byteLength);
  const pad = Buffer.alloc((4 - (b.length % 4)) % 4);
  chunks.push(b, pad);
  const from = at;
  at += b.length + pad.length;
  return from;
};
for (const { piece, color, P, N, I } of groups.values()) {
  if (P.length / 3 > 65535) throw new Error(`${piece}/${color} grande demais`);
  parts.push({
    piece, color, vertices: P.length / 3, indices: I.length,
    position: push(Int16Array.from(P, (v) => Math.round((v / 2.5) * 32767))),
    normal: push(Int8Array.from({ length: (N.length / 3) * 4 }, (_, i) => (i % 4 === 3 ? 0 : Math.round(N[(i >> 2) * 3 + (i % 4)] * 127)))),
    index: push(Uint16Array.from(I)),
  });
  const box = [0, 1, 2].map((k) => { const v = P.filter((_, i) => i % 3 === k); return [v.reduce((a, b) => Math.min(a, b)).toFixed(2), v.reduce((a, b) => Math.max(a, b)).toFixed(2)].join("..") });
  console.log(`${piece}/${color}`.padEnd(14), String(I.length / 3).padStart(6), "triângulos", box.join("  "));
}
const wheels = ["WheelFrontL", "WheelFrontR", "WheelRearL", "WheelRearR"].map((name) => { const m = g.nodes.find((n) => n.name === name).matrix; return [-m[13] * SCALE - SHIFT, m[14] * SCALE, -m[12] * SCALE].map((v) => +v.toFixed(3)); });
let head = JSON.stringify({ credit: "Car Concept, Khronos Group, CC BY 4.0, simplificado", scale: 2.5, wheels, parts });
head = head.padEnd(head.length + ((4 - (Buffer.byteLength(head) % 4)) % 4));
const size = Buffer.alloc(4);
size.writeUInt32LE(Buffer.byteLength(head));
writeFileSync("public/car.bin", Buffer.concat([size, Buffer.from(head), ...chunks]));
console.log("total", parts.reduce((s, p) => s + p.indices / 3, 0), "triângulos", at, "bytes", wheels);
