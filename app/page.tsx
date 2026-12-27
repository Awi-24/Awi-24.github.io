"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { Anybody, Martian_Mono } from "next/font/google";
import { useLanguage } from "@/lib/i18n";
import { CERTS, DEGREE, EMAIL, GITHUB, JOBS, LINKEDIN, PROFILE, PROJECTS, RESEARCH, STACK, type Entry, type T } from "@/lib/portfolio";
import { createDodge, Dodge } from "@/components/car/dodge";
import type { CarScene, PartId, ShapeId, Slot } from "@/components/car/scene";
import s from "./home.module.css";

const display = Anybody({ subsets: ["latin"], variable: "--display", axes: ["wdth"] });
const mono = Martian_Mono({ subsets: ["latin"], variable: "--mono", axes: ["wdth"] });

const MAX_WIDTH = 1408; // largura máxima da página, em px: vale para o texto (--max) e para a cena

// Ordem das seções = ordem dos estados em components/car/scene.ts
const SECTIONS: { id: string; part?: PartId; nav?: T }[] = [
  { id: "inicio" },
  { id: "experiencia", part: "floor", nav: { pt: "Experiência", en: "Experience" } },
  { id: "pesquisa", part: "lights", nav: { pt: "Pesquisa", en: "Research" } },
  { id: "projetos", part: "body", nav: { pt: "Projetos", en: "Projects" } },
  { id: "stack", part: "engine", nav: { pt: "Competências", en: "Skills" } },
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
    shown = final.slice(0, done) + final.slice(done).replace(/\S+/g, (w) =>
      Array.from(w).sort(() => Math.random() - 0.5).map((c) => (Math.random() < 0.3 ? "#%&$=+01"[Math.floor(Math.random() * 8)] : c)).join(""));
    node.data = shown;
    if (done >= final.length) stop();
  }, 35);
}

// Digita o texto do bloco, com cursor. O que falta já ocupa o seu lugar, transparente: nada se move, e leitores de tela leem tudo.
function type(root: Element) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const queue: { node: Text; full: string; rest: HTMLSpanElement }[] = [];
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    if (node.data.trim() && !node.parentElement!.closest("[data-decode]")) queue.push({ node, full: node.data, rest: document.createElement("span") });
  }
  for (const { node, full, rest } of queue) {
    rest.dataset.rest = "all";
    rest.textContent = full;
    node.data = "";
    node.after(rest);
  }
  const step = Math.ceil(queue.reduce((sum, x) => sum + x.full.length, 0) / 80); // qualquer bloco leva pouco mais de um segundo
  let at = 0;
  const timer = setInterval(() => {
    let left = step;
    while (left > 0 && queue.length) {
      const { node, full, rest } = queue[0];
      const next = Math.min(full.length, at + left);
      const touched = !rest.isConnected || node.data !== full.slice(0, at); // o React trocou o texto (idioma)
      if (!touched) {
        node.data = full.slice(0, next);
        rest.textContent = full.slice(next);
        rest.dataset.rest = "";
      }
      if (touched || next === full.length) {
        rest.remove();
        queue.shift();
        left -= next - at;
        at = 0;
      } else {
        at = next;
        left = 0;
      }
    }
    if (!queue.length) clearInterval(timer);
  }, 16);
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

const slug = (x: string) => x.toLowerCase().normalize("NFD").replace(/[^a-z0-9 ]/g, "").replaceAll(" ", "-");

function Title({ children, stretch }: { children: string; stretch: number }) {
  return (
    <h2 data-fit data-reveal className={s.title} style={{ fontStretch: `${stretch}%` }}>
      <span>{children}</span>
    </h2>
  );
}

// Bloco de texto com o seu objeto. `side` é onde o texto fica; o objeto vai para o lado oposto.
// `role`: cabeçalho de um cargo, um nível acima dos trabalhos feitos nele.
function Item(p: { path: string; title: string; note?: string; shape?: ShapeId; right?: boolean; role?: boolean; children: ReactNode }) {
  return (
    <article className={s.item} data-side={p.right ? -1 : 1} data-shape={p.shape} data-role={p.role}>
      <div className={s.slot} data-slot aria-hidden="true" />
      <div className={s.text} data-reveal>
        <p className={s.path} aria-hidden="true">+--[ {p.path} ]</p>
        <h3><span data-decode data-text={p.title}>{p.title}</span></h3>
        {p.note && <p className={s.note}>{p.note}</p>}
        <div className={s.body}>{p.children}</div>
      </div>
    </article>
  );
}

