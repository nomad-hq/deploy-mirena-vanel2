import { cookies } from "next/headers"

const NOMAD_BASE = "https://nomad.red"
const PROJECT_ID = "6bcc2d87-09c5-4eb0-a49c-ed24570cfd7f"

export type ServerUser = {
  id: string
  email: string
  name: string | null
  emailVerified: boolean
}

export async function getServerUser(): Promise<ServerUser | null> {
  const token = (await cookies()).get("nomad_token")?.value
  if (!token) return null
  const res = await fetch(`${NOMAD_BASE}/api/sdk/v1/auth/me`, {
    headers: {
      "X-Nomad-Project-Id": PROJECT_ID,
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
  })
  if (!res.ok) return null
  const data = await res.json()
  return data.user as ServerUser
}

export type Subscription = {
  active: boolean
  planName: string | null
}

/**
 * Best-effort subscription lookup for the signed-in user.
 * Nomad surfaces the subscription on the /auth/me payload once the creator has
 * enabled checkout; until then every user is on the free tier.
 */
export async function getSubscription(): Promise<Subscription> {
  const token = (await cookies()).get("nomad_token")?.value
  if (!token) return { active: false, planName: null }
  const res = await fetch(`${NOMAD_BASE}/api/sdk/v1/auth/me`, {
    headers: {
      "X-Nomad-Project-Id": PROJECT_ID,
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
  })
  if (!res.ok) return { active: false, planName: null }
  const data = await res.json()
  // Tolerate the several shapes Nomad may use for the subscription record.
  const sub =
    data.subscription ??
    data.user?.subscription ??
    (data.user?.metadata as Record<string, unknown> | undefined)?.subscription
  if (sub && typeof sub === "object") {
    const s = sub as { status?: string; active?: boolean; planName?: string; plan?: { name?: string } }
    const active = s.active === true || s.status === "active" || s.status === "trialing"
    return { active, planName: s.planName ?? s.plan?.name ?? null }
  }
  return { active: false, planName: null }
}
