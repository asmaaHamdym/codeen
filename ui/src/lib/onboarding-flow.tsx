/**
 * First-login onboarding (Figma 163:9374): the answers live here while the user steps through,
 * and are saved in one PATCH /auth/me/ at the end, together with `onboarded: true`.
 */
import { createContext, use, useState, type ReactNode } from "react";

import type * as api from "./api";

export type OnboardingDraft = {
  country: string;
  city: string;
  habit_tags: string[];
  occupation: string;
  age: number | null;
  languages: string[];
  phone_number: string;
  /** A newly picked profile photo, uploaded on finish (an existing avatar stays on the user). */
  avatar: api.Photo | null;
};

type OnboardingFlow = {
  schema: api.Schema;
  draft: OnboardingDraft;
  update: (patch: Partial<OnboardingDraft>) => void;
};

const OnboardingContext = createContext<OnboardingFlow | null>(null);

/** Starts from what the account already has, so a returning user sees their answers. */
export function draftFrom(user: api.User | null): OnboardingDraft {
  return {
    country: user?.country || "UK",
    city: user?.city ?? "",
    habit_tags: user?.habit_tags ?? [],
    occupation: user?.occupation ?? "",
    age: user?.age ?? null,
    languages: user?.languages ?? [],
    phone_number: user?.phone_number ?? "",
    avatar: null,
  };
}

export function ProvideOnboardingFlow({
  schema,
  initial,
  children,
}: {
  schema: api.Schema;
  initial: OnboardingDraft;
  children: ReactNode;
}) {
  const [draft, setDraft] = useState(initial);
  const update = (patch: Partial<OnboardingDraft>) => setDraft((d) => ({ ...d, ...patch }));
  return <OnboardingContext value={{ schema, draft, update }}>{children}</OnboardingContext>;
}

export function useOnboardingFlow(): OnboardingFlow {
  const ctx = use(OnboardingContext);
  if (!ctx) throw new Error("useOnboardingFlow must be used inside the onboarding layout");
  return ctx;
}
