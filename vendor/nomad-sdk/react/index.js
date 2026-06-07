"use client"

// @nomad/sdk/react — ready-made auth + billing UI for Nomad projects.
// Components are styled with inline styles so they work with or without Tailwind.
// API surface (verified against https://nomad.red/api/sdk/v1):
//   POST /auth/signup | /auth/signin | /auth/signout
//   GET  /auth/me     | /auth/config | /auth/sessions
//   POST /auth/send-verification | /auth/request-password-reset | /auth/reset-password
//   GET  /auth/oauth/{provider}/init?projectId=&redirectTo=   (redirectTo must be https)
//   GET  /projects/{pid}/plans | /projects/{pid}/products      (public)
//   POST /projects/{pid}/checkout {planId|productId, successUrl, cancelUrl}  (Bearer)

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react"

// ---------------------------------------------------------------------------
// Config helpers
// ---------------------------------------------------------------------------

const DEFAULT_BASE_URL = "https://nomad.red"

function resolveBaseUrl(baseUrl) {
  return (
    baseUrl ||
    (typeof process !== "undefined" && process.env?.NEXT_PUBLIC_NOMAD_BASE_URL) ||
    DEFAULT_BASE_URL
  ).replace(/\/+$/, "")
}

function resolveProjectId(projectId) {
  const pid =
    projectId ||
    (typeof process !== "undefined" && process.env?.NEXT_PUBLIC_NOMAD_PROJECT_ID)
  if (!pid) {
    throw new Error(
      "Nomad: NEXT_PUBLIC_NOMAD_PROJECT_ID is required — pass projectId=\"…\" as a prop."
    )
  }
  return pid
}

// ---------------------------------------------------------------------------
// Session storage (localStorage + nomad_token cookie for SSR/middleware)
// ---------------------------------------------------------------------------

function storageKey(projectId) {
  return `nomad:auth:${projectId}`
}

