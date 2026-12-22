import type { Metadata } from "next"
import { Roboto } from "next/font/google"

const roboto = Roboto({
  subsets: ["latin"],
  weight: ["400", "500", "700", "800"],
})

export const metadata: Metadata = {
  title: "Naiah — Política de Privacidade",
  description:
    "O Naiah é um app de rastreio de ciclo menstrual local-first: não tem conta, não tem servidor e nenhum dado sai do seu aparelho. Política de privacidade completa.",
}

// Página com identidade própria do Naiah (tema Diário: papel e tinta — ver
// naia/ui/theme/tokens.ts, diarioLight), independente do tema cyberpunk do
// resto do portfólio: texto de privacidade precisa de contraste alto e
// leitura longa, não do fundo escuro/ciano do site.
export default function NaiahPrivacidadeLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${roboto.className} min-h-screen bg-[#F7F2EA] antialiased`}>
      {children}
    </div>
  )
}
