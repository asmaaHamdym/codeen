/**
 * Check your photos, step 4 of 4. Not in Figma: designed here from the palette and existing
 * components (AGENTS.md → Missing variations) as the progress bar's fourth step.
 */
import { Image } from "expo-image";
import { Redirect, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { FormAlert } from "@/components/form-alert";
import { StepHeader } from "@/components/step-header";
import { Text } from "@/components/text";
import { ApiError, submitVerification, type Photo } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { documentNoun, useVerifyFlow } from "@/lib/verify-flow";

function errorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.kind === "network") return "Can’t reach CoDeen right now. Check your connection and try again.";
    if (err.status >= 500) return "Something went wrong on our side. Please try again.";
    // "already pending", "already verified", or a photo the server rejected.
    const field = Object.values(err.fieldErrors)[0];
    if (err.detail ?? field) return (err.detail ?? field) as string;
  }
  return "Something went wrong. Please try again.";
}

export default function ReviewPhotos() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { refreshUser } = useAuth();
  const { documentType, idPhoto, selfie } = useVerifyFlow();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!documentType || !idPhoto || !selfie) return <Redirect href="/verify/document" />;

  const submit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await submitVerification({ documentType, idPhoto, selfie });
      // The server set us to "pending"; reload the user so Profile shows it.
      await refreshUser().catch(() => {});
      router.replace("/verify/done");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const noun = documentNoun[documentType];

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="px-5"
      contentContainerStyle={{ paddingTop: insets.top + 20, paddingBottom: insets.bottom + 24 }}
    >
      <StepHeader step={4} title="Check your photos" />
      <Text tone="secondary" className="mt-1.75">
        Make sure both are clear and well lit.
      </Text>

      <View className="mt-5 gap-3">
        <PhotoRow
          photo={idPhoto}
          label={`${noun.charAt(0).toUpperCase()}${noun.slice(1)}, front`}
          onRetake={() => router.dismissTo("/verify/scan")}
        />
        {/* dismissTo, not back: after an ID retake the selfie screen is no longer under us. */}
        <PhotoRow photo={selfie} label="Selfie" onRetake={() => router.dismissTo("/verify/selfie")} />
      </View>

      {error && <FormAlert message={error} className="mt-5" />}

      <Button title="Submit for review" className="mt-5" loading={submitting} onPress={submit} />
      <Text variant="label-counter" tone="secondary" className="mt-3 text-center">
        Your photos are only seen by our review team.
      </Text>
    </ScrollView>
  );
}

function PhotoRow({ photo, label, onRetake }: { photo: Photo; label: string; onRetake: () => void }) {
  return (
    <Card className="flex-row items-center gap-3.5">
      <Image
        source={{ uri: photo.uri }}
        style={{ width: 72, height: 72 }}
        className="rounded-sm"
        contentFit="cover"
        accessibilityLabel={label}
      />
      <Text variant="label-strong" className="flex-1">
        {label}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Retake ${label.toLowerCase()}`}
        hitSlop={8}
        onPress={onRetake}
        className="active:opacity-70"
      >
        <Text variant="link" tone="accent">
          Retake
        </Text>
      </Pressable>
    </Card>
  );
}
