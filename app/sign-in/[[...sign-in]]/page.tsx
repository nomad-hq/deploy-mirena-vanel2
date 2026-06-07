import { NomadSignIn } from "@nomad/sdk/react"

export default function Page() {
  return <NomadSignIn projectId="6bcc2d87-09c5-4eb0-a49c-ed24570cfd7f" signUpUrl="/sign-up" afterSignInUrl="/app" />
}
