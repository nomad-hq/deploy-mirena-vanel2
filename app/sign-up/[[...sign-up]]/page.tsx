import { NomadSignUp } from "@nomad/sdk/react"

export default function Page() {
  return <NomadSignUp projectId="6bcc2d87-09c5-4eb0-a49c-ed24570cfd7f" signInUrl="/sign-in" afterSignUpUrl="/verify-email" />
}
