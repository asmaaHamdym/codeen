/**
 * Shown above Search results until every lifestyle question is answered (AGENTS.md, Matching):
 * match scores over a partial overlap mislead, so cards hide the badge until then.
 * Designed here: the panel-card pattern from Profile.
 */
import { useRouter } from "expo-router";
import { Pressable, View } from "react-native";

import { Card } from "./card";
import { Text } from "./text";

export function MatchGate() {
  const router = useRouter();
  return (
    <Card variant="panel">
      <View className="items-center gap-2">
        <Text variant="body-secondary" tone="tertiary" className="text-center">
          Answer the lifestyle questions to see your match
        </Text>
        <Pressable
          accessibilityRole="link"
          hitSlop={8}
          onPress={() =>
            router.push({ pathname: "/lifestyle/[step]", params: { step: "1", from: "profile" } })
          }
          className="active:opacity-70"
        >
          <Text variant="link" tone="accent">
            Answer the questions
          </Text>
        </Pressable>
      </View>
    </Card>
  );
}
