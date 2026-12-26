"use client"

import { useEffect, useRef, useState } from "react"

// Mini Ball Arena: quem chega mais rápido na batida tira um coração do outro; o último de pé vence.
// É uma versão de brinquedo para a página, não o motor do app.
const SIZE = 400
const HP = 3
const TEAMS = [
  { name: "Coral", pad: "#D9574E", neon: "#FF4D6D" },
  { name: "Sea", pad: "#6F8CC0", neon: "#3EA8FF" },
  { name: "Sage", pad: "#8FB79A", neon: "#3BFF9E" },
  { name: "Mustard", pad: "#E0B565", neon: "#FFD23F" },
]

const COPY = {
  pt: {
    idle: "Escolha uma cor para começar",
    live: (n: string) => `Você está com ${n}`,
    won: (n: string) => `${n} venceu. Você acertou!`,
    lost: (n: string) => `${n} venceu. Escolha de novo`,
    out: "Fora",
    score: (a: number, b: number) => `Acertos: ${a} de ${b}`,
    canvas: "Arena com quatro bolas coloridas",
  },
  en: {
    idle: "Pick a color to start",
    live: (n: string) => `You are on ${n}`,
    won: (n: string) => `${n} wins. You called it!`,
    lost: (n: string) => `${n} wins. Pick again`,
    out: "Out",
    score: (a: number, b: number) => `Called: ${a} of ${b}`,
    canvas: "Arena with four colored balls",
  },
}

type Ball = { x: number; y: number; vx: number; vy: number; hp: number; flash: number }

function newBalls(): Ball[] {
  return TEAMS.map((_, i) => {
    const a = Math.random() * Math.PI * 2
    return { x: i % 2 ? 290 : 110, y: i > 1 ? 290 : 110, vx: Math.cos(a), vy: Math.sin(a), hp: HP, flash: 0 }
  })
}

/** Avança 1/60 s. `t` em segundos: tudo acelera e as bolas crescem, para a rodada não se arrastar. */
function step(balls: Ball[], t: number) {
  const speed = 3 + t * 0.12
  const r = radius(t)
  const live = balls.filter((b) => b.hp > 0)
  for (const b of live) {
    const k = speed / (Math.hypot(b.vx, b.vy) || 1)
    b.vx *= k
    b.vy *= k
    b.x += b.vx
    b.y += b.vy
    if (b.x < r) { b.x = r; b.vx = Math.abs(b.vx) }
    if (b.x > SIZE - r) { b.x = SIZE - r; b.vx = -Math.abs(b.vx) }
    if (b.y < r) { b.y = r; b.vy = Math.abs(b.vy) }
    if (b.y > SIZE - r) { b.y = SIZE - r; b.vy = -Math.abs(b.vy) }
    b.flash = Math.max(0, b.flash - 1)
  }
  let hit = false
  for (let i = 0; i < live.length; i++) {
    for (let j = i + 1; j < live.length; j++) {
      const a = live[i]
      const b = live[j]
      if (a.hp <= 0 || b.hp <= 0) continue
      const d = Math.hypot(b.x - a.x, b.y - a.y) || 0.01
      if (d >= r * 2) continue
      const nx = (b.x - a.x) / d
      const ny = (b.y - a.y) / d
      const push = (r * 2 - d) / 2
      a.x -= nx * push
      a.y -= ny * push
      b.x += nx * push
      b.y += ny * push
      const va = a.vx * nx + a.vy * ny
      const vb = b.vx * nx + b.vy * ny
      if (va <= vb) continue
      a.vx += (vb - va) * nx
      a.vy += (vb - va) * ny
      b.vx += (va - vb) * nx
      b.vy += (va - vb) * ny
      const loser = va > -vb ? b : a
      if (loser.flash === 0) {
        loser.hp--
        loser.flash = 24
        hit = true
      }
    }
  }
  return hit
}

const radius = (t: number) => Math.min(24 + t * 0.7, 48)

