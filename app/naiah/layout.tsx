import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Naiah: seu ciclo é só seu",
  description: "App de ciclo menstrual sem conta, sem nuvem e sem internet. Tudo criptografado no seu celular. Em breve para Android.",
  icons: { icon: "/naiah/icon.png" },
}

export default function NaiahLayout({ children }: { children: React.ReactNode }) {
  return children
}
