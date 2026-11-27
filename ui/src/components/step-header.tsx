import { useRouter } from "expo-router";
import { View } from "react-native";

import { IconButton } from "./icon-button";
import { Icon } from "./icon";
import { Text } from "./text";

export type StepHeaderProps = {
  /** 1-based step in the verify flow. */
  step: number;
  total?: number;
  title: string;
};

/**
 * Verify flow header (Figma 1:1041 / 1:1045 / 1:1051): Back button, a segmented progress bar
 * (done steps in accent) and the screen title.
 */
export function StepHeader({ step, total = 4, title }: StepHeaderProps) {
  const router = useRouter();

  return (
    <View>
      <IconButton accessibilityLabel="Back" onPress={() => router.back()} className="self-start">
        <Icon name="back" />
      </IconButton>
      <View
        accessibilityRole="progressbar"
        accessibilityLabel={`Step ${step} of ${total}`}
        accessibilityValue={{ min: 0, max: total, now: step }}
        className="mt-3.5 flex-row gap-2.5"
      >
        {Array.from({ length: total }, (_, i) => (
          <View
            key={i}
            className={`h-1 flex-1 rounded-xs ${i < step ? "bg-accent" : "bg-border"}`}
          />
        ))}
      </View>
      <Text variant="display-title" accessibilityRole="header" className="mt-4.5">
        {title}
      </Text>
    </View>
  );
}
