import * as THREE from "three";

// Desenha a cena em uma textura e a reimprime como caracteres.

const RAMP = " .,:;-=+*x%#@"; // do vazio ao cheio
const CHARS = RAMP + "01" + "|/-\\"; // os bits do fundo de Formação e os traços do contorno

function atlas() {
  const c = document.createElement("canvas");
  const w = 32;
  const h = 54;
  c.width = w * CHARS.length;
  c.height = h;
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff";
  g.font = "bold 50px Consolas, Menlo, 'DejaVu Sans Mono', monospace";
  g.textAlign = "center";
  g.textBaseline = "middle";
  for (let i = 0; i < CHARS.length; i++) g.fillText(CHARS[i], i * w + w / 2, h / 2 + 2);
  const t = new THREE.CanvasTexture(c);
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  return t;
}

const FRAGMENT = /* glsl */ `
uniform sampler2D scene, depth, glyphs;
uniform vec2 res, cell;
uniform vec3 accent;
uniform float middle; // distância da câmera ao centro do objeto
uniform float glitch, tick, time, px, scroll, before, after, wipe;
const float N = ${RAMP.length.toFixed(1)};
const float CHARS = ${CHARS.length.toFixed(1)};
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }

// Distância até a câmera no meio de uma célula (câmera de 0,1 a 100).
float far(vec2 id) { return 10.0 / (100.0 - texture2D(depth, (id + 0.5) * cell / res).x * 99.9); }

// Fundo de cada seção: devolve a luz (0 a 1) e o caractere. q em pixels da janela, c a partir do centro.
vec2 field(float k, vec2 id, vec2 q, vec2 size) {
  vec2 c = q - size * 0.5;
  float w = 0.0;
  float glyph = -1.0; // sem caractere próprio: vale o da intensidade
  if (k < 0.5) { // início: ondas
    vec2 a = (q - vec2(0.0, scroll * 0.3)) * 0.0045;
    float f = sin(a.x * 1.3 + time * 0.22 + sin(a.y * 1.9 - time * 0.16) * 1.5) + sin(a.y * 1.5 - a.x * 0.7 + time * 0.13);
    w = smoothstep(0.1, 1.0, sin(f * 2.4 + time * 0.3)) * 0.7;
  } else if (k < 1.5) { // experiência: piso e teto de fábrica, em perspectiva
    float d = abs(c.y) / size.y + 0.02;
    float z = 0.2 / d;
    float x = abs(fract(c.x / size.y * z * 3.6) - 0.5) * 2.0;
    float y = abs(fract(z * 3.2 + time * 0.12 + scroll * 0.0012) - 0.5) * 2.0;
    w = max(smoothstep(0.93 - 0.07 * z, 0.97, x), smoothstep(0.92 - 0.12 * z, 0.97, y)) * smoothstep(0.05, 0.3, d);
  } else if (k < 2.5) { // pesquisa: sonar
    float d = length(c);
    float ring = fract(d / 230.0 - time * 0.16 - scroll * 0.001);
    float echo = 0.35 + 0.65 * smoothstep(-0.2, 0.9, sin(atan(c.y, c.x) * 2.0 + time * 0.35));
    w = pow(ring, 7.0) * echo * smoothstep(0.0, 260.0, d);
  } else if (k < 3.5) { // projetos: código caindo
    float h = hash(vec2(id.x, 7.0));
    float f = fract(q.y / size.y * (0.7 + h) + time * (0.05 + 0.13 * h) + h * 9.0 - scroll * 0.0004);
    w = pow(1.0 - f, 4.0) * step(0.62, hash(vec2(id.x, 3.0)));
    glyph = 1.0 + floor(hash(id + floor(time * 3.0 + h * 5.0)) * (N - 1.0));
  } else if (k < 4.5) { // competências: trilhas de circuito com pulsos
    vec2 a = (q - vec2(0.0, scroll * 0.3)) / 120.0;
    vec2 g = fract(a) - 0.5;
    float h = hash(floor(a) + 11.0);
    float d = h < 0.35 ? min(abs(g.x), abs(g.y)) : abs(abs(g.x + (h < 0.68 ? g.y : -g.y)) - 0.5) * 0.707;
    float pulse = pow(0.5 + 0.5 * sin((a.x + a.y) * 2.2 - time * 1.6 + h), 6.0);
    w = (1.0 - smoothstep(0.03, 0.06, d)) * (0.35 + 0.65 * pulse);
    if (h > 0.8) w = max(w, 1.0 - smoothstep(0.1, 0.13, length(g)));
  } else if (k < 5.5) { // formação: bits
    vec2 a = (q - vec2(0.0, scroll * 0.3)) * 0.006;
    float f = sin(a.x * 1.1 + time * 0.2) + sin(a.y * 1.7 - time * 0.15) + sin((a.x + a.y) * 0.8 + time * 0.1);
    float h = hash(id + 3.0);
    w = smoothstep(0.2, 1.8, f) * (0.35 + 0.65 * h) * step(0.45, hash(floor(id / vec2(1.0, 2.0)) + 0.7));
    glyph = N + step(0.5, hash(id + floor(time * 0.7 + h * 7.0)));
  } else { // contato: tudo converge para o centro
    float d = length(c) / size.y;
    float spoke = floor((atan(c.y, c.x) / 6.2832 + 0.5) * 110.0);
    float h = hash(vec2(spoke, 5.0));
    w = pow(1.0 - fract(d * 0.9 + time * (0.08 + 0.1 * h) + h * 7.0), 5.0) * step(0.45, h) * smoothstep(0.12, 0.6, d);
  }
  return vec2(w, glyph < 0.0 || w < 0.08 ? floor(w * 10.0) : glyph);
}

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
  float v = pow(top, 0.5);
  float n = hash(id + 0.5);
  float index = floor(clamp(v, 0.0, 0.999) * N);
  vec3 color = s.rgb / max(top, 0.001) * (0.35 + 0.65 * v);

  if (s.a < 0.25) {
    // uma varredura em diagonal troca o fundo de uma seção pelo da outra, com a frente acesa
    vec2 size = res / px;
    vec2 q = id * cell / px;
    float at = (q.x / size.x + 1.0 - q.y / size.y) * 0.42 + n * 0.16;
    vec2 bg = field(at < wipe * 1.1 ? after : before, id, q, size);
    float front = (1.0 - smoothstep(0.0, 0.07, abs(at - wipe * 1.1))) * step(0.001, wipe) * step(wipe, 0.999);
    index = mix(bg.y, floor(n * N), step(0.35, front));
    color = accent * (0.015 + 0.17 * bg.x + 0.3 * front + 0.2 * glitch * bg.x);
  } else if (hash(id + tick) < glitch * 0.35) {
    index = floor(hash(id * 1.7 + tick) * N);
  } else {
    // o que está longe escurece
    float d = far(from);
    color *= mix(1.3, 0.3, smoothstep(middle - 2.6, middle + 2.6, d));
    // salto de profundidade entre células vizinhas = borda de uma peça
    float l = far(from + vec2(-1.0, 0.0)), r = far(from + vec2(1.0, 0.0));
    float b = far(from + vec2(0.0, -1.0)), t = far(from + vec2(0.0, 1.0));
    float gap = 2.7 * middle * cell.y / res.y; // proporcional ao tamanho da célula na cena
    if (d - min(min(l, r), min(b, t)) > gap + 1.5 * max(0.0, max(max(l, r), max(b, t)) - d)) {
      index = 0.0; // logo atrás de outra peça: um vão escuro separa as duas
    } else if (max(max(l, r), max(b, t)) - d > gap + 1.5 * max(0.0, d - min(min(l, r), min(b, t)))) {
      // na beirada da peça da frente: um traço que acompanha a borda
      vec2 g = vec2(min(r, d + 1.0) - min(l, d + 1.0), min(t, d + 1.0) - min(b, d + 1.0));
      float turn = mod(atan(g.y, g.x) / 3.14159 * 4.0 + 8.5, 4.0);
      index = N + 2.0 + (turn < 1.0 ? 0.0 : turn < 2.0 ? 3.0 : turn < 3.0 ? 2.0 : 1.0);
      color = mix(color / max(max(color.r, max(color.g, color.b)), 0.001), vec3(1.0), 0.25) * mix(1.0, 0.45, smoothstep(middle - 2.6, middle + 2.6, d));
    }
  }
  color = mix(color, accent, slip * step(0.5, n) * step(0.25, s.a));

  vec2 local = fract(p / cell);
  float mask = texture2D(glyphs, vec2((index + local.x) / CHARS, local.y)).a;
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
  // Objeto: opaco, tampa o que está atrás. Fundo: alfa zero = luz somada à página, some sobre letras brancas.
  gl_FragColor = vec4(gl_FragColor.rgb * mask, step(0.25, s.a));
}`;

export function createAscii(renderer: THREE.WebGLRenderer) {
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  target.depthTexture = new THREE.DepthTexture(1, 1);
  const glyphs = atlas();
  const uniforms = {
    scene: { value: target.texture },
    depth: { value: target.depthTexture },
    middle: { value: 10 },
    glyphs: { value: glyphs },
    res: { value: new THREE.Vector2(1, 1) },
    cell: { value: new THREE.Vector2(7, 12) },
    accent: { value: new THREE.Color() },
    glitch: { value: 0 },
    tick: { value: 0 },
    time: { value: 0 },
    px: { value: 1 },
    scroll: { value: 0 },
    before: { value: 0 },
    after: { value: 0 },
    wipe: { value: 1 },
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
      uniforms.cell.value.set((small ? 3.25 : 4.4) * dpr, (small ? 5.5 : 7.5) * dpr);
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
