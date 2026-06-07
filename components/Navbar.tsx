"use client"
import Link from "next/link"
import { NomadUserButton } from "@nomad/sdk/react"

export function Navbar() {
  return (
    <nav className="flex items-center justify-between border-b border-zinc-200 px-6 py-3">
      <div className="flex items-center gap-6">
        <Link href="/app" className="font-bold text-zinc-900">
          Mirena Vanel2
        </Link>
        <Link href="/app" className="text-sm text-zinc-600 hover:text-zinc-900">
          Dashboard
        </Link>
        <Link href="/app/premium" className="text-sm text-zinc-600 hover:text-zinc-900">
          Premium
        </Link>
        <Link href="/pricing" className="text-sm text-zinc-600 hover:text-zinc-900">
          Pricing
        </Link>
      </div>
      <NomadUserButton
        projectId="6bcc2d87-09c5-4eb0-a49c-ed24570cfd7f"
        profileUrl="/app/profile"
        afterSignOutUrl="/"
      />
    </nav>
  )
}
