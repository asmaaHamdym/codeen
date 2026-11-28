/**
 * Session state for the whole app. Tokens live in src/lib/api.ts; this holds
 * who is signed in and exposes the auth actions to screens.
 */
import { createContext, use, useEffect, useRef, useState, type ReactNode } from "react";

import * as api from "./api";

type AuthStatus = "loading" | "signedOut" | "signedIn";

type AuthContextValue = {
  status: AuthStatus;
  user: api.User | null;
  login: (email: string, password: string) => Promise<void>;
  register: (input: api.RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  /** Re-reads the signed-in user, e.g. after the server changed their verification status. */
  refreshUser: () => Promise<void>;
  /** Saves profile fields (PATCH /auth/me/) and keeps the session's user in sync. Throws ApiError. */
  updateUser: (patch: { phone_number?: string }) => Promise<void>;
  /**
   * True right after sign-up (in memory only) so the tabs can open the lifestyle questionnaire
   * once. Read it with `consumeNewAccount()`, which also clears it.
   */
  consumeNewAccount: () => boolean;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<api.User | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");
  // A ref, not state: reading it must not re-render, and it only matters once.
  const newAccount = useRef(false);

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
    register: async (input) => {
      const user = await api.register(input);
      newAccount.current = true;
      signIn(user);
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
    consumeNewAccount: () => {
      const value = newAccount.current;
      newAccount.current = false;
      return value;
    },
  };

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): AuthContextValue {
  const ctx = use(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
