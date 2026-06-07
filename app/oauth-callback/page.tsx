import { NomadOAuthCallback } from "@nomad/sdk/react"

export default function Page() {
  return <NomadOAuthCallback projectId="6bcc2d87-09c5-4eb0-a49c-ed24570cfd7f" afterCallbackUrl="/app" />
}
