"use client";

import { useEffect, useRef, type ReactNode } from "react";
import Link from "next/link";
import { Anybody, Martian_Mono } from "next/font/google";
import { useLanguage } from "@/lib/i18n";
import { CERTS, DEGREE, EMAIL, FORD, GITHUB, LINKEDIN, PROJECTS, RESEARCH, STACK, type T } from "@/lib/portfolio";
import { createDodge, Dodge } from "@/components/car/dodge";
import type { CarScene, PartId, ShapeId, Slot } from "@/components/car/scene";
import s from "./home.module.css";

const display = Anybody({ subsets: ["latin"], variable: "--display", axes: ["wdth"] });
const mono = Martian_Mono({ subsets: ["latin"], variable: "--mono", axes: ["wdth"] });

// Ordem das seções = ordem dos estados em components/car/scene.ts
const SECTIONS: { id: string; part?: PartId; nav?: T }[] = [
  { id: "inicio" },
  { id: "ford", part: "floor", nav: { pt: "Ford", en: "Ford" } },
  { id: "pesquisa", part: "lights", nav: { pt: "Pesquisa", en: "Research" } },
  { id: "projetos", part: "body", nav: { pt: "Projetos", en: "Projects" } },
  { id: "stack", part: "engine", nav: { pt: "Stack", en: "Stack" } },
  { id: "formacao", part: "wheels", nav: { pt: "Formação", en: "Education" } },
  { id: "contato", nav: { pt: "Contato", en: "Contact" } },
];

// Embaralha o título até ele "decodificar". Para sozinho se o React trocar o texto (idioma).
function decode(el: Element | null) {
  const node = el?.firstChild;
  if (!(node instanceof Text)) return;
  const final = node.data;
  let shown = final;
  let step = 0;
  const box = el!.parentElement!;
  box.style.height = `${box.offsetHeight}px`; // o texto embaixo não se mexe enquanto o título embaralha
  const stop = () => {
    clearInterval(timer);
    box.style.height = "";
  };
  const timer = setInterval(() => {
    if (node.data !== shown) return stop();
    step += 1;
    const done = Math.floor(step * Math.max(1, final.length / 14));
    // troca letras só dentro da própria palavra: a largura não muda, então a linha não quebra em outro lugar
    shown = final.slice(0, done) + final.slice(done).replace(/\S+/g, (w) => Array.from(w).sort(() => Math.random() - 0.5).join(""));
    node.data = shown;
    if (done >= final.length) stop();
  }, 35);
}

// Ajusta o corpo dos títulos para ocupar a largura inteira, em qualquer idioma.
function fitTitles(root: HTMLElement) {
  root.querySelectorAll<HTMLElement>("[data-fit]").forEach((el) => {
    el.style.fontSize = "100px";
    const text = el.firstElementChild as HTMLElement;
    const size = (100 * el.clientWidth) / text.offsetWidth;
    el.style.fontSize = `${Math.min(size, window.innerHeight * 0.4)}px`;
  });
}

function Title({ children, stretch }: { children: string; stretch: number }) {
  return (
    <h2 data-fit className={s.title} style={{ fontStretch: `${stretch}%` }}>
      <span>{children}</span>
    </h2>
  );
}

// Bloco de texto solto na página. `side` é onde o texto fica; o objeto vai para o lado oposto.
function Item(p: { path: string; title: string; note?: string; shape?: ShapeId; index: number; short?: boolean; children: ReactNode }) {
  const left = p.index % 2 === 0;
  return (
    <article className={s.item} data-side={left ? 1 : -1} data-shape={p.shape} data-place={p.index % 4} data-short={p.short}>
      <div className={s.slot} data-slot aria-hidden="true" />
      <div className={s.text}>
        <p className={s.path} aria-hidden="true">+--[ {p.path} ]</p>
        <h3><span data-decode>{p.title}</span></h3>
        {p.note && <p className={s.note}>{p.note}</p>}
        {p.children}
      </div>
    </article>
  );
}

// Itens que dividem a tela, cada um com o seu objeto. No celular voltam a ser um por vez.
type Layout = "stage" | "duo" | "diagonal" | "trio" | "wall";
function Group({ layout, children }: { layout: Layout; children: ReactNode }) {
  return <div className={s.group} data-group data-layout={layout} data-side={0}>{children}</div>;
}

