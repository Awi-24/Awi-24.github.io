import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Eddie: editor de Markdown que já abre formatado",
  description: "Editor e leitor de Markdown WYSIWYG, leve e open source, para Windows, Linux e macOS. Antes, ez.down.",
}

export default function EddieLayout({ children }: { children: React.ReactNode }) {
  return children
}
