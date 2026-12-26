"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { Roboto } from "next/font/google"
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion"
import { useLanguage, LangToggle } from "@/lib/i18n"
import { Phone } from "./phone"
import s from "./naiah.module.css"

const roboto = Roboto({ subsets: ["latin"], weight: ["400", "500", "800"] })

// Cores copiadas de naia/ui/theme/tokens.ts. Cada capítulo da rolagem veste um tema do app.
const DIARIO = { bg: "#F7F2EA", ink: "#1A1714", muted: "#6F675C", accent: "#B23A55", line: "#D8D0C2" }
const CHAPTERS = [
  { theme: { pt: "Diário claro", en: "Light Diary" }, ...DIARIO },
  { theme: { pt: "Pântano", en: "Swamp" }, bg: "#0D1F0F", ink: "#F1E7C6", muted: "#C9C29C", accent: "#A8C94A", line: "#6B4A2A" },
  { theme: { pt: "Supernova", en: "Supernova" }, bg: "#020204", ink: "#FBE9F4", muted: "#D3A0C1", accent: "#FF5CA0", line: "#4A1C3E" },
  { theme: { pt: "Rosa", en: "Pink" }, bg: "#FFE6EF", ink: "#5C1437", muted: "#8F3F65", accent: "#C4205F", line: "#F2B3CA" },
  { theme: { pt: "Diário escuro", en: "Dark Diary" }, bg: "#16130F", ink: "#F5EFE4", muted: "#B0A697", accent: "#E8899C", line: "#39332A" },
  { theme: { pt: "Diário claro", en: "Light Diary" }, ...DIARIO },
]
const LAST = CHAPTERS.length - 1

