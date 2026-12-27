import type { Bounds } from "./scene";

// Texto em letras soltas, para que desviem do carro. Leitores de tela recebem a frase inteira.
export function Dodge({ children }: { children: string }) {
  return (
    <>
      <span className="sr-only">{children}</span>
      <span aria-hidden="true">
        {children.split(" ").map((word, i) => (
          <span key={i}>
            <span style={{ display: "inline-block", whiteSpace: "nowrap" }}>
              {Array.from(word, (c, j) => (
                <span key={j} data-letter style={{ display: "inline-block" }}>{c}</span>
              ))}
            </span>{" "}
          </span>
        ))}
      </span>
    </>
  );
}

const TOUCH = 1.08; // onde o carro encosta, em raios da elipse
const DEEP = 0.9; // daqui para dentro a letra já saiu da frente por completo

// Arremessa para fora do carro uma letra atingida. `seed` (0 a 1) dá a cada uma o seu rumo.
// Antes do contato não faz nada, então o texto parado fica intacto.
export function push(x: number, y: number, b: Bounds, seed: number): [number, number, number] {
  const nx = (x - b.x) / b.rx;
  const ny = (y - b.y) / b.ry;
  const r = Math.hypot(nx, ny);
  if (r >= TOUCH) return [0, 0, 0];
  const t = Math.min(1, (TOUCH - r) / (TOUCH - DEEP));
  const hit = t * t * (3 - 2 * t);
  const angle = Math.atan2(ny, nx) + (seed - 0.5) * 0.9;
  const out = 1.14 + ((seed * 7.3) % 1) * 0.4;
  return [(b.x + Math.cos(angle) * out * b.rx - x) * hit, (b.y + Math.sin(angle) * out * b.ry - y) * hit, hit];
}

export function createDodge(root: HTMLElement, instant: boolean) {
  let letters: { el: HTMLElement; x: number; y: number; dx: number; dy: number; turn: number; seed: number }[] = [];

  function measure() {
    const els = Array.from(root.querySelectorAll<HTMLElement>("[data-letter]"));
    els.forEach((el) => (el.style.transform = ""));
    letters = els.map((el, i) => {
      const r = el.getBoundingClientRect();
      return { el, x: r.left + r.width / 2, y: r.top + r.height / 2 + window.scrollY, dx: 0, dy: 0, turn: 0, seed: (i * 0.618) % 1 };
    });
  }

  function update(b: Bounds) {
    const scroll = window.scrollY;
    if (scroll > window.innerHeight * 1.5) return;
    const wide = window.innerWidth >= 900; // no celular o texto não cruza o carro
    const force = Math.min(1, scroll / (window.innerHeight * 0.08)); // no topo da página o texto fica intacto
    for (const l of letters) {
      let [tx, ty, hit] = wide ? push(l.x, l.y - scroll, b, l.seed) : [0, 0, 0];
      tx *= force;
      ty *= force;
      hit *= force;
      tx = Math.min(window.innerWidth - 30, Math.max(14, l.x + tx)) - l.x;
      const mx = tx - l.dx;
      const my = ty - l.dy;
      if (Math.abs(mx) + Math.abs(my) < 0.05) continue;
      const k = instant ? 1 : 0.16;
      l.dx += mx * k;
      l.dy += my * k;
      l.turn += (hit * (l.seed - 0.5) * 300 - l.turn) * k;
      l.el.style.transform = `translate(${l.dx.toFixed(1)}px, ${l.dy.toFixed(1)}px) rotate(${l.turn.toFixed(1)}deg)`;
    }
  }

  return { measure, update };
}
