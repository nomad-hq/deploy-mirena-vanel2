import Link from "next/link"
import { getSubscription } from "@/lib/nomad-server"

export const metadata = { title: "Premium — Mirena Vanel2" }

export default async function PremiumPage() {
  const subscription = await getSubscription()

  if (!subscription.active) {
    return (
      <div className="mx-auto max-w-lg py-16 text-center">
        <div className="text-5xl">💎</div>
        <h1 className="mt-4 text-2xl font-bold">This is a premium feature</h1>
        <p className="mt-3 text-sm leading-relaxed text-zinc-600">
          Advanced analytics, exports and priority support are available on an
          active subscription. Pick a plan to unlock them instantly.
        </p>
        <Link
          href="/pricing"
          className="mt-8 inline-block rounded-lg bg-zinc-900 px-6 py-3 text-sm font-semibold text-white hover:bg-zinc-700"
        >
          See pricing
        </Link>
      </div>
    )
  }

  return (
    <div>
      <h1 className="text-2xl font-bold">Premium analytics</h1>
      <p className="mt-1 text-sm text-zinc-600">
        Thanks for subscribing{subscription.planName ? ` to ${subscription.planName}` : ""}! Here are
        your advanced insights.
      </p>
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { label: "Monthly active users", value: "1,284", delta: "+12.4%" },
          { label: "Conversion rate", value: "4.7%", delta: "+0.8%" },
          { label: "MRR", value: "$3,920", delta: "+9.1%" },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-xl border border-zinc-200 p-5">
            <div className="text-xs font-medium uppercase tracking-wide text-zinc-500">
              {kpi.label}
            </div>
            <div className="mt-2 text-2xl font-bold">{kpi.value}</div>
            <div className="mt-1 text-xs font-medium text-emerald-600">{kpi.delta} this month</div>
          </div>
        ))}
      </div>
    </div>
  )
}
