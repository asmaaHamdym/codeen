/** Scan the front of your ID (Figma 1:999), step 2 of 4. */
import { Redirect, useRouter } from "expo-router";
import { ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CaptureBox } from "@/components/capture-box";
import { StepHeader } from "@/components/step-header";
import { documentNoun, useVerifyFlow } from "@/lib/verify-flow";

export default function ScanDocument() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { documentType, setIdPhoto, selfie } = useVerifyFlow();

  // Deep link or reload mid-flow: start from the ID choice.
  if (!documentType) return <Redirect href="/verify/document" />;

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="px-5"
      contentContainerStyle={{ paddingTop: insets.top + 20, paddingBottom: insets.bottom + 24 }}
    >
      <StepHeader step={2} title={`Scan the front of your ${documentNoun[documentType]}`} />
      <CaptureBox
        overlay="id"
        facing="back"
        height={230}
        hint="Avoid glare. All four corners should be visible."
        hintVariant="body"
        captureLabel="Capture photo"
        purpose="scan your ID"
        onPhoto={(photo) => {
          setIdPhoto(photo);
          // Retake from review (which pops back to here): skip the selfie we already have.
          router.push(selfie ? "/verify/review" : "/verify/selfie");
        }}
      />
    </ScrollView>
  );
}