const COPY = {
  pt: {
    portfolio: "Portfólio",
    theme: "Tema",
    soon: "Em breve na Google Play",
    chapters: [
      ["Seu ciclo é só seu.", "O Naiah acompanha menstruação, período fértil, humor e vida íntima. Sem conta, sem nuvem e sem internet."],
      ["O mês inteiro numa olhada.", "O que você registrou, o que vem por aí e os dias férteis prováveis, tudo no mesmo calendário."],
      ["Previsão que admite a dúvida.", "Em vez de cravar uma data, o app mostra a chance de cada dia e a margem de erro. A cada ciclo, aprende mais do seu padrão."],
      ["Como você está hoje?", "Registre humor e sintomas em um toque e descubra o que costuma aparecer em cada fase."],
      ["Ninguém espia. Nem a gente.", "O app é feito sem permissão de internet. Tudo fica criptografado no seu celular, e você pode trancar com digital, rosto ou PIN."],
      ["Trocou de celular? Leve com você.", "Seus registros passam da tela de um para a câmera do outro, em QR codes criptografados. Sem cabo e sem subir nada."],
    ],
    privacyTitle: "Privacidade que dá para conferir",
    privacyLead: "Não é só uma promessa no rodapé. É como o app foi construído.",
    privacy: [
      ["Sem permissão de internet", "O Android só deixa um app acessar a rede se ele pedir essa permissão. O Naiah não pede."],
      ["Sem conta e sem servidor", "Não existe cadastro nem banco de dados do Naiah. Se alguém exigir seus dados da gente, não temos o que entregar."],
      ["Criptografado no aparelho", "Os registros ficam em um banco SQLCipher, e a chave fica guardada no cofre do próprio Android."],
      ["Sem anúncios e sem rastreio", "Nenhuma ferramenta de estatística ou propaganda acompanha o que você faz."],
      ["Notificações discretas", "Na tela de bloqueio, o conteúdo dos lembretes não aparece."],
      ["Backup só quando você quiser", "Você exporta um arquivo protegido por senha e guarda onde preferir. Sem backup, apagar o app apaga tudo."],
    ],
    policy: "Ler a política de privacidade",
    scienceTitle: "De onde vêm as contas",
    science: "As previsões partem de estudos publicados sobre ciclos e fertilidade e se ajustam aos seus registros, dentro do celular. O app explica o cálculo e lista as fontes, como Wilcox (1995, 2000), Arévalo (2002) e Bull (2019).",
    videoTitle: "Veja em 26 segundos",
    price: "Pagamento único. Sem assinatura.",
    disclaimer: "O Naiah é um app de registro e estimativa. Não é método contraceptivo, dispositivo médico nem diagnóstico. As telas mostram dados fictícios.",
  },
  en: {
    portfolio: "Portfolio",
    theme: "Theme",
    soon: "Coming soon to Google Play",
    chapters: [
      ["Your cycle is yours alone.", "Naiah tracks your period, fertile days, mood and intimate life. No account, no cloud and no internet."],
      ["The whole month at a glance.", "What you logged, what is coming and the likely fertile days, all in one calendar."],
      ["Forecasts that admit doubt.", "Instead of promising a date, the app shows each day's chance and the margin of error. It learns more of your pattern with every cycle."],
      ["How are you today?", "Log mood and symptoms in one tap and find out what tends to show up in each phase."],
      ["Nobody peeks. Not even us.", "The app is built without internet permission. Everything stays encrypted on your phone, and you can lock it with fingerprint, face or PIN."],
      ["New phone? Take it with you.", "Your records go from one screen to the other phone's camera, as encrypted QR codes. No cable and nothing uploaded."],
    ],
    privacyTitle: "Privacy you can check",
    privacyLead: "It is not just a promise in the footer. It is how the app is built.",
    privacy: [
      ["No internet permission", "Android only lets an app reach the network if it asks for that permission. Naiah does not ask."],
      ["No account, no server", "There is no sign-up and no Naiah database. If someone demands your data from us, we have nothing to hand over."],
      ["Encrypted on the device", "Records live in a SQLCipher database, and the key is kept in Android's own keystore."],
      ["No ads, no tracking", "No analytics or advertising tool follows what you do."],
      ["Discreet notifications", "Reminder content does not show on the lock screen."],
      ["Backup only when you want", "You export a password-protected file and keep it wherever you like. Without a backup, deleting the app deletes everything."],
    ],
    policy: "Read the privacy policy (in Portuguese)",
    scienceTitle: "Where the math comes from",
    science: "Forecasts start from published studies on cycles and fertility and adapt to your records, on the phone. The app explains the calculation and lists its sources, such as Wilcox (1995, 2000), Arévalo (2002) and Bull (2019).",
    videoTitle: "See it in 26 seconds",
    price: "One-time payment. No subscription.",
    disclaimer: "Naiah is a logging and estimation app. It is not a contraceptive method, a medical device or a diagnosis. Screens show made-up data.",
  },
}

// Pose do aparelho na entrada e na saída de cada capítulo: gira devagar enquanto se lê e vira de vez na troca.
const STOPS = CHAPTERS.flatMap((_, i) => [i - 0.25, i + 0.25])
const ROT_Y = [-26, -18, 16, 26, -14, -24, 14, 26, 196, 208, 336, 342]
const ROT_X = [10, 6, 4, 8, 14, 8, 2, 8, 6, 2, 6, 4]
const ROT_Z = [3, 1, -2, 0, 3, 1, -3, 0, -6, -4, 0, 0]

/** 0 antes do capítulo i e 1 depois: a camada nova cobre a anterior. */
const useReveal = (p: MotionValue<number>, i: number) => useTransform(p, [i - 0.58, i - 0.42], [0, 1])

function useThemeColor(p: MotionValue<number>, key: "bg" | "ink" | "muted" | "accent" | "line") {
  const stops = CHAPTERS.flatMap((_, i) => [i - 0.42, i + 0.42])
  return useTransform(p, stops, CHAPTERS.flatMap((c) => [c[key], c[key]]))
}

function Layer({ p, i, className = "", style, children }: { p: MotionValue<number>; i: number; className?: string; style?: React.CSSProperties; children?: React.ReactNode }) {
  const opacity = useReveal(p, i)
  return <motion.div className={`absolute inset-0 overflow-hidden ${className}`} style={{ ...style, opacity }} aria-hidden>{children}</motion.div>
}

