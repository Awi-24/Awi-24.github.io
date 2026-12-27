import type { Metadata } from "next"

// O ez.down virou Eddie: o endereço antigo, já divulgado, leva ao novo.
export const metadata: Metadata = { title: "Eddie", alternates: { canonical: "/eddie/" } }

export default function EzDownRedirect() {
  return (
    <>
      <meta httpEquiv="refresh" content="0; url=/eddie/" />
      <a href="/eddie/">Eddie</a>
    </>
  )
}
