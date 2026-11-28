/**
 * Session state for the whole app. Tokens live in src/lib/api.ts; this holds
 * who is signed in and exposes the auth actions to screens.
 */
import { createContext, use, useEffect, useState, type ReactNode } from "react";

import * as api from "./api";

type AuthStatus = "loading" | "signedOut" | "signedIn";

type AuthContextValue = {
  status: AuthStatus;
  user: api.User | null;
  login: (email: string, password: string) => Promise<void>;
  /** Google ID token sign-in; pass `role` to create the account if it doesn't exist. Throws ApiError. */
  loginWithGoogle: (idToken: string, role?: api.Role) => Promise<void>;
  register: (input: api.RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  /** Re-reads the signed-in user, e.g. after the server changed their verification status. */
  refreshUser: () => Promise<void>;
  /** Saves profile fields (PATCH /auth/me/) and keeps the session's user in sync. Throws ApiError. */
  updateUser: (patch: api.UserPatch) => Promise<void>;
  /** Uploads a new profile photo, or removes it with null. Throws ApiError. */
  setAvatar: (photo: api.Photo | null) => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<api.User | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");

  const signIn = (next: api.User) => {
    setUser(next);
    setStatus("signedIn");
  };
  const signOut = () => {
    setUser(null);
    setStatus("signedOut");
  };

  // Restore the session on launch. getMe refreshes an expired access token itself.
  useEffect(() => {
    api.setSessionExpiredHandler(signOut);
    let cancelled = false;
    (async () => {
      try {
        if (!(await api.hasSession())) throw new Error("no session");
        const me = await api.getMe();
        if (!cancelled) signIn(me);
      } catch {
        // No session, a dead refresh token, or offline: start signed out.
        if (!cancelled) signOut();
      }
    })();
    return () => {
      cancelled = true;
      api.setSessionExpiredHandler(null);
    };
  }, []);

  const value: AuthContextValue = {
    status,
    user,
    login: async (email, password) => signIn(await api.login(email, password)),
    loginWithGoogle: async (idToken, role) => signIn(await api.googleLogin(idToken, role)),
    register: async (input) => {
      signIn(await api.register(input));
    },
    logout: async () => {
      await api.logout();
      signOut();
    },
    refreshUser: async () => {
      setUser(await api.getMe());
    },
    updateUser: async (patch) => {
      setUser(await api.updateMe(patch));
    },
    setAvatar: async (photo) => {
      setUser(await (photo ? api.uploadAvatar(photo) : api.updateMe({ avatar: null })));
    },
  };

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): AuthContextValue {
  const ctx = use(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
