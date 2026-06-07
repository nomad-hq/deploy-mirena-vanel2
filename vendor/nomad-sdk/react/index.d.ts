import type { ReactElement } from "react"

interface BaseProps {
  /** Nomad project id. Falls back to NEXT_PUBLIC_NOMAD_PROJECT_ID. */
  projectId?: string
  /** Nomad API origin. Falls back to NEXT_PUBLIC_NOMAD_BASE_URL, then https://nomad.red */
  baseUrl?: string
}

export declare function NomadSignIn(
  props: BaseProps & { signUpUrl?: string; afterSignInUrl?: string }
): ReactElement
export declare function NomadSignUp(
  props: BaseProps & { signInUrl?: string; afterSignUpUrl?: string }
): ReactElement
export declare function NomadVerifyEmail(
  props: BaseProps & { afterVerifyUrl?: string }
): ReactElement
export declare function NomadOAuthCallback(
  props: BaseProps & { afterCallbackUrl?: string }
): ReactElement
export declare function NomadUserButton(
  props: BaseProps & { profileUrl?: string; afterSignOutUrl?: string }
): ReactElement
export declare function NomadUserProfile(
  props: BaseProps & { afterDeleteUrl?: string }
): ReactElement
export declare function NomadPricing(props: BaseProps): ReactElement
export declare function NomadProducts(props: BaseProps): ReactElement
