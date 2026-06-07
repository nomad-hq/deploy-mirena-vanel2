import Link from "next/link"
import { NomadPricing, NomadProducts } from "@nomad/sdk/react"

export const metadata = { title: "Pricing — Mirena Vanel2" }

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-zinc-200">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="text-lg font-bold tracking-tight">
            Mirena Vanel2
          </Link>
          <nav className="flex items-center gap-6 text-sm">
            <Link href="/sign-in" className="text-zinc-600 hover:text-zinc-900">
              Sign in
            </Link>
            <Link
              href="/sign-up"
              className="rounded-lg bg-zinc-900 px-4 py-2 font-medium text-white hover:bg-zinc-700"
            >
              Get started
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-16">
        <div className="text-center">
          <h1 className="text-4xl font-extrabold tracking-tight">Simple, transparent pricing</h1>
          <p className="mx-auto mt-4 max-w-lg text-zinc-600">
            Start free, upgrade when you need more. Subscriptions unlock the premium
            features inside the app.
          </p>
        </div>

        <section className="mt-14">
          <NomadPricing projectId="6bcc2d87-09c5-4eb0-a49c-ed24570cfd7f" />
        </section>

        <section className="mt-20">
          <div className="text-center">
            <h2 className="text-2xl font-bold tracking-tight">One-time purchases</h2>
            <p className="mx-auto mt-3 max-w-lg text-sm text-zinc-600">
              Prefer to pay once? Grab a one-time product below.
            </p>
          </div>
          <div className="mt-10">
            <NomadProducts projectId="6bcc2d87-09c5-4eb0-a49c-ed24570cfd7f" />
          </div>
        </section>
      </main>

      <footer className="border-t border-zinc-200">
        <div className="mx-auto max-w-6xl px-6 py-8 text-sm text-zinc-500">
          © {new Date().getFullYear()} Mirena Vanel2. All rights reserved.
        </div>
      </footer>
    </div>
  )
}