// Posições fixas (sem Math.random: o HTML estático e o navegador têm de concordar).
const MOTES = Array.from({ length: 26 }, (_, i) => ({ x: (i * 61.8) % 100, y: (i * 37.3 + 11) % 100, size: 2 + (i % 4), t: 5 + (i % 6), dx: ((i * 29) % 70) - 35, dy: -20 - ((i * 17) % 50) }))
function Motes({ color }: { color: string }) {
  return MOTES.map((m, i) => (
    <span
      key={i}
      className={s.mote}
      style={{ left: `${m.x}%`, top: `${m.y}%`, width: m.size, height: m.size, background: color, animationDelay: `${-i}s`, "--t": `${m.t}s`, "--dx": `${m.dx}px`, "--dy": `${m.dy}px` } as React.CSSProperties}
    />
  ))
}

function Shot({ p, i, src }: { p: MotionValue<number>; i: number; src: string }) {
  const opacity = useReveal(p, i)
  return <motion.img src={src} alt="" style={{ opacity }} />
}

const QR = 25
/** Desenho ilustrativo no formato de um QR code; não contém dado nenhum. */
function qrPath(seed: number) {
  const finder = (x: number, y: number) => {
    for (const [fx, fy] of [[0, 0], [QR - 7, 0], [0, QR - 7]]) {
      const dx = x - fx, dy = y - fy
      if (dx >= -1 && dx <= 7 && dy >= -1 && dy <= 7) {
        const ring = Math.max(Math.abs(dx - 3), Math.abs(dy - 3))
        return ring === 3 || ring <= 1 ? 1 : 0
      }
    }
    return -1
  }
  let d = ""
  let v = seed * 7919 + 17
  for (let y = 0; y < QR; y++) for (let x = 0; x < QR; x++) {
    v = (v * 1103515245 + 12345) % 2147483648
    const f = finder(x, y)
    if (f === 1 || (f === -1 && v / 2147483648 > 0.52)) d += `M${x} ${y}h1v1h-1z`
  }
  return d
}
const QR_FRAMES = [1, 2, 3, 4, 5, 6].map(qrPath)

function QrScreen({ p, run }: { p: MotionValue<number>; run: boolean }) {
  const opacity = useReveal(p, LAST)
  const [frame, setFrame] = useState(0)
  useEffect(() => {
    if (!run) return
    const id = setInterval(() => setFrame((f) => (f + 1) % QR_FRAMES.length), 350)
    return () => clearInterval(id)
  }, [run])
  return (
    <motion.div style={{ opacity, background: DIARIO.bg, display: "grid", placeItems: "center" }}>
      <svg viewBox={`-2 -2 ${QR + 4} ${QR + 4}`} width="86%" shapeRendering="crispEdges">
        <rect x={-2} y={-2} width={QR + 4} height={QR + 4} fill="#fff" />
        <path d={QR_FRAMES[frame]} fill={DIARIO.ink} />
      </svg>
    </motion.div>
  )
}

function Chapter({ p, i, active, title, text, children }: { p: MotionValue<number>; i: number; active: boolean; title: string; text: string; children?: React.ReactNode }) {
  const opacity = useTransform(p, [i - 0.42, i - 0.24, i + 0.24, i + 0.42], [i === 0 ? 1 : 0, 1, 1, i === LAST ? 1 : 0])
  const y = useTransform(p, [i - 0.42, i - 0.24, i + 0.24, i + 0.42], [28, 0, 0, -28])
  const Title = i === 0 ? "h1" : "h2"
  return (
    <motion.div className="absolute inset-x-0 top-0 md:top-1/2 md:-translate-y-1/2" style={{ opacity, pointerEvents: active ? "auto" : "none" }}>
      <motion.div style={{ y }}>
        <Title className="max-w-[12ch] text-[2.1rem] font-extrabold leading-[1.04] tracking-tight md:text-6xl lg:text-7xl" style={{ textWrap: "balance" }}>{title}</Title>
        <p className="mt-3 max-w-[44ch] text-[15px] leading-relaxed text-[var(--muted)] md:mt-6 md:text-lg">{text}</p>
        {children}
      </motion.div>
    </motion.div>
  )
}

