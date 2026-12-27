import * as THREE from "three";

// O carro: "Car Concept", da Khronos (CC BY 4.0), simplificado por scripts/build-car.mjs. Crédito em public/car.LICENSE.txt.
export type CarModel = { wheels: [number, number, number][]; parts: { piece: string; color: string; geometry: THREE.BufferGeometry }[] };

export async function loadCar(): Promise<CarModel> {
  const response = await fetch("/car.bin");
  if (!response.ok) throw new Error(`car.bin: ${response.status}`);
  const data = await response.arrayBuffer();
  const size = new DataView(data).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, size)));
  const start = 4 + size;
  return {
    wheels: head.wheels,
    parts: head.parts.map((p: { piece: string; color: string; vertices: number; indices: number; position: number; normal: number; index: number }) => {
      const geometry = new THREE.BufferGeometry();
      const position = Float32Array.from(new Int16Array(data, start + p.position, p.vertices * 3), (v) => (v / 32767) * head.scale);
      geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
      geometry.setAttribute("normal", new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Int8Array(data, start + p.normal, p.vertices * 4), 4), 3, 0, true));
      geometry.setIndex(new THREE.BufferAttribute(new Uint16Array(data, start + p.index, p.indices), 1));
      return { piece: p.piece, color: p.color, geometry };
    }),
  };
}