export default function Home() {
  const { lang, toggle } = useLanguage();
  const t = (pair: T) => pair[lang];
  const canvas = useRef<HTMLCanvasElement>(null);
  const main = useRef<HTMLElement>(null);
  const meter = useRef<HTMLSpanElement>(null);
  const car = useRef<CarScene | null>(null);
  const dodge = useRef<ReturnType<typeof createDodge> | null>(null);

  useEffect(() => {
    const fit = () => {
      if (!main.current) return;
      fitTitles(main.current);
      dodge.current ??= createDodge(main.current, window.matchMedia("(prefers-reduced-motion: reduce)").matches);
      dodge.current.measure();
    };
    fit();
    document.fonts.ready.then(fit);
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [lang]);

  useEffect(() => {
    let cancelled = false;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const sections = Array.from(main.current!.querySelectorAll("[data-section]"));
    // Um critério só para tudo: vale o bloco cujo texto está mais perto do centro da área de leitura.
    const blocks = Array.from(main.current!.querySelectorAll<HTMLElement>("[data-side]")).map((el) => ({
      el,
      texts: el.matches("[data-shape]") ? [el.querySelector("h3")!, el.lastElementChild!.lastElementChild!] : Array.from(el.children),
      // no computador vale o grupo inteiro; no celular, cada item dele
      only: el.matches("[data-group]") ? "wide" : el.closest("[data-group]") ? "narrow" : null,
      reading: {
        section: sections.indexOf(el.closest("[data-section]")!),
        shape: (el.dataset.shape as ShapeId) ?? null,
        slots: el.matches("[data-group]")
          ? Array.from(el.querySelectorAll<HTMLElement>("[data-shape]"), (x) => ({ shape: x.dataset.shape, el: x.querySelector("[data-slot]") }) as Slot)
          : undefined,
        side: Number(el.dataset.side),
        low: Number(el.dataset.low ?? 0),
      },
    }));
    let current: (typeof blocks)[number] | undefined;

    // Parou entre dois blocos: segue até o próximo no sentido da rolagem, para nunca sobrar meia composição na tela.
    // (O scroll-snap do CSS não olha o sentido: um toque curto na roda voltaria para trás.)
    let from = window.scrollY;
    function settle() {
      const vh = window.innerHeight;
      const y = window.scrollY;
      const down = y >= from;
      from = y;
      if (still || window.innerWidth < 900) return;
      const end = document.documentElement.scrollHeight - vh;
      const stops = [0];
      for (const { el, only } of blocks) {
        if (only === "narrow") continue;
        const r = el.getBoundingClientRect();
        const top = r.top + y;
        const title = !el.dataset.shape && el.dataset.low; // abertura de seção: encosta no topo
        if (!title && r.height > vh * 1.15 && r.top < 0 && r.bottom > vh) return; // bloco maior que a tela: leitura livre
        stops.push(Math.min(end, Math.max(0, title ? top : top + (r.height - vh) / 2)));
      }
      const near = stops.reduce((a, b) => (Math.abs(b - y) < Math.abs(a - y) ? b : a));
      const ahead = down ? stops.find((x) => x > y) : stops.findLast((x) => x < y);
      const goal = Math.abs(near - y) < vh * 0.12 ? near : (ahead ?? near);
      if (Math.abs(goal - y) > 2) window.scrollTo({ top: goal, behavior: "smooth" });
      from = goal;
    }

    function onScroll() {
      const vh = window.innerHeight;
      const total = document.documentElement.scrollHeight - vh;
      const filled = Math.round((window.scrollY / Math.max(1, total)) * 16);
      if (meter.current) meter.current.textContent = `[${"#".repeat(filled)}${".".repeat(16 - filled)}]`;

      // no celular o objeto ocupa o topo da tela
      const wide = window.innerWidth >= 900;
      const line = vh * (wide ? 0.5 : 0.7);
      const distance = (b: (typeof blocks)[number]) => {
        const top = b.texts[0].getBoundingClientRect().top;
        const bottom = b.texts[b.texts.length - 1].getBoundingClientRect().bottom;
        return Math.max(top - line, line - bottom, 0);
      };
      const next = blocks.filter((b) => b.only !== (wide ? "narrow" : "wide")).reduce((a, b) => (distance(b) < distance(a) ? b : a));
      const top = next.texts[0].getBoundingClientRect().top;
      const bottom = next.texts[next.texts.length - 1].getBoundingClientRect().bottom;
      const below = ((top + bottom) / 2 - line) / vh; // quanto falta para o texto chegar ao centro
      car.current?.setReading({ ...next.reading, build: Math.min(1, Math.max(0, 1 - (below - 0.04) / 0.32)) });
      if (next !== current) {
        current = next;
        if (!still) next.el.querySelectorAll("[data-decode]").forEach(decode);
      }
    }

    import("@/components/car/scene")
      .then(({ createCarScene }) => {
        if (cancelled || !canvas.current) return;
        car.current = createCarScene(canvas.current, {
          reducedMotion: still,
          onFrame: (b) => dodge.current?.update(b),
          onPick: (part) => document.getElementById(SECTIONS.find((x) => x.part === part)!.id)?.scrollIntoView(),
        });
        onScroll();
      })
      .catch((e) => console.warn("Cena 3D indisponível (sem WebGL?)", e)); // a página continua legível sem ela

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    document.addEventListener("scrollend", settle);
    return () => {
      cancelled = true;
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      document.removeEventListener("scrollend", settle);
      car.current?.dispose();
      car.current = null;
    };
  }, []);

  const [job, internship] = FORD;
  const ford = job.items.filter((x) => x.shape).map((x, i) => (
    <Item key={x.en} index={i + 1} path={`ford/${x.shape}`} title={t(x.title!)} shape={x.shape}>
      <p>{t(x)}</p>
    </Item>
  ));
  const research = RESEARCH.map((r, i) => (
    <Item key={r.title.en} index={i} path={`${t({ pt: "pesquisa", en: "research" })}/${r.shape}`} title={t(r.title)} shape={r.shape}>
      <p>{t(r.text)}</p>
    </Item>
  ));
  const projects = PROJECTS.map((p, i) => (
      <Item key={p.name} index={i + 1} path={`${t({ pt: "projetos", en: "projects" })}/${p.name.toLowerCase().replace(" ", "-")}`} title={p.name} note={p.note && t(p.note)} shape={p.shape}>
        <div className={s.about}>
          <img src={p.icon} alt="" width={72} height={72} loading="lazy" data-light={p.light} />
          <p>{t(p.text)}</p>
        </div>
        {(p.page || p.repo) && (
          <p className={s.links}>
            {p.page && <Link href={p.page} aria-label={`${t({ pt: "Conhecer", en: "See" })} ${p.name}`}>{t({ pt: "Conhecer", en: "See it" })}</Link>}
            {p.repo && <a href={p.repo} aria-label={`${p.name}: ${t({ pt: "código no GitHub", en: "code on GitHub" })}`}>{t({ pt: "Código", en: "Code" })}</a>}
          </p>
        )}
      </Item>
    ));
  const certs = CERTS.map((c, i) => (
    <Item key={c.name} short index={i} path={`${t({ pt: "certificados", en: "certificates" })}/${c.shape}`} title={c.name} note={`${c.by}, ${c.year}`} shape={c.shape}>
      <p>{t(c.text)}</p>
    </Item>
  ));

  return (
    <main
      ref={main}
      lang={lang === "pt" ? "pt-BR" : "en"}
      className={`${display.variable} ${mono.variable} ${s.page}`}
    >
      <style>{`html{scroll-behavior:smooth}body{background:#000}@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}`}</style>

      <header className={s.bar}>
        <nav aria-label={t({ pt: "Seções", en: "Sections" })} className={s.nav}>
          {SECTIONS.map((x) => x.nav && <a key={x.id} href={`#${x.id}`}>{t(x.nav)}</a>)}
        </nav>
        <span ref={meter} className={s.meter} aria-hidden="true" />
        <button type="button" className={s.lang} onClick={toggle}>{lang === "pt" ? "English" : "Português"}</button>
      </header>

      <div className={s.stage}>
        <canvas ref={canvas} aria-hidden="true" />
      </div>

      <section id="inicio" data-section data-side={0} data-low={0.08} className={s.hero}>
        <h1 aria-label="Adrian Widmer">
          <span data-text="Adrian" aria-hidden="true">Adrian</span>
          <span data-text="Widmer" aria-hidden="true">Widmer</span>
        </h1>
        {/* o mesmo nome, só o contorno, por cima do carro */}
        <div className={s.outline} aria-hidden="true">
          <span>Adrian</span>
          <span>Widmer</span>
        </div>
        <div className={s.heroFoot}>
          <p>
            <Dodge>{t({
              pt: "Engenheiro de software na Ford, com foco em IA aplicada: LLMs, RAG e assistentes dentro de ferramentas usadas no dia a dia. Tenho experiência com machine learning, automação e engenharia de dados, faço pesquisa e publico meus próprios apps.",
              en: "Software engineer at Ford, focused on applied AI: LLMs, RAG and assistants inside tools people use every day. I have experience with machine learning, automation and data engineering, do research and ship my own apps.",
            })}</Dodge>
          </p>
        </div>
      </section>

      <section id="ford" data-section className={s.section}>
        <div className={s.intro} data-side={1} data-low={0.14}>
          <Title stretch={150}>Ford</Title>
          <div className={s.lead}>
            <p>
              {t({
                pt: "O assoalho. Trabalho no time de Underbody Systems, a parte do carro que ninguém vê e que segura todo o resto.",
                en: "The floor. I work with the Underbody Systems team, on the part of the car nobody sees and everything else sits on.",
              })}
            </p>
            <h3>{t(job.role)}</h3>
            <p className={s.note}>{t(job.when)}</p>
          </div>
        </div>
        <Group layout="stage">{ford.slice(0, 1)}</Group>
        {ford[1]}
        <Group layout="duo">{ford.slice(2)}</Group>
        <div className={s.around} data-side={0}>
          {job.items.filter((x) => !x.shape).map((x) => (
            <div key={x.en}>
              <h3>{t(x.title!)}</h3>
              <p>{t(x)}</p>
            </div>
          ))}
          <div>
            <h3>{t(internship.role)}</h3>
            <p className={s.note}>{t(internship.when)}</p>
            <p>{t(internship.items[0])}</p>
          </div>
        </div>
      </section>

      <section id="pesquisa" data-section className={s.section}>
        <div className={`${s.intro} ${s.right}`} data-side={-1} data-low={0.14}>
          <Title stretch={62}>{t({ pt: "Pesquisa", en: "Research" })}</Title>
          <div className={s.lead}>
            <p>
              {t({
                pt: "Os faróis. Fui pesquisador no SENAI CIMATEC de 2022 a 2026, quase sempre procurando sinal onde é difícil enxergar.",
                en: "The headlights. I was a researcher at SENAI CIMATEC from 2022 to 2026, mostly looking for signal where it's hard to see.",
              })}
            </p>
          </div>
        </div>
        <Group layout="trio">{research.slice(0, 3)}</Group>
        {research[3]}
      </section>

      <section id="projetos" data-section className={s.section}>
        <div className={s.intro} data-side={1} data-low={0.14}>
          <Title stretch={90}>{t({ pt: "Projetos", en: "Projects" })}</Title>
          <div className={s.lead}>
            <p>
              {t({ pt: "A lataria. É o que dá para ver de fora, e quase tudo aqui dá para abrir e usar.", en: "The bodywork. It's what you see from outside, and most of it you can open and use." })}
            </p>
          </div>
        </div>
        <Group layout="stage">{projects.slice(0, 1)}</Group>
        <Group layout="diagonal">{projects.slice(1, 3)}</Group>
        <Group layout="trio">{projects.slice(3)}</Group>
      </section>

      <section id="stack" data-section className={s.section}>
        <div className={`${s.intro} ${s.right}`} data-side={-1} data-low={0.14}>
          <Title stretch={150}>Stack</Title>
          <div className={s.lead}>
            <p>{t({ pt: "O motor. As ferramentas que uso para fazer as coisas andarem.", en: "The engine. The tools I use to make things move." })}</p>
          </div>
        </div>
        <div className={s.around} data-side={0}>
          {STACK.map((g) => (
            <div key={g.name.en}>
              <h3>{t(g.name)}</h3>
              <p>{t(g.items)}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="formacao" data-section className={s.section}>
        <div className={s.intro} data-side={1} data-low={0.14}>
          <Title stretch={50}>{t({ pt: "Formação", en: "Education" })}</Title>
          <div className={s.lead}>
            <p>
              {t({
                pt: "As rodas. Engenharia da Computação no SENAI CIMATEC, de 2021 a 2026, do Verilog em FPGA à visão computacional.",
                en: "The wheels. Computer Engineering at SENAI CIMATEC, 2021 to 2026, from Verilog on FPGAs to computer vision.",
              })}
            </p>
          </div>
        </div>
        <div className={s.around} data-side={0}>
          {DEGREE.map((d) => (
            <div key={d.name.en}>
              <h3>{t(d.name)}</h3>
              <p>{t(d.text)}</p>
            </div>
          ))}
        </div>
        <Group layout="trio">{certs.slice(0, 3)}</Group>
        <Group layout="duo">{certs.slice(3, 5)}</Group>
        <Group layout="wall">{certs.slice(5)}</Group>
      </section>

      <section id="contato" data-section className={s.section}>
        <div className={`${s.intro} ${s.right}`} data-side={-1} data-low={0.14}>
          <Title stretch={75}>{t({ pt: "Tudo no lugar", en: "All together" })}</Title>
          <div className={s.lead}>
            <p>
              {t({
                pt: "Moro em Salvador e tenho cidadania brasileira e suíça, então também posso trabalhar na União Europeia. Me escreva.",
                en: "I live in Salvador, Brazil, and hold Brazilian and Swiss citizenship, so I can also work in the EU. Write to me.",
              })}
            </p>
            <p className={s.links}>
              <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
              <a href={LINKEDIN}>LinkedIn</a>
              <a href={GITHUB}>GitHub</a>
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
