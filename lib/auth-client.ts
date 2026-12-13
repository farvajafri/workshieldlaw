import { createAuthClient } from 'better-auth/react';
import { inferAdditionalFields } from 'better-auth/client/plugins';

// Same-origin by default; set NEXT_PUBLIC_APP_URL only if auth is served elsewhere.
export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_APP_URL || undefined,
  plugins: [
    // Mirrors user.additionalFields in lib/auth.ts so sign-up can send them.
    inferAdditionalFields({
      user: {
        role: { type: 'string', required: false },
        firstName: { type: 'string', required: false },
        lastName: { type: 'string', required: false },
        firmName: { type: 'string', required: false },
        barState: { type: 'string', required: false },
      },
    }),
  ],
});

export const { signIn, signUp, signOut, useSession } = authClient;
