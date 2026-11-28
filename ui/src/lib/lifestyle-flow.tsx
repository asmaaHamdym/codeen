/**
 * State for the lifestyle questionnaire (prompts/08): the schema's 8 preferences, the user's
 * current answers (pre-selected when editing), and `save`, which PATCHes one answer at a time.
 * Lives in lifestyle/_layout, so it's loaded once per run of the flow.
 */
import { createContext, use, useCallback, useEffect, useState, type ReactNode } from "react";

import * as api from "./api";

export type Answer = { value: string | null; mustHave: boolean };

type LifestyleFlow = {
  preferences: api.PreferenceSchema[];
  answers: Record<string, Answer>;
  /** Saves one answer (value null clears it) and its must-have flag. Throws on failure. */
  save: (key: string, answer: Answer) => Promise<void>;
};

type LoadState =
  | { status: "loading" }
  | { status: "error"; retry: () => void }
  | { status: "ready"; flow: LifestyleFlow };

const LifestyleFlowContext = createContext<LifestyleFlow | null>(null);

function toAnswers(prefs: api.PreferenceSchema[], profile: api.LifestyleProfile) {
  const answers: Record<string, Answer> = {};
  for (const { key } of prefs) {
    const value = profile[key];
    answers[key] = {
      value: typeof value === "string" ? value : null,
      mustHave: profile[`${key}_dealbreaker`] === true,
    };
  }
  return answers;
}

/** Loads the schema and answers; children render only once both are in. */
export function useLifestyleLoader(): LoadState {
  const [preferences, setPreferences] = useState<api.PreferenceSchema[] | null>(null);
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    Promise.all([api.getSchema(), api.getLifestyle()])
      .then(([schema, profile]) => {
        if (cancelled) return;
        setAnswers(toAnswers(schema.preferences, profile));
        setPreferences(schema.preferences);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const save = useCallback(async (key: string, answer: Answer) => {
    const patch: Record<string, string | boolean | null> = { [key]: answer.value };
    // Only send the flag for preferences that allow it; it's meaningless without an answer.
    if (preferences?.find((p) => p.key === key)?.dealbreaker_allowed) {
      patch[`${key}_dealbreaker`] = answer.value !== null && answer.mustHave;
    }
    await api.updateLifestyle(patch);
    setAnswers((prev) => ({ ...prev, [key]: answer }));
  }, [preferences]);

  if (preferences) return { status: "ready", flow: { preferences, answers, save } };
  if (failed) {
    return {
      status: "error",
      retry: () => {
        setFailed(false);
        setAttempt((n) => n + 1);
      },
    };
  }
  return { status: "loading" };
}

export function useLifestyleFlow(): LifestyleFlow {
  const ctx = use(LifestyleFlowContext);
  if (!ctx) throw new Error("useLifestyleFlow must be used inside lifestyle/_layout");
  return ctx;
}

/** How a run of the flow started, which decides where Finish goes. */
/** "gate": opened from the match gate on a list or listing; Finish returns there. */
export type FlowOrigin = "signup" | "profile" | "gate";

export function ProvideLifestyleFlow({ flow, children }: { flow: LifestyleFlow; children: ReactNode }) {
  return <LifestyleFlowContext value={flow}>{children}</LifestyleFlowContext>;
}
