/** Selfie (Figma 1:1016), step 3 of 4. */
import { Redirect, useRouter } from "expo-router";
import { ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CaptureBox } from "@/components/capture-box";
import { StepHeader } from "@/components/step-header";
import { useVerifyFlow } from "@/lib/verify-flow";

export default function Selfie() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { idPhoto, setSelfie } = useVerifyFlow();

  if (!idPhoto) return <Redirect href="/verify/document" />;

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="px-5"
      contentContainerStyle={{ paddingTop: insets.top + 20, paddingBottom: insets.bottom + 24 }}
    >
      <StepHeader step={3} title="Now a quick selfie" />
      <CaptureBox
        overlay="face"
        facing="front"
        height={236}
        hint="We compare it with your ID photo."
        hintVariant="body-secondary"
        captureLabel="Take selfie"
        purpose="take a selfie"
        onPhoto={(photo) => {
          setSelfie(photo);
          router.push("/verify/review");
        }}
      />
    </ScrollView>
  );
}
