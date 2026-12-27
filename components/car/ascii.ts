import * as THREE from "three";

// Desenha a cena em uma textura e a reimprime como caracteres.

const RAMP = " .,:;-=+*x%#@";

function atlas() {
  const c = document.createElement("canvas");
  const w = 32;
  const h = 54;
  c.width = w * RAMP.length;
  c.height = h;
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff";
  g.font = "bold 50px Consolas, Menlo, 'DejaVu Sans Mono', monospace";
  g.textAlign = "center";
  g.textBaseline = "middle";
  for (let i = 0; i < RAMP.length; i++) g.fillText(RAMP[i], i * w + w / 2, h / 2 + 2);
  const t = new THREE.CanvasTexture(c);
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  return t;
}

const FRAGMENT = /* glsl */ `
uniform sampler2D scene, glyphs;
uniform vec2 res, cell;
uniform vec3 accent;
uniform float glitch, tick, time, px;
const float N = ${RAMP.length.toFixed(1)};
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }

void main() {
  vec2 p = gl_FragCoord.xy;
  vec2 id = floor(p / cell);
  // glitch: faixas de linhas deslizam para os lados
  float band = floor(id.y / 3.0);
  float slip = step(1.0 - glitch * 0.6, hash(vec2(band, tick)));
  vec2 from = id;
  from.x += slip * floor((hash(vec2(tick, band)) - 0.5) * 44.0 * glitch);

  vec4 s = vec4(0.0);
  for (int i = 0; i < 4; i++) {
    vec2 o = vec2(i < 2 ? 0.3 : 0.7, (i == 0 || i == 2) ? 0.3 : 0.7);
    s += texture2D(scene, (from + o) * cell / res) * 0.25;
  }
  float top = max(s.r, max(s.g, s.b));
  float v = pow(top, 0.42);
  float n = hash(id + 0.5);
  float index = floor(clamp(v, 0.0, 0.999) * N);
  vec3 color = s.rgb / max(top, 0.001) * (0.35 + 0.65 * v);

  if (s.a < 0.25) {
    // fundo: ondas lentas de caracteres, quase da cor do preto
    vec2 q = id * cell / px * 0.0045;
    float f = sin(q.x * 1.3 + time * 0.22 + sin(q.y * 1.9 - time * 0.16) * 1.5) + sin(q.y * 1.5 - q.x * 0.7 + time * 0.13);
    float wave = smoothstep(0.1, 1.0, sin(f * 2.4 + time * 0.3));
    index = floor(wave * 8.0);
    color = accent * (0.02 + 0.06 * wave + 0.25 * glitch * wave);
  } else if (hash(id + tick) < glitch * 0.35) {
    index = floor(hash(id * 1.7 + tick) * N);
  }
  color = mix(color, accent, slip * step(0.5, n) * step(0.25, s.a));

  vec2 local = fract(p / cell);
  float mask = texture2D(glyphs, vec2((index + local.x) / N, local.y)).a;
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
  // Objeto: opaco, tampa o que está atrás. Fundo: alfa zero = luz somada à página, some sobre letras brancas.
  gl_FragColor = vec4(gl_FragColor.rgb * mask, step(0.25, s.a));
}`;

export function createAscii(renderer: THREE.WebGLRenderer) {
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const glyphs = atlas();
  const uniforms = {
    scene: { value: target.texture },
    glyphs: { value: glyphs },
    res: { value: new THREE.Vector2(1, 1) },
    cell: { value: new THREE.Vector2(7, 12) },
    accent: { value: new THREE.Color() },
    glitch: { value: 0 },
    tick: { value: 0 },
    time: { value: 0 },
    px: { value: 1 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: "void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: FRAGMENT,
    blending: THREE.NoBlending,
    depthTest: false,
    depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  const screen = new THREE.Scene().add(quad);
  const camera = new THREE.Camera();

  return {
    uniforms,
    resize(width: number, height: number, small: boolean) {
      const dpr = renderer.getPixelRatio();
      target.setSize(Math.floor(width * dpr), Math.floor(height * dpr));
      uniforms.px.value = dpr;
      uniforms.res.value.set(target.width, target.height);
      uniforms.cell.value.set((small ? 3.25 : 5) * dpr, (small ? 5.5 : 8.5) * dpr);
    },
    render(scene: THREE.Scene, view: THREE.Camera) {
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(scene, view);
      renderer.setRenderTarget(null);
      renderer.render(screen, camera);
    },
    dispose() {
      target.dispose();
      glyphs.dispose();
      material.dispose();
      quad.geometry.dispose();
    },
  };
}
