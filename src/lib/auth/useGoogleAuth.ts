"use client";

import { useCallback, useRef, useState } from "react";
import {
  useGoogleLogin,
  useGoogleOneTapLogin,
  type CredentialResponse,
  type TokenResponse,
} from "@react-oauth/google";
import { toast } from "@/components/ui/toast";
import { useGoogleLoginMutation, type GoogleLoginRequest } from "@/redux/features/auth/authApi";
import { getValidAuthToken, setAuthToken } from "@/lib/auth/token";
import { getApiErrorMessage } from "@/lib/api/errors";
import { getOneSignalPushSubscriptionId } from "@/lib/onesignal";
import { getPlatform } from "@/lib/platform";
import { GOOGLE_AUTH_ENABLED } from "@/lib/auth/googleConfig";

const USERINFO_URL = "https://www.googleapis.com/oauth2/v3/userinfo";

interface GoogleProfile {
  sub?: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
}

/** Google proof of identity – the backend verifies whichever one is present. */
type GoogleProof = { accessToken: string } | { idToken: string };

interface UseGoogleAuthOptions {
  /** Sent on sign-up so the backend creates the right account type. */
  role?: "user" | "player";
  accountType?: string;
  inviteToken?: string | null;
  /** Show the Google One Tap prompt on this page. */
  oneTap?: boolean;
  /** Called after the token is stored – decide where to go (receives the account role). */
  onAuthenticated: (role?: string) => void;
}

/**
 * Reads the profile claims of a Google ID token (UTF-8 safe). Used ONLY to
 * pre-fill the request for backwards compatibility – the backend must verify
 * the token itself and never trust these values.
 */
function readIdTokenClaims(idToken: string): GoogleProfile | null {
  try {
    const part = idToken.split(".")[1];
    const base64 = part.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(part.length / 4) * 4, "=");
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes)) as GoogleProfile;
  } catch {
    return null;
  }
}

// ---- Google SDK wiring ---------------------------------------------------------------

interface GoogleClientsOptions {
  onToken: (token: TokenResponse) => void;
  onCredential: (credential: CredentialResponse) => void;
  /** The flow ended without a token (cancelled, popup blocked, error). */
  onFailed: () => void;
  oneTap: boolean;
}

/** Button (token flow) + One Tap. Requires <GoogleOAuthProvider>. Returns the button trigger. */
function useLiveGoogleClients({ onToken, onCredential, onFailed, oneTap }: GoogleClientsOptions) {
  const login = useGoogleLogin({
    flow: "implicit",
    scope: "openid email profile",
    onSuccess: onToken,
    onError: (error) => {
      // `access_denied` = the user pressed Cancel on Google's consent screen.
      if (error?.error !== "access_denied") toast.error("Google sign in failed. Please try again.");
      onFailed();
    },
    onNonOAuthError: (error) => {
      if (error.type === "popup_failed_to_open") {
        toast.error("Please allow pop-ups for this site to continue with Google.");
      }
      // popup_closed: the user closed the window – nothing to report.
      onFailed();
    },
  });

  useGoogleOneTapLogin({
    disabled: !oneTap,
    onSuccess: onCredential,
    // One Tap failing (dismissed, cooldown, no Google session) is silent by design.
    use_fedcm_for_prompt: true,
    cancel_on_tap_outside: true,
    auto_select: false,
  });

  return login;
}

/** Used when no client id is configured: Google's SDK is never loaded. */
function useDisabledGoogleClients({ onFailed }: GoogleClientsOptions) {
  return useCallback(() => {
    toast.error("Google sign-in is not available right now. Please use email.");
    onFailed();
  }, [onFailed]);
}

// Chosen once at module load from a build-time constant, so the hook order is
// identical on every render (Rules of Hooks hold).
const useGoogleClients = GOOGLE_AUTH_ENABLED ? useLiveGoogleClients : useDisabledGoogleClients;

/**
 * Google sign-in / sign-up: custom button (GIS token flow) + optional One Tap
 * (GIS ID token, FedCM).
 *
 * Security: a Google `accessToken` (button) or `idToken` (One Tap) is sent to the
 * backend, which must verify it with Google (audience = our client id) and take
 * the email from Google – never from the request body. Profile fields are still
 * sent for backwards compatibility with the current backend.
 */
export function useGoogleAuth({
  role,
  accountType,
  inviteToken,
  oneTap = false,
  onAuthenticated,
}: UseGoogleAuthOptions) {
  const [loading, setLoading] = useState(false);
  const busy = useRef(false);
  const [googleLogin] = useGoogleLoginMutation();

  const begin = () => {
    if (busy.current) return false;
    busy.current = true;
    setLoading(true);
    return true;
  };

  const finish = () => {
    busy.current = false;
    setLoading(false);
  };

  /** Sends the verified-by-backend proof plus profile fields, stores the session. */
  const submit = async (proof: GoogleProof, profile: GoogleProfile) => {
    if (!profile.email || profile.email_verified === false) {
      toast.error("Your Google account email is not verified.");
      return finish();
    }

    const payload: GoogleLoginRequest = {
      ...proof,
      name: profile.name || profile.email.split("@")[0],
      email: profile.email,
      picture: profile.picture || "",
      username: profile.email.split("@")[0],
      playerId: await getOneSignalPushSubscriptionId(),
      platform: getPlatform(),
      ...(role && { role }),
      ...(accountType && { accountType }),
      ...(inviteToken && { inviteToken }),
    };

    let response;
    try {
      response = await googleLogin(payload).unwrap();
    } catch (apiError) {
      toast.error(getApiErrorMessage(apiError, "Google sign in failed. Please try again."));
      return finish();
    }

    const accessToken = response?.data?.accessToken;
    if (!response?.success || !accessToken) {
      toast.error(response?.message || "Google sign in failed. Please try again.");
      return finish();
    }

    setAuthToken(accessToken);
    toast.success(response.message || "Signed in successfully!");
    // Keep `loading` on while the page navigates away.
    onAuthenticated(response.data?.role ?? response.data?.user?.role);
  };

  // ---- Button: OAuth token flow (popup) ------------------------------------------

  const handleToken = async (token: TokenResponse) => {
    try {
      const res = await fetch(USERINFO_URL, {
        headers: { Authorization: `Bearer ${token.access_token}` },
      });
      if (!res.ok) throw new Error(`userinfo ${res.status}`);
      await submit({ accessToken: token.access_token }, (await res.json()) as GoogleProfile);
    } catch {
      toast.error("Couldn't reach Google. Please try again or use email.");
      finish();
    }
  };

  // ---- One Tap: ID token via FedCM ------------------------------------------------

  const handleCredential = async ({ credential }: CredentialResponse) => {
    if (!credential || !begin()) return;
    try {
      await submit({ idToken: credential }, readIdTokenClaims(credential) ?? {});
    } catch {
      toast.error("Google sign in failed. Please try again.");
      finish();
    }
  };

  const login = useGoogleClients({
    onToken: (token) => void handleToken(token),
    onCredential: (credential) => void handleCredential(credential),
    onFailed: finish,
    // Never prompt someone who is already signed in, or while a sign-in is running.
    oneTap: oneTap && !loading && !getValidAuthToken(),
  });

  const start = useCallback(() => {
    if (begin()) login();
  }, [login]);

  return { start, loading, enabled: GOOGLE_AUTH_ENABLED };
}