// Itens que dividem a tela, cada um com o seu objeto. No celular voltam a ser um por vez.
type Layout = "stage" | "duo" | "diagonal" | "trio" | "wall";
function Group({ layout, title, children }: { layout: Layout; title?: string; children: ReactNode }) {
  return (
    <div className={s.group} data-group data-layout={layout} data-side={0}>
      {title && <h3 className={s.groupTitle}>{title}</h3>}
      {children}
    </div>
  );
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
      texts: el.matches("article") ? [el.querySelector("h3")!, el.lastElementChild!.lastElementChild!] : Array.from(el.children),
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
    const links = main.current!.querySelectorAll("nav a");

    // Cada bloco é digitado na primeira vez em que aparece (home.module.css, [data-live]).
    const seen = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) {
          e.target.setAttribute("data-seen", "");
          if (!still && !e.target.matches("[data-fit]")) type(e.target);
          seen.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -18% 0px" },
    );
    main.current!.querySelectorAll("[data-reveal]").forEach((el) => seen.observe(el));
    main.current!.setAttribute("data-live", "");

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
        // centraliza; se não couber na tela, mostra a partir do título
        stops.push(Math.min(end, Math.max(0, title ? top : top + Math.min((r.height - vh) / 2, vh * 0.04))));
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
      // quanto falta para o texto chegar ao centro (num texto longo, vale o começo dele)
      const below = (Math.min((top + bottom) / 2, top + vh * 0.35) - line) / vh;
      // na abertura de seção, o carro fica na altura do texto
      const lead = next.el.querySelector<HTMLElement>("[data-lead]");
      const low = lead ? (lead.offsetTop + lead.offsetHeight / 2) / vh - 0.5 : next.reading.low;
      car.current?.setReading({ ...next.reading, low, build: Math.min(1, Math.max(0, 1 - (below - 0.04) / 0.32)) });
      if (next !== current) {
        current?.el.removeAttribute("data-now");
        current = next;
        next.el.setAttribute("data-now", "");
        links.forEach((a, i) => a.toggleAttribute("data-here", i === next.reading.section - 1));
        if (!still) next.el.querySelectorAll("[data-decode]").forEach(decode);
      }
    }

    Promise.all([import("@/components/car/scene"), import("@/components/car/model").then((m) => m.loadCar())])
      .then(([{ createCarScene }, model]) => {
        if (cancelled || !canvas.current) return;
        car.current = createCarScene(canvas.current, model, {
          reducedMotion: still,
          maxWidth: MAX_WIDTH,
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
      seen.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      document.removeEventListener("scrollend", settle);
      car.current?.dispose();
      car.current = null;
    };
  }, []);

  const details = (x: Entry, icon?: ReactNode) => (
    <>
      <div className={s.about}>{icon}<p>{t(x.text)}</p></div>
      {x.points && <ul>{x.points.map((p) => <li key={p.en}>{t(p)}</li>)}</ul>}
      {x.tech && <p className={s.tech}><b>{t({ pt: "Tecnologias", en: "Built with" })}</b> {t(x.tech)}</p>}
    </>
  );
  const entry = (path: string, right = false) => (x: Entry) => (
    <Item right={right} key={x.title.en} path={`${path}/${slug(t(x.title))}`} title={t(x.title)} note={x.note && t(x.note)} shape={x.shape}>{details(x)}</Item>
  );
  const experience = t({ pt: "experiencia", en: "experience" });
  const role = (job: (typeof JOBS)[number], right = false) => (
    <Item role right={right} path={`${experience}/${job.id}`} title={t(job.title)} note={`${job.company}, ${job.place}. ${t(job.when)}`} shape={job.shape}>
      {details(job)}
    </Item>
  );
  const [lead, internship] = JOBS;
  const work = lead.items.map((x, i) => entry(`${experience}/${lead.id}`, i === 1)(x));
  const research = RESEARCH.map((x, i) => entry(t({ pt: "pesquisa", en: "research" }), i === 4)(x));
  const projects = PROJECTS.map((p) => (
    <Item key={p.title.en} path={`${t({ pt: "projetos", en: "projects" })}/${slug(p.title.en)}`} title={t(p.title)} note={p.note && t(p.note)} shape={p.shape}>
      {details(p, <img src={p.icon} alt="" width={64} height={64} loading="lazy" data-light={p.light} />)}
      {(p.page || p.repo) && (
        <p className={s.links}>
          {p.page && <Link href={p.page} aria-label={`${t({ pt: "Conhecer", en: "See" })} ${p.title.en}`}>{t({ pt: "Conhecer", en: "See it" })}</Link>}
          {p.repo && <a href={p.repo} aria-label={`${p.title.en}: ${t({ pt: "código no GitHub", en: "code on GitHub" })}`}>{t({ pt: "Código", en: "Code" })}</a>}
        </p>
      )}
    </Item>
  ));

  return (
    <main
      ref={main}
      lang={lang === "pt" ? "pt-BR" : "en"}
      className={`${display.variable} ${mono.variable} ${s.page}`}
      style={{ "--max": `${MAX_WIDTH}px` } as CSSProperties}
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

      <section id="inicio" data-section>
        <div data-side={0} data-low={0.08} className={s.hero}>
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
        </div>
        <div className={`${s.section} ${s.around}`} data-side={0}>
          {PROFILE.map((x) => (
            <div key={x.name.en} data-reveal>
              <h2>{t(x.name)}</h2>
              <p>{t(x.text)}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="experiencia" data-section className={s.section}>
        <div className={s.intro} data-side={1} data-low={0.14}>
          <Title stretch={75}>{t({ pt: "Experiência", en: "Experience" })}</Title>
          <div className={s.lead} data-lead data-reveal>
            <p>
              {t({
                pt: "Entrei na Ford para aprender como um carro é feito. Fiquei para mudar como ele é projetado, com software, dados e IA.",
                en: "I joined Ford to learn how a car is made. I stayed to change how it gets designed, with software, data and AI.",
              })}
            </p>
            <ol className={s.timeline}>
              {JOBS.map((j) => (
                <li key={j.id}><b>{t(j.title)}</b>{j.company}<br />{t(j.when)}</li>
              ))}
              <li>
                <b><a href="#pesquisa">{t({ pt: "Pesquisador", en: "Researcher" })}</a></b>SENAI CIMATEC<br />
                {t({ pt: "Agosto de 2022 a junho de 2026", en: "August 2022 to June 2026" })}
              </li>
            </ol>
          </div>
        </div>
        {role(lead)}
        <Group layout="stage">{work[0]}</Group>
        {work[1]}
        <Group layout="duo">{work.slice(2, 4)}</Group>
        <Group layout="diagonal">{work.slice(4)}</Group>
        {role(internship, true)}
      </section>

      <section id="pesquisa" data-section className={s.section}>
        <div className={`${s.intro} ${s.right}`} data-side={-1} data-low={0.14}>
          <Title stretch={62}>{t({ pt: "Pesquisa", en: "Research" })}</Title>
          <div className={s.lead} data-lead data-reveal>
            <h3>{t({ pt: "Pesquisador e engenheiro de projetos", en: "Researcher and project engineer" })}</h3>
            <p className={s.note}>{t({ pt: "SENAI CIMATEC, Salvador, BA. Agosto de 2022 a junho de 2026", en: "SENAI CIMATEC, Salvador, BA. August 2022 to June 2026" })}</p>
            <p>
              {t({
                pt: "Em paralelo à Ford, fiz pesquisa aplicada com a indústria e instituições globais. Os temas mudam, mas a pergunta é quase sempre a mesma: como achar o sinal onde é difícil enxergar. Dois trabalhos viraram artigos. Também ajudei no início de um sistema MES, que acompanha a produção, para a planta modelo de manufatura avançada.",
                en: "Alongside Ford, I did applied research with industry and global institutions. The subjects change, but the question is nearly always the same: how to find the signal where it's hard to see. Two of them became papers. I also helped start an MES, a system that tracks production, for the advanced manufacturing model plant.",
              })}
            </p>
          </div>
        </div>
        <Group layout="duo">{research.slice(0, 2)}</Group>
        <Group layout="diagonal">{research.slice(2, 4)}</Group>
        {research[4]}
        {research[5]}
      </section>

      <section id="projetos" data-section className={s.section}>
        <div className={s.intro} data-side={1} data-low={0.14}>
          <Title stretch={90}>{t({ pt: "Projetos", en: "Projects" })}</Title>
          <div className={s.lead} data-lead data-reveal>
            <p>
              {t({
                pt: "O que faço por conta própria, do problema ao produto. Cada um começou com algo que me incomodava, e quase todos dá para abrir e usar.",
                en: "What I build on my own, from problem to product. Each one started with something that bothered me, and you can open and use most of them.",
              })}
            </p>
          </div>
        </div>
        <Group layout="stage">{projects.slice(0, 1)}</Group>
        <Group layout="diagonal">{projects.slice(1, 3)}</Group>
        <Group layout="trio">{projects.slice(3)}</Group>
      </section>

      <section id="stack" data-section className={s.section}>
        <div className={`${s.intro} ${s.right}`} data-side={-1} data-low={0.14}>
          <Title stretch={62}>{t({ pt: "Competências", en: "Skills" })}</Title>
          <div className={s.lead} data-lead data-reveal>
            <p>{t({ pt: "O motor de tudo o que apareceu até aqui: as ferramentas que uso e onde cada uma entrou.", en: "The engine behind everything so far: the tools I use, and where each one came in." })}</p>
          </div>
        </div>
        <div className={s.around} data-side={0}>
          {STACK.map((g) => (
            <div key={g.name.en} data-reveal>
              <h3>{t(g.name)}</h3>
              <p>{t(g.items)}</p>
              <p className={s.where}>{t(g.where)}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="formacao" data-section className={s.section}>
        <div className={s.intro} data-side={1} data-low={0.14}>
          <Title stretch={50}>{t({ pt: "Formação", en: "Education" })}</Title>
          <div className={s.lead} data-lead data-reveal>
            <h3>{t({ pt: "Engenharia da Computação", en: "Computer Engineering" })}</h3>
            <p className={s.note}>{t({ pt: "SENAI CIMATEC, Salvador, BA. 2021 a 2026", en: "SENAI CIMATEC, Salvador, BA. 2021 to 2026" })}</p>
            <p>
              {t({
                pt: "Um curso que vai do circuito ao software, com média 8,76 de 10. Terminei com o Agamoto como TCC, aprovado com nota máxima.",
                en: "A degree that goes from circuits to software, with a GPA of 8.76 out of 10. I finished with Agamoto as my thesis, approved with the highest grade.",
              })}
            </p>
          </div>
        </div>
        <div className={s.around} data-side={0}>
          {DEGREE.map((d) => (
            <div key={d.name.en} data-reveal>
              <h3>{t(d.name)}</h3>
              <p>{t(d.text)}</p>
            </div>
          ))}
        </div>
        {CERTS.map((g) => (
          <Group key={g.name.en} layout="wall" title={t(g.name)}>
            {g.items.map((c) => (
              <Item key={c.name} path={`${t({ pt: "certificados", en: "certificates" })}/${c.shape}`} title={c.name} note={`${c.by}, ${c.year}`} shape={c.shape}>
                <p>{t(c.text)}</p>
              </Item>
            ))}
          </Group>
        ))}
      </section>

      <section id="contato" data-section className={s.section}>
        <div className={`${s.intro} ${s.right}`} data-side={-1} data-low={0.14}>
          <Title stretch={75}>{t({ pt: "Tudo no lugar", en: "All together" })}</Title>
          <div className={s.lead} data-lead data-reveal>
            <p>
              {t({
                pt: "Se você tem um problema que mistura engenharia, dados e IA, quero ouvir. Me escreva.",
                en: "If you have a problem that mixes engineering, data and AI, I want to hear it. Write to me.",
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
