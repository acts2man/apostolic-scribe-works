import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { auth: { onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe() {} } } })) } },
}));

import {
  captureRecoveryFromUrl,
  clearRecovery,
  isRecoveryActive,
  isRecoveryHash,
} from "@/lib/passwordRecovery";
import { readLinkError } from "@/pages/ResetPassword";

const loc = (pathname: string, hash = "", search = "") => ({ pathname, hash, search });

describe("password recovery capture", () => {
  beforeEach(() => clearRecovery());

  it("recognises an implicit-flow recovery link, not an error or another link", () => {
    expect(isRecoveryHash("#access_token=a&refresh_token=b&type=recovery")).toBe(true);
    expect(isRecoveryHash("#access_token=a&type=signup")).toBe(false);
    expect(isRecoveryHash("#error=access_denied&error_code=otp_expired&type=recovery")).toBe(false);
    expect(isRecoveryHash("")).toBe(false);
  });

  it("moves a recovery link that landed on the home page to /reset-password, keeping the tokens", () => {
    const history = { replaceState: vi.fn() };
    const hash = "#access_token=a&refresh_token=b&type=recovery";
    expect(captureRecoveryFromUrl(loc("/", hash), history)).toBe(true);
    expect(isRecoveryActive()).toBe(true);
    expect(history.replaceState).toHaveBeenCalledWith(null, "", "/reset-password" + hash);
  });

  it("does not rewrite the address when the link already points at /reset-password", () => {
    const history = { replaceState: vi.fn() };
    captureRecoveryFromUrl(loc("/reset-password", "#access_token=a&type=recovery"), history);
    expect(isRecoveryActive()).toBe(true);
    expect(history.replaceState).not.toHaveBeenCalled();
  });

  it("treats ?code= as recovery only on the reset page", () => {
    const history = { replaceState: vi.fn() };
    expect(captureRecoveryFromUrl(loc("/auth", "", "?code=xyz"), history)).toBe(false);
    expect(isRecoveryActive()).toBe(false);
    expect(captureRecoveryFromUrl(loc("/reset-password", "", "?code=xyz"), history)).toBe(true);
    expect(isRecoveryActive()).toBe(true);
  });

  it("ignores unrelated addresses and URL errors elsewhere", () => {
    const history = { replaceState: vi.fn() };
    expect(captureRecoveryFromUrl(loc("/dashboard"), history)).toBe(false);
    expect(captureRecoveryFromUrl(loc("/", "#error=server_error&error_description=x"), history)).toBe(false);
    expect(isRecoveryActive()).toBe(false);
  });

  it("is cleared only on request, and survives a reload of the page through sessionStorage", () => {
    captureRecoveryFromUrl(loc("/reset-password", "#type=recovery&access_token=a"), { replaceState: vi.fn() });
    expect(sessionStorage.getItem("mos-password-recovery")).toBe("1");
    clearRecovery();
    expect(sessionStorage.getItem("mos-password-recovery")).toBeNull();
    expect(isRecoveryActive()).toBe(false);
  });
});

describe("reset link errors", () => {
  it("explains an expired link in plain words", () => {
    expect(readLinkError("#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid", "")).toBe(
      "This reset link has expired or has already been used.",
    );
  });
  it("returns null for a good link", () => {
    expect(readLinkError("#access_token=a&type=recovery", "")).toBeNull();
  });
  it("reads errors from the query string too", () => {
    expect(readLinkError("", "?error=invalid_request&error_description=Bad+code")).toBe("Bad code");
  });
});
