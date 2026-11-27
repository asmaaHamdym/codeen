import { Stack } from "expo-router";

import { VerifyFlowProvider } from "@/lib/verify-flow";
import { colors } from "@/theme/colors";

/** ID verification flow (prompts/07): intro → document → scan → selfie → review → done. */
export default function VerifyLayout() {
  return (
    <VerifyFlowProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        {/* Done is the end of the flow: no swipe back into the camera steps. */}
        <Stack.Screen name="done" options={{ gestureEnabled: false }} />
      </Stack>
    </VerifyFlowProvider>
  );
}