function draw(ctx: CanvasRenderingContext2D, balls: Ball[], t: number) {
  ctx.clearRect(0, 0, SIZE, SIZE)
  const r = radius(t)
  balls.forEach((b, i) => {
    if (b.hp <= 0) return
    const color = TEAMS[i].neon
    ctx.shadowColor = color
    ctx.shadowBlur = 16
    ctx.strokeStyle = b.flash ? "#ffffff" : color
    ctx.fillStyle = `${color}40`
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(b.x, b.y, r - 2, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.shadowBlur = 0
    ctx.fillStyle = color
    for (let p = 0; p < b.hp; p++) {
      ctx.beginPath()
      ctx.arc(b.x + (p - (b.hp - 1) / 2) * 11, b.y, 3.5, 0, Math.PI * 2)
      ctx.fill()
    }
  })
}

export function Arena({ lang }: { lang: "pt" | "en" }) {
  const t = COPY[lang]
  const canvas = useRef<HTMLCanvasElement>(null)
  const [pick, setPick] = useState<number | null>(null)
  const [winner, setWinner] = useState<number | null>(null)
  const [hp, setHp] = useState([HP, HP, HP, HP])
  const [round, setRound] = useState(0)
  const [score, setScore] = useState({ right: 0, total: 0 })
  const live = pick !== null && winner === null

  useEffect(() => {
    const ctx = canvas.current?.getContext("2d")
    if (!ctx) return
    const balls = newBalls()
    draw(ctx, balls, 0)
    if (round === 0) return
    let raf = 0
    let last = 0
    let acc = 0
    let time = 0
    const frame = (now: number) => {
      acc += last ? Math.min((now - last) / 1000, 0.1) : 0
      last = now
      let changed = false
      while (acc >= 1 / 60) {
        acc -= 1 / 60
        time += 1 / 60
        changed = step(balls, time) || changed
      }
      draw(ctx, balls, time)
      if (changed) setHp(balls.map((b) => b.hp))
      const alive = balls.filter((b) => b.hp > 0)
      if (alive.length === 1) {
        const w = balls.indexOf(alive[0])
        setWinner(w)
        setScore((s) => ({ right: s.right + (w === pick ? 1 : 0), total: s.total + 1 }))
        return
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
    // só uma rodada nova reinicia a simulação; `pick` não muda durante ela
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round])

  function start(i: number) {
    setPick(i)
    setWinner(null)
    setHp([HP, HP, HP, HP])
    setRound((r) => r + 1)
  }

  const status =
    pick === null ? t.idle : winner === null ? t.live(TEAMS[pick].name) : winner === pick ? t.won(TEAMS[winner].name) : t.lost(TEAMS[winner].name)

  return (
    <div className="w-full max-w-[420px]">
      <canvas
        ref={canvas}
        width={SIZE}
        height={SIZE}
        role="img"
        aria-label={t.canvas}
        className="block aspect-square w-full rounded-[22px] border-[3px] border-[#F0357F] bg-[#070A1C]"
        style={{ boxShadow: "0 0 18px #F0357F66, inset 0 0 18px #F0357F33" }}
      />
      <div className="mt-4 flex items-baseline justify-between gap-3">
        <p aria-live="polite" className="font-bold">{status}</p>
        {score.total > 0 && <p className="shrink-0 text-sm text-[#8E97C8]">{t.score(score.right, score.total)}</p>}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        {TEAMS.map((team, i) => (
          <button
            key={team.name}
            onClick={() => start(i)}
            disabled={live}
            aria-pressed={pick === i}
            className="flex min-h-14 items-center justify-between rounded-xl px-4 text-[#0A0E26] outline-offset-2 transition-transform focus-visible:outline-2 focus-visible:outline-white enabled:cursor-pointer enabled:active:translate-y-1"
            style={{
              backgroundColor: team.pad,
              boxShadow: `inset 0 -5px 0 #0000002e${pick === i ? ", 0 0 0 3px #fff" : ""}`,
              opacity: hp[i] ? 1 : 0.35,
            }}
          >
            <span className="font-extrabold">{team.name}</span>
            <span className="text-sm font-bold">{hp[i] ? "♥\uFE0E".repeat(hp[i]) : t.out}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
