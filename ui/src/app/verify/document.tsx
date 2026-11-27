/** Choose your ID (Figma 1:1039), step 1 of 4. Labels come from GET /api/schema/. */
import { useRouter } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/button";
import { FormAlert } from "@/components/form-alert";
import { Icon } from "@/components/icon";
import { StepHeader } from "@/components/step-header";
import { Text } from "@/components/text";
import * as api from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { useVerifyFlow } from "@/lib/verify-flow";
import { colors } from "@/theme/colors";

export default function ChooseDocument() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { documentType, setDocumentType } = useVerifyFlow();
  const schema = useApi(api.getSchema);
  const types = schema.data?.verification_document_types;

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="px-5"
      contentContainerStyle={{ paddingTop: insets.top + 20, paddingBottom: insets.bottom + 24 }}
    >
      <StepHeader step={1} title="Choose your ID" />
      <Text tone="secondary" className="mt-1.75">
        Pick a document you have with you.
      </Text>

      {types ? (
        <View accessibilityRole="radiogroup" className="mt-5 gap-2">
          {types.map((type) => {
            const selected = type.value === documentType;
            return (
              <Pressable
                key={type.value}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                onPress={() => setDocumentType(type.value as api.DocumentType)}
                className={`flex-row items-center justify-between rounded-full active:opacity-70 ${
                  selected
                    ? "border-2 border-accent bg-surface-accent px-3.25 py-3.25"
                    : "border border-border bg-surface px-3.5 py-3.5"
                }`}
              >
                <Text variant="label-button">{type.label}</Text>
                {selected && <Icon name="check" color="accent" />}
              </Pressable>
            );
          })}
        </View>
      ) : schema.error ? (
        <View className="mt-5 gap-2">
          <FormAlert message="Couldn't load the ID types." />
          <Pressable accessibilityRole="button" onPress={schema.reload} className="self-start" hitSlop={8}>
            <Text variant="link" tone="accent">
              Retry
            </Text>
          </Pressable>
        </View>
      ) : (
        <ActivityIndicator color={colors.accent} className="mt-8" accessibilityLabel="Loading" />
      )}

      <Button
        title="Continue"
        className="mt-6.5"
        disabled={!documentType}
        onPress={() => router.push("/verify/scan")}
      />
    </ScrollView>
  );
}
