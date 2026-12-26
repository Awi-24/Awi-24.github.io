"use client"

import type { ReactNode } from "react"
import { motion, type MotionStyle } from "framer-motion"
import s from "./naiah.module.css"

// Celular em 3D só com CSS: fatias empilhadas em Z dão a espessura, com uma face na frente e outra atrás.
const SLICES = Array.from({ length: 9 }, (_, i) => i / 8 - 0.5)

export function Phone({ style, children, className = "" }: { style: MotionStyle; children?: ReactNode; className?: string }) {
  return (
    <motion.div className={`${s.phone} ${className}`} style={style} aria-hidden>
      {SLICES.map((z) => (
        <div key={z} className={s.slice} style={{ transform: `translateZ(calc(var(--depth) * ${z}))` }} />
      ))}
      <div className={s.front}>
        <div className={s.screen}>{children}</div>
      </div>
      <div className={s.back}>
        <div className={s.cameras}><i /><i /></div>
        <div className={s.moon} />
      </div>
    </motion.div>
  )
}
