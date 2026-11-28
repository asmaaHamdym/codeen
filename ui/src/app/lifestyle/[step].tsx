/**
 * One lifestyle question (Figma 1:1618, restyled from its light theme to the CoDeen palette;
 * prompts/08). `step` is 1–8; `from` decides where Finish goes.
 */
import { Redirect, useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Switch, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/button";
import { FormAlert } from "@/components/form-alert";
import { Icon } from "@/components/icon";
import { IconButton } from "@/components/icon-button";
import { Text } from "@/components/text";
import { useAuth } from "@/lib/auth";
import { useLifestyleFlow, type FlowOrigin } from "@/lib/lifestyle-flow";
import { questionTitle } from "@/lib/lifestyle-labels";
import { colors } from "@/theme/colors";

export default function LifestyleQuestion() {
  const { step } = useLocalSearchParams<{ step: string }>();
  // Keyed by step: if the URL changes the step on the same screen (web back/forward, a deep
  // link), React rebuilds the question with that step's saved answer instead of keeping state.
  return <Question key={step} />;
}

function Question() {
  const router = useRouter();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { preferences, answers, save } = useLifestyleFlow();
  const params = useLocalSearchParams<{ step: string; from?: string }>();
  const from: FlowOrigin =
    params.from === "signup" || params.from === "gate" ? params.from : "profile";
  const step = Number(params.step);
  const total = preferences.length;
  const pref = preferences[step - 1];

  const [value, setValue] = useState<string | null>(pref ? answers[pref.key].value : null);
  const [mustHave, setMustHave] = useState(pref ? answers[pref.key].mustHave : false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);

  if (!pref) return <Redirect href={{ pathname: "/lifestyle/[step]", params: { step: "1", from } }} />;

  const isHost = user?.role === "host";
  // Next saves the selection; it also saves a cleared answer (an existing one tapped off).
  const clearing = value === null && answers[pref.key].value !== null;
  const canSave = value !== null || clearing;
  const last = step === total;

  // Opened mid-flow by a deep link or reload, there's no previous screen: close the flow instead.
  const goBack = () =>
    router.canGoBack() ? router.back() : router.replace(from === "profile" ? "/profile" : "/");

  /** Where the flow goes after the last question. */
  const finish = (answeredAny: boolean) => {
    // Pops the whole questionnaire off the root stack, back to the screen with the gate.
    if (from === "gate") {
      const root = navigation.getParent();
      if (root?.canGoBack()) root.goBack();
      else router.dismissTo("/");
    } else if (from === "profile") router.dismissTo("/profile");
    // The verify intro says "Your lifestyle profile is ready", which is only true with answers.
    else if (answeredAny) router.replace("/verify");
    else router.dismissTo("/");
  };

  const advance = (answeredAny: boolean) => {
    if (last) finish(answeredAny);
    else router.push({ pathname: "/lifestyle/[step]", params: { step: String(step + 1), from } });
  };

  const others = preferences.filter((p) => p.key !== pref.key).some((p) => answers[p.key].value);

  const next = async () => {
    setSaving(true);
    setError(false);
    try {
      await save(pref.key, { value, mustHave: value !== null && mustHave });
      advance(others || value !== null);
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  };

  // Skip saves nothing: in edit mode the existing answer stays.
  const skip = () => advance(others || answers[pref.key].value !== null);

  return (
    <View
      className="flex-1 bg-background px-5"
      style={{ paddingTop: insets.top + 20, paddingBottom: insets.bottom + 24 }}
    >
      {/* Top row (1:1621): back, progress, skip */}
      <View className="flex-row items-center gap-2.5 pb-6.5">
        <IconButton accessibilityLabel={step === 1 ? "Close" : "Back"} onPress={goBack}>
          <Icon name="back" />
        </IconButton>
        <View
          accessibilityRole="progressbar"
          accessibilityLabel={`Question ${step} of ${total}`}
          accessibilityValue={{ min: 0, max: total, now: step }}
          className="h-1 flex-1 overflow-hidden rounded-xs bg-border"
        >
          <View className="h-full rounded-xs bg-accent" style={{ width: `${(step / total) * 100}%` }} />
        </View>
        <Pressable accessibilityRole="button" onPress={skip} disabled={saving} className="p-2 active:opacity-70">
          <Text variant="label-button" tone="secondary">
            Skip
          </Text>
        </Pressable>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="pb-4">
        <Text variant="body-secondary" tone="secondary">
          Your lifestyle · {step} of {total}
        </Text>
        <Text variant="display-title" accessibilityRole="header" className="py-2 pt-4">
          {questionTitle(pref)}
        </Text>
        <Text tone="secondary" className="mb-4 py-4">
          {isHost ? "Describe your home as it is." : "Describe how you live."} Weighted{" "}
          {pref.weight}% in your matches. Shown to people you match with.
        </Text>

        <View accessibilityRole="radiogroup" className="flex-row flex-wrap gap-2">
          {pref.options.map((option) => {
            const selected = option.value === value;
            return (
              <Pressable
                key={option.value}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                // Tapping the selected answer clears it.
                onPress={() => setValue(selected ? null : option.value)}
                className={`rounded-full border px-3.5 py-2 active:opacity-70 mb-2 ${
                  selected ? "border-accent bg-surface-accent" : "border-border-strong bg-surface"
                }`}
              >
                <Text variant={selected ? "label" : "label-chip"} tone={selected ? "accent" : "fg"}>
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {pref.dealbreaker_allowed && value !== null && (
          <View className="mt-6 flex-row items-center gap-4">
            <View className="flex-1">
              <Text variant="label-strong">Must-have</Text>
              <Text variant="body-secondary" tone="secondary">
                Hide {isHost ? "seekers" : "homes"} that don’t match this.
              </Text>
            </View>
            <Switch
              accessibilityLabel="Must-have"
              value={mustHave}
              onValueChange={setMustHave}
              trackColor={{ false: colors.borderStrong, true: colors.accent }}
              thumbColor={colors.fg}
              // Web Switch ignores thumbColor for the "on" state without this.
              {...({ activeThumbColor: colors.fg } as object)}
            />
          </View>
        )}
      </ScrollView>

      {error && (
        <FormAlert
          message="Couldn't save your answer. Check your connection and try again."
          className="mb-3"
        />
      )}

      {/* Bottom bar (1:1647) */}
      <View className="flex-row items-center justify-end pt-6">
        {last ? (
          // Last question: a labelled button reads as the end of the flow, where an arrow implies more.
          <Button
            title="Finish"
            className="px-8"
            disabled={!canSave}
            loading={saving}
            onPress={next}
          />
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Next"
            accessibilityState={{ disabled: !canSave || saving, busy: saving }}
            disabled={!canSave || saving}
            onPress={next}
            className={`size-14 items-center justify-center rounded-full bg-primary active:opacity-70 ${
              !canSave ? "opacity-40" : ""
            }`}
          >
            {saving ? (
              <ActivityIndicator color={colors.onPrimary} />
            ) : (
              <Icon name="arrow-right" color="onPrimary" />
            )}
          </Pressable>
        )}
      </View>
    </View>
  );
}
