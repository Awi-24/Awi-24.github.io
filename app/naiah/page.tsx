"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { Roboto } from "next/font/google"
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion"
import { useLanguage, LangToggle } from "@/lib/i18n"
import { BellMinus, EyeOff, FileKey, LockKeyhole, UserX, WifiOff } from "lucide-react"
import { Studies } from "./studies"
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
      ["Ninguém espia.\nNem a gente.", "O app é feito sem permissão de internet. Tudo fica criptografado no seu celular, e você pode trancar com digital, rosto ou PIN."],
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
    science: "As previsões partem de estudos publicados sobre ciclos e fertilidade e se ajustam aos seus registros, dentro do celular. Estas são as fontes, e o app também explica cada uma.",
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
      ["Nobody peeks.\nNot even us.", "The app is built without internet permission. Everything stays encrypted on your phone, and you can lock it with fingerprint, face or PIN."],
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
    science: "Forecasts start from published studies on cycles and fertility and adapt to your records, on the phone. These are the sources, and the app explains each one too.",
    price: "One-time payment. No subscription.",
    disclaimer: "Naiah is a logging and estimation app. It is not a contraceptive method, a medical device or a diagnosis. Screens show made-up data.",
  },
}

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

// Onde o texto de cada trecho fica em telas largas: ele troca de lado com o celular (poses em phones.ts).
const PLACE = [
  "md:items-start md:justify-center",
  "md:items-end md:justify-center",
  "",
  "md:items-start md:justify-end md:pb-36",
  "md:items-end md:justify-start md:pt-40",
  "md:items-center md:justify-start md:pt-28 md:text-center",
]
const SPLIT = 2
// Na ordem de COPY.privacy
const PRIVACY_ICONS = [WifiOff, UserX, LockKeyhole, EyeOff, BellMinus, FileKey]

function Chapter({ p, i, active, title, text, children }: { p: MotionValue<number>; i: number; active: boolean; title: string; text: string; children?: React.ReactNode }) {
  const stops = [i - 0.4, i - 0.2, i + 0.2, i + 0.4]
  const opacity = useTransform(p, stops, [i === 0 ? 1 : 0, 1, 1, i === LAST ? 1 : 0])
  const y = useTransform(p, stops, [i === 0 ? 0 : 60, 0, 0, i === LAST ? 0 : -60])
  const Title = i === 0 ? "h1" : "h2"
  const head = <Title className="max-w-[13ch] text-[2.25rem] whitespace-pre-line font-extrabold leading-[1.04] tracking-tight md:text-5xl lg:text-7xl" style={{ textWrap: "balance" }}>{title}</Title>
  const body = <p className="mt-3 max-w-[42ch] leading-normal text-[var(--muted)] md:mt-6 md:text-lg md:leading-relaxed">{text}</p>
  return (
    <motion.div className="absolute inset-x-5 bottom-20 md:inset-y-0" style={{ opacity, y, pointerEvents: active ? "auto" : "none" }}>
      {i === SPLIT ? (
        <div className="flex h-full flex-col md:flex-row md:justify-between">
          <div className="md:w-[30%] md:pt-[26svh]">{head}</div>
          <div className="md:flex md:w-[27%] md:items-end md:pb-[24svh]">{body}</div>
        </div>
      ) : (
        <div className={`flex h-full flex-col ${PLACE[i]}`}>
          <div className={i === LAST ? "[&>h2]:max-w-[16ch] md:[&>*]:mx-auto md:[&>h2]:max-w-[20ch] md:[&>h2]:text-5xl" : "md:max-w-[44%]"}>{head}{body}{children}</div>
        </div>
      )}
    </motion.div>
  )
}

// lvh no palco: ele cobre a tela toda mesmo quando a barra do navegador some; o texto usa dvh e fica na parte visível.
/** Palco 3D. O three.js só é baixado no navegador; sem WebGL, sobra a captura da tela inicial. */
function Stage({ p, still }: { p: MotionValue<number>; still: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading")
  useEffect(() => {
    let stop: (() => void) | undefined
    let gone = false
    import("./phones")
      .then(({ mountPhones }) => {
        if (gone || !canvas.current) return
        stop = mountPhones(canvas.current, () => p.get(), still)
        setState("ready")
      })
      .catch(() => setState("failed"))
    return () => { gone = true; stop?.() }
  }, [p, still])
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      <canvas ref={canvas} className="h-full w-full transition-opacity duration-700" style={{ opacity: state === "ready" ? 1 : 0 }} />
      {state === "failed" && <img src="/naiah/home.webp" alt="" className="absolute left-1/2 top-[8svh] h-[50svh] -translate-x-1/2 rounded-3xl border-4 border-black md:left-3/4 md:top-[12svh] md:h-[76svh]" />}
    </div>
  )
}

