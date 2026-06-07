import type { Metadata } from "next"
import "./globals.css"

export const metadata: Metadata = {
  title: "Mirena Vanel2",
  description: "Mirena Vanel2 — your new favorite SaaS, hosted on Nomad.",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-white text-zinc-900 antialiased">{children}</body>
    </html>
  )
}
