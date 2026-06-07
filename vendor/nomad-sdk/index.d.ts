interface NomadUser {
    id: string;
    email: string;
    name: string | null;
    metadata: Record<string, unknown>;
    emailVerified: boolean;
    createdAt: string;
    lastSignInAt: string | null;
}
interface AuthResponse {
    user: NomadUser;
    token: string;
}
interface Session {
    token: string;
    user: NomadUser;
}
interface NomadStorage {
    getSession(): Session | null;
    setSession(session: Session): void;
    clearSession(): void;
}
interface NomadConfig {
    projectId: string;
    /** Defaults to https://nomad.red */
    baseUrl?: string;
    /** Override the token store (defaults to localStorage in browser, memory in Node). */
    storage?: NomadStorage;
}
interface SignUpInput {
    email: string;
    password: string;
    name?: string;
    metadata?: Record<string, unknown>;
}
interface SignInInput {
    email: string;
    password: string;
}
interface SendEmailVerificationInput {
    /** Defaults to the currently signed-in user's email. */
    email?: string;
}
interface RequestPasswordResetInput {
    email: string;
}
interface ResetPasswordInput {
    token: string;
    newPassword: string;
}
/** Generic success ack (send-verification / request-password-reset). */
interface SuccessResponse {
    success: boolean;
}
/** reset-password also returns the updated user. */
interface ResetPasswordResponse {
    success: boolean;
    user: NomadUser;
}

interface AuthModule {
    signUp(input: SignUpInput): Promise<AuthResponse>;
    signIn(input: SignInInput): Promise<AuthResponse>;
    signOut(): Promise<void>;
    getCurrentUser(): Promise<NomadUser | null>;
    /** Cheap local check — true if a token is stored (doesn't hit the network). */
    isSignedIn(): boolean;
    /** (Re)send the email-verification link. Defaults to the signed-in user's email. */
    sendEmailVerification(input?: SendEmailVerificationInput): Promise<SuccessResponse>;
    /** Trigger a password-reset email. Always resolves (never reveals existence). */
    requestPasswordReset(input: RequestPasswordResetInput): Promise<SuccessResponse>;
    /** Set a new password using a token from the reset email. */
    resetPassword(input: ResetPasswordInput): Promise<ResetPasswordResponse>;
}

interface NomadClient {
    projectId: string;
    auth: AuthModule;
}
declare function createNomadClient(config: NomadConfig): NomadClient;
declare const nomad: NomadClient;

type NomadErrorCode = "INVALID_CREDENTIALS" | "EMAIL_ALREADY_EXISTS" | "PROJECT_NOT_FOUND" | "NETWORK_ERROR" | "UNAUTHORIZED" | "INVALID_INPUT" | "UNKNOWN";
declare class NomadError extends Error {
    code: NomadErrorCode;
    status?: number;
    details?: unknown;
    constructor(message: string, code: NomadErrorCode, status?: number, details?: unknown);
}

export { type AuthModule, type AuthResponse, type NomadClient, type NomadConfig, NomadError, type NomadErrorCode, type NomadStorage, type NomadUser, type RequestPasswordResetInput, type ResetPasswordInput, type ResetPasswordResponse, type SendEmailVerificationInput, type Session, type SignInInput, type SignUpInput, type SuccessResponse, createNomadClient, nomad };
