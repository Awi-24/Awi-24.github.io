import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Arena Slop",
  description: "Pick a color and watch the chaos. 14 arcade simulations in one feed, coming soon to Android.",
  icons: { icon: "/arena-slop/icon.png" },
}

export default function ArenaSlopLayout({ children }: { children: React.ReactNode }) {
  return children
}
