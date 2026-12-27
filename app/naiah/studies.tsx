// Cada estudo que o Naiah cita, com um desenho do próprio resultado.
// Números e fontes: naia/ui/i18n/messages.ts ("Como o Naiah calcula").

const DAYS = Array.from({ length: 28 }, (_, i) => i + 1)

/** 28 dias em duas fileiras, com um intervalo marcado. */
function Month({ from, to, crossed }: { from: number; to: number; crossed?: boolean }) {
  return DAYS.map((d) => {
    const x = 16 + ((d - 1) % 14) * 19
    const y = d > 14 ? 60 : 32
    const on = d >= from && d <= to
    return (
      <g key={d}>
        <circle cx={x} cy={y} r={6.5} fill={on && !crossed ? "var(--accent)" : "none"} stroke={on ? "var(--accent)" : "var(--line)"} strokeWidth={2} />
        {on && crossed && <path d={`M${x - 4.6} ${y + 4.6}l9.2 -9.2`} stroke="var(--accent)" strokeWidth={2} />}
      </g>
    )
  })
}

/** Fase lútea numa régua de 0 a 20 dias, igual nos dois estudos para dar para comparar. */
const at = (day: number) => 10 + day * 13
function Ruler({ children }: { children: React.ReactNode }) {
  return (
    <>
      <path d={`M${at(0)} 72H${at(20)}`} stroke="var(--line)" strokeWidth={2} />
      {Array.from({ length: 21 }, (_, d) => <path key={d} d={`M${at(d)} 72v${d % 5 ? 4 : 9}`} stroke="var(--line)" strokeWidth={2} />)}
      {children}
    </>
  )
}
const bell = `M${DAYS.concat(29, 30, 31, 32, 33).map((_, i) => {
  const day = 14.13 + (i - 16) * 0.3
  return `${at(day).toFixed(1)} ${(72 - 58 * Math.exp(-((day - 14.13) ** 2) / (2 * 1.41 ** 2))).toFixed(1)}`
}).join("L")}`

const DRAWINGS = [
  // 6 dias que terminam na ovulação
  <g key="w95">
    {[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={30 + i * 44} cy={46} r={i === 5 ? 11 : 13} fill="var(--accent)" fillOpacity={0.3 + i * 0.14} />)}
    <circle cx={250} cy={46} r={18} fill="none" stroke="var(--ink)" strokeWidth={2.5} />
  </g>,
  <Month key="w00" from={6} to={21} />,
  <Month key="a02" from={8} to={19} crossed />,
  <Ruler key="l84">
    <path d={bell} fill="var(--accent)" fillOpacity={0.22} stroke="var(--accent)" strokeWidth={2.5} />
    <path d={`M${at(14.13)} 14V72`} stroke="var(--ink)" strokeWidth={2.5} />
  </Ruler>,
  <Ruler key="b19">
    <rect x={at(7)} y={36} width={at(17) - at(7)} height={20} rx={10} fill="var(--accent)" fillOpacity={0.22} stroke="var(--accent)" strokeWidth={2.5} />
    <path d={`M${at(12.4)} 26V72`} stroke="var(--ink)" strokeWidth={2.5} />
  </Ruler>,
  // Pessoas de idades diferentes
  <g key="g20" fill="var(--accent)">
    {[0.62, 0.74, 0.86, 1, 0.94].map((k, i) => (
      <g key={i} transform={`translate(${36 + i * 52} 80) scale(${k})`} fillOpacity={0.35 + i * 0.15}>
        <circle cy={-56} r={12} />
        <path d="M-18 0v-20a18 18 0 0 1 36 0V0z" />
      </g>
    ))}
  </g>,
]

const STUDIES = {
  pt: [
    ["6 dias", "A gravidez só aconteceu com relações nos 6 dias que terminam na ovulação.", "Define o tamanho do período fértil.", "New England Journal of Medicine"],
    ["Do 6º ao 21º dia", "Em qualquer um desses dias, havia pelo menos 10% de chance de estar no período fértil.", "Por isso a janela do app é larga.", "BMJ"],
    ["12% de falha", "Evitar os dias 8 a 19 ainda resultou em gravidez para cerca de 12% no uso típico.", "Por isso o app avisa que calendário não é contraceptivo.", "Contraception"],
    ["14 dias", "É a duração média entre a ovulação e a menstruação, medida pelo hormônio LH.", "Ajuda a estimar quando você ovula.", "British Journal of Obstetrics and Gynaecology"],
    ["612 mil ciclos", "Em ciclos do dia a dia, essa mesma fase durou 12,4 dias em média, e variou de 7 a 17.", "Os estudos discordam, então o app usa uma margem maior.", "npj Digital Medicine"],
    ["Cada idade, um ritmo", "Um estudo global mediu a duração do ciclo por faixa etária.", "É o ponto de partida até o app conhecer você.", "Journal of Medical Internet Research"],
  ],
  en: [
    ["6 days", "Pregnancy only happened with sex in the 6 days ending on ovulation.", "Sets the length of the fertile window.", "New England Journal of Medicine"],
    ["Day 6 to day 21", "On any of these days there was at least a 10% chance of being in the fertile window.", "That is why the app's window is wide.", "BMJ"],
    ["12% failure", "Avoiding days 8 to 19 still led to pregnancy for about 12% with typical use.", "That is why the app warns that a calendar is not birth control.", "Contraception"],
    ["14 days", "The average time from ovulation to the next period, measured by the LH hormone.", "Helps estimate when you ovulate.", "British Journal of Obstetrics and Gynaecology"],
    ["612 thousand cycles", "In everyday cycles, that same phase averaged 12.4 days and ranged from 7 to 17.", "The studies disagree, so the app uses a wider margin.", "npj Digital Medicine"],
    ["Every age, its own pace", "A global study measured cycle length by age group.", "It is the starting point until the app knows you.", "Journal of Medical Internet Research"],
  ],
}
const AUTHORS = ["Wilcox, 1995", "Wilcox, 2000", "Arévalo, 2002", "Lenton, 1984", "Bull, 2019", "Grieger & Norman, 2020"]

export function Studies({ lang }: { lang: "pt" | "en" }) {
  return (
    <ul className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
      {STUDIES[lang].map(([finding, text, use, journal], i) => (
        <li key={AUTHORS[i]} className="flex flex-col rounded-2xl border-2 border-[var(--ink)] bg-[#FFFDF8] p-6">
          <svg viewBox="0 0 280 92" className="w-full" aria-hidden>{DRAWINGS[i]}</svg>
          <h3 className="mt-5 text-2xl font-extrabold tracking-tight">{finding}</h3>
          <p className="mt-2 leading-relaxed text-[var(--muted)]">{text}</p>
          <p className="mt-3 mb-5 font-medium leading-relaxed">{use}</p>
          <p className="mt-auto border-t border-[var(--line)] pt-4 text-sm leading-snug text-[var(--muted)]"><strong className="text-[var(--ink)]">{AUTHORS[i]}</strong><br />{journal}</p>
        </li>
      ))}
    </ul>
  )
}
