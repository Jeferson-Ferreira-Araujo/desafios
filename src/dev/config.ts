/**
 * Admin / QA console configuration.
 *
 * The console lives at the `/dev` route and via the deep link `desafios://dev`.
 * It is hidden (no visible nav entry) and gated by a PIN and/or an email
 * allowlist — see src/dev/access.ts.
 *
 * For a public store build, set DEV_TOOLS_ENABLED to false (or wire it to an
 * EXPO_PUBLIC_ env) so the route and the hidden gesture compile out.
 */

export const DEV_TOOLS_ENABLED = true;

/** Change this. 4–8 digits. */
export const ADMIN_PIN = '4021';

/**
 * When signed in with Supabase e-mail auth, any address listed here unlocks the
 * console without the PIN. Leave empty to rely on the PIN only.
 * e.g. ['voce@exemplo.com']
 */
export const ADMIN_EMAILS: string[] = [];

/** taps on the Settings footer needed to reveal the PIN prompt. */
export const UNLOCK_TAPS = 7;
