/** Google OAuth Web client id (Google Cloud Console → Credentials). */
export const GOOGLE_CLIENT_ID = (process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "").trim();

/** Google sign-in (button + One Tap) is only active when a client id is configured. */
export const GOOGLE_AUTH_ENABLED = GOOGLE_CLIENT_ID.length > 0;