export default function NaiahPage() {
  const { lang } = useLanguage()
  const t = COPY[lang]
  const still = useReducedMotion()
  const track = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: track, offset: ["start start", "end end"] })
  const p = useTransform(scrollYProgress, (v) => v * LAST)
  const [active, setActive] = useState(0)
  useMotionValueEvent(p, "change", (v) => setActive(Math.round(v)))

  const vars = {
    "--bg": useThemeColor(p, "bg"),
    "--ink": useThemeColor(p, "ink"),
    "--muted": useThemeColor(p, "muted"),
    "--accent": useThemeColor(p, "accent"),
    "--line": useThemeColor(p, "line"),
  }
  // Com movimento reduzido, o aparelho fica parado e só as telas trocam.
  const rotateY = useTransform(p, STOPS, still ? ROT_Y.map(() => -14) : ROT_Y)
  const rotateX = useTransform(p, STOPS, still ? ROT_X.map(() => 4) : ROT_X)
  const rotateZ = useTransform(p, STOPS, still ? ROT_Z.map(() => 0) : ROT_Z)
  const x = useTransform(p, [LAST - 0.6, LAST - 0.2], ["0%", "-41%"])
  const scale = useTransform(p, [LAST - 0.6, LAST - 0.2], [1, 0.62])
  const otherX = useTransform(p, [LAST - 0.6, LAST - 0.2], ["200%", "41%"])
  const otherOpacity = useTransform(p, [LAST - 0.6, LAST - 0.45], [0, 1])

  function goTo(i: number) {
    const el = track.current
    if (!el) return
    const top = el.getBoundingClientRect().top + window.scrollY
    window.scrollTo({ top: top + ((el.offsetHeight - window.innerHeight) * i) / LAST, behavior: still ? "auto" : "smooth" })
  }

  return (
    <motion.div className={`${roboto.className} bg-[var(--bg)] text-[var(--ink)]`} style={vars as never}>
      <div ref={track} style={{ height: `${LAST * 115 + 100}svh` }}>
        <div className="sticky top-0 h-svh overflow-hidden">
          <div className={`absolute inset-0 ${s.dots}`} style={{ "--dot": "#E4DCCD" } as React.CSSProperties} aria-hidden />
          <Layer p={p} i={1} style={{ background: "linear-gradient(#0D1F0F, #244A22 70%, #3A6A2C)" }}><Motes color="#FFE98A" /></Layer>
          <Layer p={p} i={2} style={{ background: "linear-gradient(#020204 35%, #2C0726 75%, #641660)" }}><Motes color="#FF9A7A" /></Layer>
          <Layer p={p} i={3} className={s.dots} style={{ backgroundColor: "#FFE6EF", "--dot": "#F9CBDC" } as React.CSSProperties} />
          <Layer p={p} i={4} className={s.dots} style={{ backgroundColor: "#16130F", "--dot": "#2B261F" } as React.CSSProperties} />
          <Layer p={p} i={5} className={s.dots} style={{ backgroundColor: DIARIO.bg, "--dot": "#E4DCCD" } as React.CSSProperties} />

          <header className="absolute inset-x-0 top-0 z-20 mx-auto flex max-w-6xl items-center justify-between px-5 py-4 md:py-6">
            <span className="flex items-center gap-2.5 text-xl font-extrabold tracking-tight">
              <span className="block size-7 bg-current" style={{ mask: "url(/naiah/moon.png) center / contain no-repeat" }} aria-hidden />
              Naiah
            </span>
            <span className="flex items-center gap-1 text-sm">
              <Link href="/" className="px-2 py-3 hover:underline">{t.portfolio}</Link>
              <LangToggle className="px-2 py-3" />
            </span>
          </header>

          <div className="relative mx-auto grid h-full max-w-6xl grid-rows-[1fr_auto] px-5 pt-16 md:grid-cols-[1.1fr_1fr] md:grid-rows-1 md:pt-0">
            <div className={`${s.scene} relative flex items-center justify-center md:order-2`}>
              <Phone style={{ rotateX, rotateY, rotateZ, x, scale }}>
                <video src="/naiah/home.mp4" poster="/naiah/home.webp" autoPlay={!still} muted loop playsInline preload="auto" />
                <Shot p={p} i={1} src="/naiah/swamp.webp" />
                <Shot p={p} i={2} src="/naiah/supernova.webp" />
                <Shot p={p} i={3} src="/naiah/pink.webp" />
                <QrScreen p={p} run={active === LAST && !still} />
              </Phone>
              <Phone style={{ rotateX: 4, rotateY: 206, rotateZ: 0, x: otherX, scale: 0.62, opacity: otherOpacity }} />
            </div>

            <div className="relative z-10 h-[38svh] md:h-full">
              {t.chapters.map(([title, text], i) => (
                <Chapter key={i} p={p} i={i} active={active === i} title={title} text={text}>
                  {i === 0 && <p className="mt-4 font-extrabold text-[var(--accent)] md:mt-8 md:text-lg">{t.soon}</p>}
                </Chapter>
              ))}
              <nav className="absolute bottom-4 left-0 flex items-center gap-1 md:bottom-8" aria-label={t.theme}>
                {CHAPTERS.slice(0, LAST).map((c, i) => {
                  const on = i === active || (i === 0 && active === LAST)
                  return (
                    <button key={i} onClick={() => goTo(i)} aria-label={`${t.theme} ${c.theme[lang]}`} aria-current={on} className="grid size-11 cursor-pointer place-items-center rounded-full first:-ml-2">
                      <span
                        className="block size-6 rounded-full border-2 transition-transform"
                        style={{ background: `linear-gradient(135deg, ${c.bg} 50%, ${c.accent} 50%)`, borderColor: on ? "var(--ink)" : "var(--line)", transform: on ? "scale(1.25)" : undefined }}
                      />
                    </button>
                  )
                })}
                <span className="ml-2 text-sm font-medium leading-tight">{t.theme} {CHAPTERS[active].theme[lang]}</span>
              </nav>
            </div>
          </div>
        </div>
      </div>

      <main className="relative border-t border-[var(--line)]">
        <section className="mx-auto max-w-6xl px-5 py-20 md:py-28">
          <h2 className="max-w-[16ch] text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">{t.privacyTitle}</h2>
          <p className="mt-4 max-w-[50ch] text-lg text-[var(--muted)]">{t.privacyLead}</p>
          <dl className="mt-12 grid gap-x-14 md:grid-cols-2">
            {t.privacy.map(([name, text]) => (
              <div key={name} className="border-t border-[var(--line)] py-6">
                <dt className="text-xl font-extrabold">{name}</dt>
                <dd className="mt-2 max-w-[52ch] leading-relaxed text-[var(--muted)]">{text}</dd>
              </div>
            ))}
          </dl>
          <a href="/naiah-privacidade/" className="mt-6 inline-block py-2 font-extrabold text-[var(--accent)] underline underline-offset-4">{t.policy}</a>
        </section>

        <section className="border-y border-[var(--line)] bg-[#FCFAF5]">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 md:grid-cols-2 md:py-28">
            <div>
              <h2 className="text-4xl font-extrabold leading-tight tracking-tight">{t.videoTitle}</h2>
              <p className="mt-4 text-lg text-[var(--muted)]">{t.price}</p>
              <h3 className="mt-14 text-xl font-extrabold">{t.scienceTitle}</h3>
              <p className="mt-3 max-w-[52ch] leading-relaxed text-[var(--muted)]">{t.science}</p>
            </div>
            <video className="mx-auto w-full max-w-md rounded-3xl border-2 border-[var(--ink)]" src="/naiah/video.mp4" poster="/naiah/video.webp" controls muted playsInline preload="none" width={864} height={1080} />
          </div>
        </section>
      </main>

      <footer className="mx-auto max-w-6xl px-5 py-12">
        <p className="text-lg font-extrabold text-[var(--accent)]">{t.soon}</p>
        <p className="mt-3 max-w-[70ch] text-sm leading-relaxed text-[var(--muted)]">{t.disclaimer}</p>
      </footer>
    </motion.div>
  )
}
