"use client";

import { GoogleOAuthProvider } from "@react-oauth/google";
import { GOOGLE_AUTH_ENABLED, GOOGLE_CLIENT_ID } from "@/lib/auth/googleConfig";

if (!GOOGLE_AUTH_ENABLED && process.env.NODE_ENV !== "production") {
  console.warn("[Google] NEXT_PUBLIC_GOOGLE_CLIENT_ID is not set – Google sign-in is hidden.");
}

/**
 * Loads Google Identity Services only on the auth pages (not site-wide), and
 * only when a client id is configured – otherwise Google's SDK throws
 * "Missing required parameter client_id".
 */
export default function GoogleAuthProvider({ children }: { children: React.ReactNode }) {
  if (!GOOGLE_AUTH_ENABLED) return <>{children}</>;
  return <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>{children}</GoogleOAuthProvider>;
}
