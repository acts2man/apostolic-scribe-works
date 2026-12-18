import { displayError } from "@/lib/edgeFunctionError";

/**
 * Supabase Auth → Password policy on the MinistryOS project (2026-12-18): at least 8 characters, no character
 * classes, and passwords found in known leaks (Have I Been Pwned) are refused. Keep this in step with that setting
 * and with finish-signup, which checks the same rules for checkout-first accounts.
 */
export const MIN_PASSWORD_LENGTH = 8;

/** Supabase answers a refused password with code "weak_password" and reasons such as "length" or "pwned". */
export function passwordError(error: unknown, fallback: string): string {
  const e = error as { code?: string; reasons?: string[]; message?: string } | null;
  const weak = e?.code === "weak_password" || /weak and easy to guess|pwned|at least \d+ characters/i.test(e?.message ?? "");
  if (!weak) return displayError(error, fallback);
  if (e?.reasons?.includes("length")) return `Use at least ${MIN_PASSWORD_LENGTH} characters for your password.`;
  if (e?.reasons?.includes("pwned") || /easy to guess|pwned/i.test(e?.message ?? "")) {
    return "That password has appeared in a known data leak, so it isn't safe to use. Please choose a different one.";
  }
  return `Use at least ${MIN_PASSWORD_LENGTH} characters for your password.`;
}