function readSession(projectId) {
  if (typeof window === "undefined") return null
  try {
    const raw = window.localStorage.getItem(storageKey(projectId))
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function setTokenCookie(token) {
  if (typeof document === "undefined") return
  const secure = window.location.protocol === "https:" ? "; Secure" : ""
  document.cookie = `nomad_token=${encodeURIComponent(token)}; Path=/; Max-Age=2592000; SameSite=Lax${secure}`
}

function clearTokenCookie() {
  if (typeof document === "undefined") return
  document.cookie = "nomad_token=; Path=/; Max-Age=0; SameSite=Lax"
}

function writeSession(projectId, session) {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(storageKey(projectId), JSON.stringify(session))
  } catch {}
  if (session?.token) setTokenCookie(session.token)
}

function clearSession(projectId) {
  if (typeof window === "undefined") return
  try {
    window.localStorage.removeItem(storageKey(projectId))
  } catch {}
  clearTokenCookie()
}

// ---------------------------------------------------------------------------
// Fetch helper
// ---------------------------------------------------------------------------

async function api(baseUrl, projectId, path, { method = "GET", body, token } = {}) {
  const headers = {
    "Content-Type": "application/json",
    "X-Nomad-Project-Id": projectId,
  }
  if (token) headers["Authorization"] = `Bearer ${token}`
  let res
  try {
    res = await fetch(`${baseUrl}/api/sdk/v1${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw Object.assign(new Error("Could not reach Nomad"), { code: "NETWORK_ERROR" })
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw Object.assign(new Error(data.error || `Request failed (${res.status})`), {
      code: data.code || "UNKNOWN",
      status: res.status,
    })
  }
  return data
}

// ---------------------------------------------------------------------------
// Shared inline styles (Clerk-like, neutral zinc palette)
// ---------------------------------------------------------------------------

const ui = {
  page: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "#fafafa",
    padding: 24,
    fontFamily:
      "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  },
  card: {
    width: "100%",
    maxWidth: 400,
    background: "#ffffff",
    border: "1px solid #e4e4e7",
    borderRadius: 16,
    boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
    padding: 32,
    boxSizing: "border-box",
    color: "#18181b",
  },
  title: { fontSize: 20, fontWeight: 700, margin: 0, textAlign: "center" },
  subtitle: {
    fontSize: 13.5,
    color: "#71717a",
    margin: "6px 0 24px",
    textAlign: "center",
  },
  label: {
    display: "block",
    fontSize: 13,
    fontWeight: 500,
    marginBottom: 6,
    color: "#3f3f46",
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "9px 12px",
    fontSize: 14,
    border: "1px solid #d4d4d8",
    borderRadius: 8,
    outline: "none",
    background: "#fff",
    color: "#18181b",
  },
  field: { marginBottom: 14 },
  primaryBtn: {
    width: "100%",
    padding: "10px 14px",
    fontSize: 14,
    fontWeight: 600,
    color: "#fff",
    background: "#18181b",
    border: "none",
    borderRadius: 8,
    cursor: "pointer",
  },
  oauthBtn: {
    width: "100%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: "9px 14px",
    fontSize: 14,
    fontWeight: 500,
    color: "#18181b",
    background: "#fff",
    border: "1px solid #d4d4d8",
    borderRadius: 8,
    cursor: "pointer",
    marginBottom: 10,
  },
  divider: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    margin: "18px 0",
    color: "#a1a1aa",
    fontSize: 12,
  },
  dividerLine: { flex: 1, height: 1, background: "#e4e4e7" },
  error: {
    background: "#fef2f2",
    border: "1px solid #fecaca",
    color: "#b91c1c",
    fontSize: 13,
    borderRadius: 8,
    padding: "9px 12px",
    marginBottom: 14,
  },
  success: {
    background: "#f0fdf4",
    border: "1px solid #bbf7d0",
    color: "#15803d",
    fontSize: 13,
    borderRadius: 8,
    padding: "9px 12px",
    marginBottom: 14,
  },
  footer: { fontSize: 13.5, color: "#71717a", textAlign: "center", marginTop: 20 },
  link: { color: "#18181b", fontWeight: 600, textDecoration: "none", cursor: "pointer" },
  mutedBtn: {
    background: "none",
    border: "none",
    padding: 0,
    font: "inherit",
    fontSize: 13,
    color: "#71717a",
    cursor: "pointer",
    textDecoration: "underline",
  },
}

function Spinner({ size = 16, color = "#71717a" }) {
  return (
    <span
      style={{
        display: "inline-block",
        width: size,
        height: size,
        border: `2px solid ${color}`,
        borderTopColor: "transparent",
        borderRadius: "50%",
        animation: "nomad-spin 0.7s linear infinite",
        verticalAlign: "middle",
      }}
    />
  )
}

function GlobalKeyframes() {
  return (
    <style>{`@keyframes nomad-spin { from { transform: rotate(0) } to { transform: rotate(360deg) } }`}</style>
  )
}

function GoogleIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.1A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.43.34-2.1V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.07.56 4.21 1.65l3.16-3.16A11 11 0 0 0 2.18 7.06L5.84 9.9C6.71 7.3 9.14 5.38 12 5.38Z"
      />
    </svg>
  )
}

function GitHubIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="#18181b" aria-hidden="true">
      <path d="M12 .3a12 12 0 0 0-3.8 23.38c.6.12.83-.26.83-.57L9 21.07c-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.34-1.76-1.34-1.76-1.08-.74.09-.73.09-.73 1.2.09 1.83 1.24 1.83 1.24 1.07 1.83 2.8 1.3 3.49 1 .1-.78.42-1.31.76-1.61-2.66-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.13-.3-.54-1.52.11-3.18 0 0 1-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.28-1.55 3.29-1.23 3.29-1.23.65 1.66.24 2.88.12 3.18a4.65 4.65 0 0 1 1.23 3.22c0 4.61-2.8 5.63-5.48 5.92.43.37.81 1.1.81 2.22l-.01 3.29c0 .31.21.69.83.57A12 12 0 0 0 12 .3Z" />
    </svg>
  )
}

// ---------------------------------------------------------------------------
// Hooks
// ---------------------------------------------------------------------------

function useAuthConfig(baseUrl, projectId) {
  const [config, setConfig] = useState(null)
  const [error, setError] = useState(null)
  useEffect(() => {
    let on = true
    api(baseUrl, projectId, "/auth/config")
      .then((c) => on && setConfig(c))
      .catch((e) => on && setError(e))
    return () => {
      on = false
    }
  }, [baseUrl, projectId])
  return { config, error }
}

function startOAuth(baseUrl, projectId, provider) {
  // The init endpoint requires an https redirectTo; on plain-http localhost the
  // round-trip back to the app is impossible, so explain instead of failing.
  if (typeof window === "undefined") return
  if (window.location.protocol !== "https:") {
    window.alert(
      `${provider === "google" ? "Google" : "GitHub"} sign-in needs the deployed HTTPS URL of this app (OAuth can't redirect back to plain http://localhost). Use email/password locally.`
    )
    return
  }
  const redirectTo = `${window.location.origin}/oauth-callback`
  window.location.href = `${baseUrl}/api/sdk/v1/auth/oauth/${provider}/init?projectId=${encodeURIComponent(projectId)}&redirectTo=${encodeURIComponent(redirectTo)}`
}

function OAuthButtons({ baseUrl, projectId, methods, busy }) {
  const buttons = []
  if (methods?.google)
    buttons.push(
      <button
        key="google"
        type="button"
        disabled={busy}
        style={ui.oauthBtn}
        onClick={() => startOAuth(baseUrl, projectId, "google")}
      >
        <GoogleIcon /> Continue with Google
      </button>
    )
  if (methods?.github)
    buttons.push(
      <button
        key="github"
        type="button"
        disabled={busy}
        style={ui.oauthBtn}
        onClick={() => startOAuth(baseUrl, projectId, "github")}
      >
        <GitHubIcon /> Continue with GitHub
      </button>
    )
  return buttons.length ? <div>{buttons}</div> : null
}

// ---------------------------------------------------------------------------
// <NomadSignIn />
// ---------------------------------------------------------------------------

export function NomadSignIn({ projectId, baseUrl, signUpUrl = "/sign-up", afterSignInUrl = "/" }) {
  const pid = resolveProjectId(projectId)
  const base = resolveBaseUrl(baseUrl)
  const { config } = useAuthConfig(base, pid)
  const [mode, setMode] = useState("signin") // signin | forgot | forgot-sent
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  const methods = config?.methods

  async function onSubmit(e) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      const data = await api(base, pid, "/auth/signin", {
        method: "POST",
        body: { email, password },
      })
      writeSession(pid, { token: data.token, user: data.user })
      window.location.assign(data.user?.emailVerified ? afterSignInUrl : "/verify-email")
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  async function onForgot(e) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      await api(base, pid, "/auth/request-password-reset", {
        method: "POST",
        body: { email },
      })
      setMode("forgot-sent")
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={ui.page}>
      <GlobalKeyframes />
      <div style={ui.card}>
        <h1 style={ui.title}>
          {mode === "signin" ? `Sign in${config?.projectName ? ` to ${config.projectName}` : ""}` : "Reset your password"}
        </h1>
        <p style={ui.subtitle}>
          {mode === "signin"
            ? "Welcome back! Please sign in to continue."
            : mode === "forgot"
              ? "We'll email you a link to reset your password."
              : "Check your inbox."}
        </p>

        {error && <div style={ui.error}>{error}</div>}

        {!config && !error && (
          <div style={{ textAlign: "center", padding: 20 }}>
            <Spinner size={22} />
          </div>
        )}

        {config && mode === "signin" && (
          <>
            <OAuthButtons baseUrl={base} projectId={pid} methods={methods} busy={busy} />
            {methods?.emailPassword && (methods?.google || methods?.github) && (
              <div style={ui.divider}>
                <span style={ui.dividerLine} />
                or
                <span style={ui.dividerLine} />
              </div>
            )}
            {methods?.emailPassword && (
              <form onSubmit={onSubmit}>
                <div style={ui.field}>
                  <label style={ui.label}>Email address</label>
                  <input
                    style={ui.input}
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div style={ui.field}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <label style={ui.label}>Password</label>
                    <button type="button" style={ui.mutedBtn} onClick={() => setMode("forgot")}>
                      Forgot password?
                    </button>
                  </div>
                  <input
                    style={ui.input}
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
                <button type="submit" style={{ ...ui.primaryBtn, opacity: busy ? 0.7 : 1 }} disabled={busy}>
                  {busy ? <Spinner size={14} color="#fff" /> : "Sign in"}
                </button>
              </form>
            )}
            <p style={ui.footer}>
              Don&apos;t have an account?{" "}
              <a href={signUpUrl} style={ui.link}>
                Sign up
              </a>
            </p>
          </>
        )}

        {config && mode === "forgot" && (
          <form onSubmit={onForgot}>
            <div style={ui.field}>
              <label style={ui.label}>Email address</label>
              <input
                style={ui.input}
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <button type="submit" style={{ ...ui.primaryBtn, opacity: busy ? 0.7 : 1 }} disabled={busy}>
              {busy ? <Spinner size={14} color="#fff" /> : "Send reset link"}
            </button>
            <p style={ui.footer}>
              <button type="button" style={ui.mutedBtn} onClick={() => setMode("signin")}>
                Back to sign in
              </button>
            </p>
          </form>
        )}

        {config && mode === "forgot-sent" && (
          <>
            <div style={ui.success}>
              If an account exists for <strong>{email}</strong>, a password-reset link is on its way.
            </div>
            <p style={ui.footer}>
              <button type="button" style={ui.mutedBtn} onClick={() => setMode("signin")}>
                Back to sign in
              </button>
            </p>
          </>
        )}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// <NomadSignUp />
// ---------------------------------------------------------------------------

export function NomadSignUp({ projectId, baseUrl, signInUrl = "/sign-in", afterSignUpUrl = "/verify-email" }) {
  const pid = resolveProjectId(projectId)
  const base = resolveBaseUrl(baseUrl)
  const { config } = useAuthConfig(base, pid)
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  const methods = config?.methods

  async function onSubmit(e) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      const data = await api(base, pid, "/auth/signup", {
        method: "POST",
        body: { email, password, name: name || undefined },
      })
      writeSession(pid, { token: data.token, user: data.user })
      // Make sure the verification email goes out (no-op if signup already sent one).
      api(base, pid, "/auth/send-verification", { method: "POST", body: { email } }).catch(() => {})
      window.location.assign(afterSignUpUrl)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <div style={ui.page}>
      <GlobalKeyframes />
      <div style={ui.card}>
        <h1 style={ui.title}>Create your account</h1>
        <p style={ui.subtitle}>
          {config?.projectName ? `Get started with ${config.projectName}.` : "Welcome! Fill in the details to get started."}
        </p>

        {error && <div style={ui.error}>{error}</div>}

        {!config && (
          <div style={{ textAlign: "center", padding: 20 }}>
            <Spinner size={22} />
          </div>
        )}

        {config && (
          <>
            <OAuthButtons baseUrl={base} projectId={pid} methods={methods} busy={busy} />
            {methods?.emailPassword && (methods?.google || methods?.github) && (
              <div style={ui.divider}>
                <span style={ui.dividerLine} />
                or
                <span style={ui.dividerLine} />
              </div>
            )}
            {methods?.emailPassword && (
              <form onSubmit={onSubmit}>
                <div style={ui.field}>
                  <label style={ui.label}>Name</label>
                  <input
                    style={ui.input}
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div style={ui.field}>
                  <label style={ui.label}>Email address</label>
                  <input
                    style={ui.input}
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div style={ui.field}>
                  <label style={ui.label}>Password</label>
                  <input
                    style={ui.input}
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
                <button type="submit" style={{ ...ui.primaryBtn, opacity: busy ? 0.7 : 1 }} disabled={busy}>
                  {busy ? <Spinner size={14} color="#fff" /> : "Create account"}
                </button>
              </form>
            )}
            <p style={ui.footer}>
              Already have an account?{" "}
              <a href={signInUrl} style={ui.link}>
                Sign in
              </a>
            </p>
          </>
        )}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// <NomadVerifyEmail /> — polls /auth/me every 5s + resend button
// ---------------------------------------------------------------------------

export function NomadVerifyEmail({ projectId, baseUrl, afterVerifyUrl = "/" }) {
  const pid = resolveProjectId(projectId)
  const base = resolveBaseUrl(baseUrl)
  const [session, setSession] = useState(undefined) // undefined = loading
  const [resent, setResent] = useState(false)
  const [cooldown, setCooldown] = useState(0)
  const [error, setError] = useState(null)

  useEffect(() => {
    setSession(readSession(pid))
  }, [pid])

  // Poll the live user every 5 seconds until the email is verified.
  useEffect(() => {
    if (!session?.token) return
    let cancelled = false
    async function check() {
      try {
        const data = await api(base, pid, "/auth/me", { token: session.token })
        if (cancelled) return
        if (data.user?.emailVerified) {
          writeSession(pid, { token: session.token, user: data.user })
          window.location.assign(afterVerifyUrl)
        }
      } catch (err) {
        if (!cancelled && err.status === 401) {
          clearSession(pid)
          setSession(null)
        }
      }
    }
    check()
    const id = setInterval(check, 5000)
    return () => {
      cancelled = true
      clearInterval(id)
    }
  }, [base, pid, session, afterVerifyUrl])

  useEffect(() => {
    if (!cooldown) return
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(id)
  }, [cooldown])

  async function resend() {
    setError(null)
    try {
      await api(base, pid, "/auth/send-verification", {
        method: "POST",
        body: { email: session.user.email },
      })
      setResent(true)
      setCooldown(30)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div style={ui.page}>
      <GlobalKeyframes />
      <div style={{ ...ui.card, textAlign: "center" }}>
        <div style={{ fontSize: 40, marginBottom: 8 }}>✉️</div>
        <h1 style={ui.title}>Verify your email</h1>
        {session === undefined && (
          <div style={{ padding: 20 }}>
            <Spinner size={22} />
          </div>
        )}
        {session === null && (
          <p style={ui.subtitle}>
            You&apos;re not signed in.{" "}
            <a href="/sign-in" style={ui.link}>
              Sign in
            </a>{" "}
            first.
          </p>
        )}
        {session?.user && (
          <>
            <p style={ui.subtitle}>
              We sent a verification link to <strong>{session.user.email}</strong>.<br />
              Click it and this page will continue automatically.
            </p>
            {error && <div style={ui.error}>{error}</div>}
            {resent && !error && <div style={ui.success}>Verification email re-sent.</div>}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, color: "#a1a1aa", fontSize: 13, marginBottom: 18 }}>
              <Spinner size={13} /> Waiting for verification…
            </div>
            <button
              type="button"
              style={{ ...ui.primaryBtn, opacity: cooldown ? 0.6 : 1 }}
              disabled={!!cooldown}
              onClick={resend}
            >
              {cooldown ? `Resend email (${cooldown}s)` : "Resend email"}
            </button>
          </>
        )}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// <NomadOAuthCallback /> — token handoff from the provider redirect
// ---------------------------------------------------------------------------

export function NomadOAuthCallback({ projectId, baseUrl, afterCallbackUrl = "/" }) {
  const pid = resolveProjectId(projectId)
  const base = resolveBaseUrl(baseUrl)
  const [error, setError] = useState(null)
  const ran = useRef(false)

  useEffect(() => {
    if (ran.current) return
    ran.current = true
    const search = new URLSearchParams(window.location.search)
    const hash = new URLSearchParams((window.location.hash || "").replace(/^#/, ""))
    const token =
      search.get("token") ||
      search.get("nomad_token") ||
      search.get("session_token") ||
      hash.get("token") ||
      hash.get("nomad_token")
    const errParam = search.get("error") || search.get("error_description")

    if (!token) {
      setError(errParam || "No sign-in token found in the callback URL.")
      return
    }

    ;(async () => {
      try {
        const data = await api(base, pid, "/auth/me", { token })
        writeSession(pid, { token, user: data.user })
        window.location.replace(
          data.user?.emailVerified === false ? "/verify-email" : afterCallbackUrl
        )
      } catch (err) {
        setError(err.message)
      }
    })()
  }, [base, pid, afterCallbackUrl])

  return (
    <div style={ui.page}>
      <GlobalKeyframes />
      <div style={{ ...ui.card, textAlign: "center" }}>
        {!error ? (
          <>
            <div style={{ padding: 12 }}>
              <Spinner size={26} />
            </div>
            <h1 style={ui.title}>Signing you in…</h1>
            <p style={ui.subtitle}>Completing the secure sign-in. One moment.</p>
          </>
        ) : (
          <>
            <h1 style={ui.title}>Sign-in failed</h1>
            <p style={ui.subtitle}>{error}</p>
            <a href="/sign-in" style={{ ...ui.primaryBtn, display: "inline-block", textDecoration: "none", boxSizing: "border-box" }}>
              Back to sign in
            </a>
          </>
        )}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// <NomadUserButton /> — avatar + dropdown (manage account / sign out)
// ---------------------------------------------------------------------------

export function NomadUserButton({ projectId, baseUrl, profileUrl = "/app/profile", afterSignOutUrl = "/" }) {
  const pid = resolveProjectId(projectId)
  const base = resolveBaseUrl(baseUrl)
  const [session, setSession] = useState(null)
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)

  useEffect(() => {
    setSession(readSession(pid))
  }, [pid])

  useEffect(() => {
    function onDoc(e) {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener("mousedown", onDoc)
    return () => document.removeEventListener("mousedown", onDoc)
  }, [])

  const signOut = useCallback(async () => {
    const token = session?.token
    if (token) {
      api(base, pid, "/auth/signout", { method: "POST", token }).catch(() => {})
    }
    clearSession(pid)
    window.location.assign(afterSignOutUrl)
  }, [base, pid, session, afterSignOutUrl])

  if (!session?.user) {
    return (
      <a href="/sign-in" style={{ ...ui.link, fontSize: 14 }}>
        Sign in
      </a>
    )
  }

  const user = session.user
  const initial = (user.name || user.email || "?").trim().charAt(0).toUpperCase()

  const itemStyle = {
    display: "block",
    width: "100%",
    textAlign: "left",
    padding: "9px 14px",
    fontSize: 13.5,
    color: "#3f3f46",
    background: "none",
    border: "none",
    cursor: "pointer",
    textDecoration: "none",
    boxSizing: "border-box",
    fontFamily: "inherit",
  }

  return (
    <div ref={rootRef} style={{ position: "relative", fontFamily: "ui-sans-serif, system-ui, sans-serif" }}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="User menu"
        style={{
          width: 34,
          height: 34,
          borderRadius: "50%",
          border: "1px solid #e4e4e7",
          background: user.avatarUrl ? `center/cover url(${user.avatarUrl})` : "#18181b",
          color: "#fff",
          fontSize: 14,
          fontWeight: 600,
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 0,
        }}
      >
        {!user.avatarUrl && initial}
      </button>
      {open && (
        <div
          style={{
            position: "absolute",
            right: 0,
            top: 42,
            width: 240,
            background: "#fff",
            border: "1px solid #e4e4e7",
            borderRadius: 12,
            boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
            zIndex: 50,
            overflow: "hidden",
          }}
        >
          <div style={{ padding: "12px 14px", borderBottom: "1px solid #f4f4f5" }}>
            {user.name && (
              <div style={{ fontSize: 14, fontWeight: 600, color: "#18181b" }}>{user.name}</div>
            )}
            <div style={{ fontSize: 12.5, color: "#71717a", overflow: "hidden", textOverflow: "ellipsis" }}>
              {user.email}
            </div>
          </div>
          <a href={profileUrl} style={itemStyle}>
            ⚙️&nbsp;&nbsp;Manage account
          </a>
          <button type="button" onClick={signOut} style={{ ...itemStyle, borderTop: "1px solid #f4f4f5" }}>
            ↩️&nbsp;&nbsp;Sign out
          </button>
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// <NomadUserProfile /> — account, security, sessions, danger zone
// ---------------------------------------------------------------------------

export function NomadUserProfile({ projectId, baseUrl, afterDeleteUrl = "/" }) {
  const pid = resolveProjectId(projectId)
  const base = resolveBaseUrl(baseUrl)
  const [session, setSession] = useState(undefined)
  const [sessions, setSessions] = useState(null)
  const [notice, setNotice] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    const s = readSession(pid)
    setSession(s)
    if (!s?.token) return
    api(base, pid, "/auth/me", { token: s.token })
      .then((d) => {
        writeSession(pid, { token: s.token, user: d.user })
        setSession({ token: s.token, user: d.user })
      })
      .catch(() => {})
    api(base, pid, "/auth/sessions", { token: s.token })
      .then((d) => setSessions(d.sessions || []))
      .catch(() => setSessions([]))
  }, [base, pid])

  async function sendReset() {
    setError(null)
    setNotice(null)
    try {
      await api(base, pid, "/auth/request-password-reset", {
        method: "POST",
        body: { email: session.user.email },
      })
      setNotice("Password-reset email sent. Follow the link in your inbox to set a new password.")
    } catch (e) {
      setError(e.message)
    }
  }

  async function signOutEverywhere() {
    const token = session?.token
    if (token) await api(base, pid, "/auth/signout", { method: "POST", token }).catch(() => {})
    clearSession(pid)
    window.location.assign(afterDeleteUrl)
  }

  const section = {
    background: "#fff",
    border: "1px solid #e4e4e7",
    borderRadius: 16,
    padding: 24,
    marginBottom: 20,
    fontFamily: "ui-sans-serif, system-ui, sans-serif",
    color: "#18181b",
  }
  const h2 = { fontSize: 16, fontWeight: 700, margin: "0 0 4px" }
  const sub = { fontSize: 13, color: "#71717a", margin: "0 0 16px" }
  const row = { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderTop: "1px solid #f4f4f5", fontSize: 14 }
  const badge = (bg, fg, text) => (
    <span style={{ background: bg, color: fg, fontSize: 11.5, fontWeight: 600, borderRadius: 99, padding: "2px 10px" }}>{text}</span>
  )
  const smallBtn = {
    padding: "7px 14px",
    fontSize: 13,
    fontWeight: 600,
    borderRadius: 8,
    border: "1px solid #d4d4d8",
    background: "#fff",
    color: "#18181b",
    cursor: "pointer",
  }

  if (session === undefined)
    return (
      <div style={{ textAlign: "center", padding: 40 }}>
        <GlobalKeyframes />
        <Spinner size={24} />
      </div>
    )

  if (!session?.user)
    return (
      <div style={section}>
        Not signed in.{" "}
        <a href="/sign-in" style={ui.link}>
          Sign in
        </a>
      </div>
    )

  const user = session.user

  return (
    <div style={{ fontFamily: "ui-sans-serif, system-ui, sans-serif" }}>
      <GlobalKeyframes />
      {notice && <div style={ui.success}>{notice}</div>}
      {error && <div style={ui.error}>{error}</div>}

      {/* Account */}
      <div style={section}>
        <h2 style={h2}>Account</h2>
        <p style={sub}>Your profile information.</p>
        <div style={{ display: "flex", alignItems: "center", gap: 14, paddingBottom: 14 }}>
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: "50%",
              background: user.avatarUrl ? `center/cover url(${user.avatarUrl})` : "#18181b",
              color: "#fff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 20,
              fontWeight: 700,
            }}
          >
            {!user.avatarUrl && (user.name || user.email).charAt(0).toUpperCase()}
          </div>
          <div>
            <div style={{ fontWeight: 600 }}>{user.name || "—"}</div>
            <div style={{ fontSize: 13, color: "#71717a" }}>{user.email}</div>
          </div>
        </div>
        <div style={row}>
          <span>Email</span>
          <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
            {user.email}
            {user.emailVerified
              ? badge("#f0fdf4", "#15803d", "Verified")
              : badge("#fef2f2", "#b91c1c", "Unverified")}
          </span>
        </div>
        <div style={row}>
          <span>Member since</span>
          <span>{user.createdAt ? new Date(user.createdAt).toLocaleDateString() : "—"}</span>
        </div>
      </div>

      {/* Security */}
      <div style={section}>
        <h2 style={h2}>Security</h2>
        <p style={sub}>Manage your password.</p>
        <div style={row}>
          <span>Password</span>
          <button type="button" style={smallBtn} onClick={sendReset}>
            Send password-reset email
          </button>
        </div>
      </div>

      {/* Sessions */}
      <div style={section}>
        <h2 style={h2}>Active sessions</h2>
        <p style={sub}>Devices currently signed in to your account.</p>
        {sessions === null && <Spinner />}
        {sessions?.length === 0 && <div style={{ fontSize: 13.5, color: "#71717a" }}>No session data.</div>}
        {sessions?.map((s) => (
          <div key={s.id} style={row}>
            <span>
              {s.deviceType === "mobile" ? "📱" : "💻"}{" "}
              {[s.browser, s.os].filter(Boolean).join(" · ") || (s.deviceType || "Unknown device")}
              <span style={{ color: "#a1a1aa", fontSize: 12.5 }}>
                {" "}
                — {[s.city, s.country].filter(Boolean).join(", ") || s.ipAddress}
                {s.signInMethod ? ` · ${String(s.signInMethod).replace(/_/g, " ")}` : ""}
              </span>
            </span>
            <span style={{ display: "flex", gap: 8, alignItems: "center", color: "#a1a1aa", fontSize: 12.5 }}>
              {s.lastUsedAt ? new Date(s.lastUsedAt).toLocaleString() : ""}
              {s.isCurrent && badge("#eff6ff", "#1d4ed8", "This device")}
            </span>
          </div>
        ))}
      </div>

      {/* Danger zone */}
      <div style={{ ...section, border: "1px solid #fecaca" }}>
        <h2 style={{ ...h2, color: "#b91c1c" }}>Danger zone</h2>
        <p style={sub}>Sign out of this account on this device.</p>
        <div style={row}>
          <span>Sign out</span>
          <button
            type="button"
            style={{ ...smallBtn, border: "1px solid #fecaca", color: "#b91c1c" }}
            onClick={signOutEverywhere}
          >
            Sign out
          </button>
        </div>
        <p style={{ fontSize: 12.5, color: "#a1a1aa", margin: "10px 0 0" }}>
          To permanently delete your account and data, contact the app owner.
        </p>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Billing — <NomadPricing /> (subscription plans) + <NomadProducts /> (one-time)
// ---------------------------------------------------------------------------

function formatPrice(cents, currency) {
  const cur = (currency || "usd").toUpperCase()
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: cur,
      minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    }).format(cents / 100)
  } catch {
    return `${(cents / 100).toFixed(2)} ${cur}`
  }
}

function useCheckout(base, pid) {
  const [notice, setNotice] = useState(null)
  const [busyId, setBusyId] = useState(null)

  const checkout = useCallback(
    async (body, id) => {
      setNotice(null)
      const session = readSession(pid)
      if (!session?.token) {
        window.location.assign("/sign-up")
        return
      }
      setBusyId(id)
      try {
        const data = await api(base, pid, `/projects/${pid}/checkout`, {
          method: "POST",
          token: session.token,
          body: {
            ...body,
            successUrl: `${window.location.origin}/app?checkout=success`,
            cancelUrl: `${window.location.origin}/pricing?checkout=cancelled`,
          },
        })
        const url = data.url || data.checkoutUrl || data.sessionUrl
        if (url) {
          window.location.assign(url)
          return
        }
        setNotice({ type: "info", text: "Checkout created, but no redirect URL was returned." })
      } catch (err) {
        // Stripe Connect not enabled yet → friendly "coming soon" notice.
        setNotice({
          type: err.code === "CHECKOUT_FAILED" ? "info" : "error",
          text:
            err.code === "CHECKOUT_FAILED"
              ? "Payments are coming soon — the creator hasn't enabled checkout yet. Check back shortly!"
              : err.message,
        })
      } finally {
        setBusyId(null)
      }
    },
    [base, pid]
  )

  return { notice, busyId, checkout }
}

function Notice({ notice }) {
  if (!notice) return null
  return (
    <div
      style={{
        ...(notice.type === "error" ? ui.error : { ...ui.success, background: "#eff6ff", border: "1px solid #bfdbfe", color: "#1d4ed8" }),
        maxWidth: 560,
        margin: "0 auto 24px",
        textAlign: "center",
      }}
    >
      {notice.text}
    </div>
  )
}

export function NomadPricing({ projectId, baseUrl }) {
  const pid = resolveProjectId(projectId)
  const base = resolveBaseUrl(baseUrl)
  const [plans, setPlans] = useState(null)
  const [error, setError] = useState(null)
  const { notice, busyId, checkout } = useCheckout(base, pid)

  useEffect(() => {
    api(base, pid, `/projects/${pid}/plans`)
      .then((d) => setPlans(d.plans || []))
      .catch((e) => setError(e.message))
  }, [base, pid])

  const wrap = { fontFamily: "ui-sans-serif, system-ui, sans-serif", color: "#18181b" }

  if (error) return <div style={{ ...wrap, ...ui.error }}>{error}</div>
  if (plans === null)
    return (
      <div style={{ ...wrap, textAlign: "center", padding: 40 }}>
        <GlobalKeyframes />
        <Spinner size={24} />
      </div>
    )

  if (plans.length === 0)
    return (
      <div style={{ ...wrap, textAlign: "center", color: "#71717a", padding: "40px 0", fontSize: 14.5 }}>
        <GlobalKeyframes />
        <Notice notice={notice} />
        No plans are available yet — check back soon.
      </div>
    )

  return (
    <div style={wrap}>
      <GlobalKeyframes />
      <Notice notice={notice} />
      <div
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(auto-fit, minmax(240px, 1fr))`,
          gap: 20,
          alignItems: "stretch",
        }}
      >
        {plans.map((plan) => {
          const popular = !!plan.isMostPopular
          return (
            <div
              key={plan.id}
              style={{
                position: "relative",
                background: "#fff",
                border: popular ? "2px solid #18181b" : "1px solid #e4e4e7",
                borderRadius: 16,
                padding: 28,
                display: "flex",
                flexDirection: "column",
              }}
            >
              {popular && (
                <span
                  style={{
                    position: "absolute",
                    top: -12,
                    left: "50%",
                    transform: "translateX(-50%)",
                    background: "#18181b",
                    color: "#fff",
                    fontSize: 11.5,
                    fontWeight: 600,
                    borderRadius: 99,
                    padding: "3px 12px",
                    whiteSpace: "nowrap",
                  }}
                >
                  Most popular
                </span>
              )}
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>{plan.name}</h3>
              {plan.description && (
                <p style={{ margin: "6px 0 0", fontSize: 13, color: "#71717a" }}>{plan.description}</p>
              )}
              <div style={{ margin: "16px 0" }}>
                <span style={{ fontSize: 34, fontWeight: 800 }}>
                  {formatPrice(plan.priceMonthlyCents ?? plan.priceCents ?? 0, plan.currency)}
                </span>
                <span style={{ fontSize: 13.5, color: "#71717a" }}> /month</span>
              </div>
              <ul style={{ listStyle: "none", padding: 0, margin: "0 0 22px", flex: 1 }}>
                {(plan.features || []).map((f, i) => (
                  <li key={i} style={{ fontSize: 13.5, color: "#3f3f46", padding: "4px 0" }}>
                    <span style={{ color: "#16a34a", marginRight: 8 }}>✓</span>
                    {f}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                disabled={busyId === plan.id}
                onClick={() => checkout({ planId: plan.id }, plan.id)}
                style={{
                  ...ui.primaryBtn,
                  background: popular ? "#18181b" : "#fff",
                  color: popular ? "#fff" : "#18181b",
                  border: popular ? "none" : "1px solid #d4d4d8",
                  opacity: busyId === plan.id ? 0.7 : 1,
                }}
              >
                {busyId === plan.id ? <Spinner size={14} color={popular ? "#fff" : "#71717a"} /> : "Subscribe"}
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function NomadProducts({ projectId, baseUrl }) {
  const pid = resolveProjectId(projectId)
  const base = resolveBaseUrl(baseUrl)
  const [products, setProducts] = useState(null)
  const [error, setError] = useState(null)
  const { notice, busyId, checkout } = useCheckout(base, pid)

  useEffect(() => {
    api(base, pid, `/projects/${pid}/products`)
      .then((d) => setProducts(d.products || []))
      .catch((e) => setError(e.message))
  }, [base, pid])

  const wrap = { fontFamily: "ui-sans-serif, system-ui, sans-serif", color: "#18181b" }

  if (error) return <div style={{ ...wrap, ...ui.error }}>{error}</div>
  if (products === null)
    return (
      <div style={{ ...wrap, textAlign: "center", padding: 40 }}>
        <GlobalKeyframes />
        <Spinner size={24} />
      </div>
    )

  if (products.length === 0)
    return (
      <div style={{ ...wrap, textAlign: "center", color: "#71717a", padding: "40px 0", fontSize: 14.5 }}>
        <GlobalKeyframes />
        <Notice notice={notice} />
        No products are available yet — check back soon.
      </div>
    )

  return (
    <div style={wrap}>
      <GlobalKeyframes />
      <Notice notice={notice} />
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
          gap: 20,
        }}
      >
        {products.map((p) => (
          <div
            key={p.id}
            style={{
              background: "#fff",
              border: "1px solid #e4e4e7",
              borderRadius: 16,
              padding: 28,
              display: "flex",
              flexDirection: "column",
            }}
          >
            <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>{p.name}</h3>
            {p.description && (
              <p style={{ margin: "6px 0 0", fontSize: 13, color: "#71717a" }}>{p.description}</p>
            )}
            <div style={{ margin: "16px 0", flex: 1 }}>
              <span style={{ fontSize: 30, fontWeight: 800 }}>
                {formatPrice(p.priceCents ?? 0, p.currency)}
              </span>
              <span style={{ fontSize: 13.5, color: "#71717a" }}> one-time</span>
            </div>
            <button
              type="button"
              disabled={busyId === p.id}
              onClick={() => checkout({ productId: p.id, planId: p.planId ?? undefined }, p.id)}
              style={{ ...ui.primaryBtn, opacity: busyId === p.id ? 0.7 : 1 }}
            >
              {busyId === p.id ? <Spinner size={14} color="#fff" /> : "Buy now"}
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