export default function NaiahPage() {
  const { lang } = useLanguage()
  const t = COPY[lang]
  const still = useReducedMotion() ?? false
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
  function goTo(i: number) {
    const el = track.current
    if (!el) return
    const top = el.getBoundingClientRect().top + window.scrollY
    window.scrollTo({ top: top + ((el.offsetHeight - window.innerHeight) * i) / LAST, behavior: still ? "auto" : "smooth" })
  }

  return (
    <motion.div className={`${s.page} ${roboto.className} bg-[var(--bg)] text-[var(--ink)]`} style={vars as never}>
      <div ref={track} style={{ height: `${LAST * 150 + 100}lvh` }}>
        <div className="sticky top-0 h-lvh overflow-hidden">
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

          <Stage p={p} still={still} />

          <div className="absolute inset-x-0 top-0 z-10 mx-auto h-dvh max-w-6xl">
            {t.chapters.map(([title, text], i) => (
              <Chapter key={i} p={p} i={i} active={active === i} title={title} text={text}>
                {i === 0 && <p className="mt-4 font-extrabold text-[var(--accent)] md:mt-8 md:text-lg">{t.soon}</p>}
              </Chapter>
            ))}
              <nav className="absolute inset-x-0 bottom-3 flex items-center justify-center gap-1 md:bottom-6" aria-label={t.theme}>
                {CHAPTERS.slice(0, LAST).map((c, i) => {
                  const on = i === active || (i === 0 && active === LAST)
                  return (
                    <button key={i} onClick={() => goTo(i)} aria-label={`${t.theme} ${c.theme[lang]}`} aria-current={on} className="grid size-11 cursor-pointer place-items-center rounded-full">
                      <span
                        className="block size-6 rounded-full border-2 transition-transform"
                        style={{ background: `linear-gradient(135deg, ${c.bg} 50%, ${c.accent} 50%)`, borderColor: on ? "var(--ink)" : "var(--line)", transform: on ? "scale(1.25)" : undefined }}
                      />
                    </button>
                  )
                })}
                <span className="ml-2 text-sm font-medium leading-tight"><span className="max-sm:hidden">{t.theme} </span>{CHAPTERS[active].theme[lang]}</span>
              </nav>
          </div>
        </div>
      </div>

      <main className="relative border-t border-[var(--line)]">
        <section className="mx-auto max-w-6xl px-5 py-20 md:py-28">
          <div className="md:text-center">
            <h2 className="mx-auto max-w-[18ch] text-4xl font-extrabold leading-tight tracking-tight md:text-6xl">{t.privacyTitle}</h2>
            <p className="mt-4 text-lg text-[var(--muted)]">{t.privacyLead}</p>
          </div>
          <dl className="mt-14 grid gap-x-10 md:grid-cols-2 lg:grid-cols-3">
            {t.privacy.map(([name, text], i) => {
              const Icon = PRIVACY_ICONS[i]
              return (
              <div key={name} className={`${s.scene} border-t border-[var(--line)] py-8`}>
                <Icon className={`${s.icon} mb-5 size-14 text-[var(--accent)]`} strokeWidth={1.5} aria-hidden />
                <dt className="text-xl font-extrabold">{name}</dt>
                <dd className="mt-2 max-w-[52ch] leading-relaxed text-[var(--muted)]">{text}</dd>
              </div>
              )
            })}
          </dl>
          <a href="/naiah-privacidade/" className="mt-6 block w-fit py-2 md:mx-auto font-extrabold text-[var(--accent)] underline underline-offset-4">{t.policy}</a>
        </section>

        <section className="mx-auto max-w-6xl border-t border-[var(--line)] px-5 py-20 md:py-28">
          <div className="md:text-center">
            <h2 className="mx-auto max-w-[18ch] text-4xl font-extrabold leading-tight tracking-tight md:text-6xl">{t.scienceTitle}</h2>
            <p className="mx-auto mt-4 max-w-[60ch] text-lg leading-relaxed text-[var(--muted)]">{t.science}</p>
          </div>
          <Studies lang={lang} />
        </section>
      </main>

      <footer className="mx-auto max-w-6xl border-t border-[var(--line)] px-5 py-12 md:text-center">
        <p className="text-lg font-extrabold text-[var(--accent)]">{t.soon}</p>
        <p className="mt-1">{t.price}</p>
        <p className="mx-auto mt-3 max-w-[70ch] text-sm leading-relaxed text-[var(--muted)]">{t.disclaimer}</p>
      </footer>
    </motion.div>
  )
}
