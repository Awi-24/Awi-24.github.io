"use client"

import Link from "next/link"
import Image from "next/image"
import { Nunito, Press_Start_2P, VT323 } from "next/font/google"
import { useLanguage, LangToggle } from "@/lib/i18n"
import { Arena } from "./arena"

// Mesmo tema "Arcade Night" do app (ui/theme/tokens.ts do Arena Slop): azul-noite, fio fino,
// rosa só no destaque e neon só dentro da arena. Capas = cenas reais dos jogos (npm run posters).
const body = Nunito({ subsets: ["latin"], weight: ["600", "800"] })
const pixel = Press_Start_2P({ subsets: ["latin"], weight: "400" })
const title = VT323({ subsets: ["latin"], weight: "400" })

const GAMES = [
  ["balls", "Ball Arena"],
  ["race", "Marble Race"],
  ["territory", "Territory"],
  ["blobs", "Blob Eater"],
  ["lasers", "Laser Ring"],
  ["paddles", "Paddle Royale"],
  ["escape", "Escape the Ring"],
  ["weapons", "Weapon Balls"],
  ["hex", "Hex Fall"],
  ["paint", "Paint Battle"],
  ["clones", "Clone Wars"],
  ["grow", "Grow Ball"],
  ["wheel", "Elimination Wheel"],
  ["snakes", "Snake Royale"],
]

const COPY = {
  pt: {
    portfolio: "Portfólio",
    h1: "Escolha uma cor. Assista ao caos.",
    lead: "Arena Slop é um feed de simulações no estilo daqueles vídeos de \"qual cor vence\". Aposte pontos fictícios em uma das quatro cores, veja a rodada e deslize para a próxima.",
    soon: "Em breve na Google Play",
    games: "14 jogos no mesmo feed",
    how: "Como funciona por dentro",
    facts: [
      ["Mesma seed, mesmo resultado", "A física é determinística, em passos fixos de 60 Hz. O resultado de uma rodada pode ser repetido em qualquer aparelho."],
      ["Chances calculadas no celular", "Enquanto você assiste a uma rodada, o app simula a próxima centenas de vezes (Monte Carlo) para definir quanto cada cor paga."],
      ["Animação fora da thread de JavaScript", "A rodada é gravada inteira antes de começar e reproduzida com Skia na thread de interface."],
    ],
    stack: "Feito com React Native, Expo, Skia, Reanimated, SQLite e TypeScript.",
    points: "Os pontos só existem no jogo e não têm valor em dinheiro.",
    privacy: "Política de privacidade",
  },
  en: {
    portfolio: "Portfolio",
    h1: "Pick a color. Watch the chaos.",
    lead: "Arena Slop is a feed of simulations in the style of those \"which color wins\" videos. Bet fictional points on one of four colors, watch the round and swipe to the next one.",
    soon: "Coming soon to Google Play",
    games: "14 games in one feed",
    how: "How it works inside",
    facts: [
      ["Same seed, same outcome", "The physics is deterministic, in fixed 60 Hz steps. A round can be replayed on any device with the same result."],
      ["Odds computed on the phone", "While you watch one round, the app simulates the next one hundreds of times (Monte Carlo) to set what each color pays."],
      ["Animation off the JavaScript thread", "Each round is recorded in full before it starts and played back with Skia on the UI thread."],
    ],
    stack: "Built with React Native, Expo, Skia, Reanimated, SQLite and TypeScript.",
    points: "Points are game-only and have no cash value.",
    privacy: "Privacy policy",
  },
}

export default function ArenaSlopPage() {
  const { lang } = useLanguage()
  const t = COPY[lang]

  return (
    <div className={`${body.className} min-h-screen bg-[#0A0E26] text-[#F1EEFF]`}>
      <header className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-6">
        <div className="flex items-center gap-3">
          <Image src="/arena-slop/icon.png" alt="" width={44} height={44} className="rounded-xl" />
          <span className={`${pixel.className} text-xs sm:text-sm`}>
            ARENA <span className="text-[#FF4D6D]">SLOP</span>
          </span>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <Link href="/" className="px-2 py-3 text-[#B8C1EE] hover:text-white">{t.portfolio}</Link>
          <LangToggle className="px-2 py-3" />
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-5xl items-center gap-12 px-5 pb-20 pt-8 md:grid-cols-2">
          <div>
            <h1 className={`${title.className} text-6xl leading-[0.9] lg:text-7xl`}>{t.h1}</h1>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-[#B8C1EE]">{t.lead}</p>
            <p className="mt-8 text-lg font-extrabold text-[#FF5C9A]">{t.soon}</p>
          </div>
          <div className="flex justify-center md:justify-end">
            <Arena lang={lang} />
          </div>
        </section>

        <section className="border-y border-[#2A3470] bg-[#121836] py-16">
          <div className="mx-auto max-w-5xl px-5">
            <h2 className={`${title.className} text-4xl`}>{t.games}</h2>
            <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-5">
              {GAMES.map(([id, name]) => (
                <li key={id}>
                  <Image src={`/arena-slop/${id}.jpg`} alt="" width={300} height={230} className="aspect-[1.3] w-full rounded-xl border border-[#2A3470] object-cover" />
                  <p className="mt-2 font-extrabold">{name}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-5 py-16">
          <h2 className={`${title.className} text-4xl`}>{t.how}</h2>
          <dl className="mt-8 max-w-3xl divide-y divide-[#2A3470]">
            {t.facts.map(([name, text]) => (
              <div key={name} className="grid gap-2 py-5 sm:grid-cols-[14rem_1fr] sm:gap-8">
                <dt className="font-extrabold">{name}</dt>
                <dd className="leading-relaxed text-[#B8C1EE]">{text}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-6 text-[#B8C1EE]">{t.stack}</p>
        </section>
      </main>

      <footer className="mx-auto flex max-w-5xl flex-wrap justify-between gap-3 border-t border-[#2A3470] px-5 py-8 text-sm text-[#8E97C8]">
        <p>{t.points}</p>
        <a href="/arena-slop-privacy/" className="underline underline-offset-4 hover:text-white">{t.privacy}</a>
      </footer>
    </div>
  )
}
