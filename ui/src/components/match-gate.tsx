/**
 * Shown above Search results until every lifestyle question is answered (AGENTS.md, Matching):
 * match scores over a partial overlap mislead, so cards hide the badge until then.
 * Designed here: the panel-card pattern from Profile.
 */
import { useRouter } from "expo-router";
import { Pressable, View } from "react-native";

import type { LifestyleProfile } from "@/lib/api";

import { Card } from "./card";
import { Text } from "./text";

/** Schema order (core/preferences.py), so index + 1 is the questionnaire step. */
const KEYS = ["prayer", "kitchen", "cleanliness", "sleep", "guests", "smoking", "pets", "noise"] as const;

export function MatchGate({ profile }: { profile?: LifestyleProfile }) {
  const router = useRouter();
  const missing = profile ? KEYS.findIndex((key) => profile[key] == null) : -1;
  const answered = profile ? KEYS.filter((key) => profile[key] != null).length : 0;
  // Skipped questions save nothing, so a "finished" questionnaire can still be partial.
  const partial = answered > 0;
  const step = missing >= 0 ? missing + 1 : 1;

  return (
    <Card variant="panel">
      <View className="items-center gap-2">
        <Text variant="body-secondary" tone="tertiary" className="text-center">
          {partial
            ? `You've answered ${answered} of ${KEYS.length} lifestyle questions. Answer the rest to see your match`
            : "Answer the lifestyle questions to see your match"}
        </Text>
        <Pressable
          accessibilityRole="link"
          hitSlop={8}
          onPress={() =>
            router.push({ pathname: "/lifestyle/[step]", params: { step: String(step), from: "gate" } })
          }
          className="active:opacity-70"
        >
          <Text variant="link" tone="accent">
            {partial ? "Answer the rest" : "Answer the questions"}
          </Text>
        </Pressable>
      </View>
    </Card>
  );
}
