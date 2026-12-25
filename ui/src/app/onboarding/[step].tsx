/**
 * One onboarding step (Figma frames 163:9122 → 173:9428, in order): country, city, habits,
 * occupation, age, languages, profile photo (designed here, prompts/16), phone. Shown on first
 * login while `user.onboarded_at` is null. Answers are kept in the flow and saved once, on the
 * last step: the photo uploads first, then the fields.
 */
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { useState, type ReactNode } from "react";
import { KeyboardAvoidingView, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AvatarEditor } from "@/components/avatar-editor";
import { Button } from "@/components/button";
import { Chip } from "@/components/chip";
import { Field } from "@/components/field";
import { FormAlert } from "@/components/form-alert";
import { Input } from "@/components/input";
import { Select } from "@/components/select";
import { Text } from "@/components/text";
import { ApiError, mediaUrl } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { fallbackLabel, habitLabels } from "@/lib/lifestyle-labels";
import { useOnboardingFlow } from "@/lib/onboarding-flow";
import { CITIES, COUNTRIES, type Country } from "@/lib/places";
import { AGE_OPTIONS, MAX_LANGUAGES } from "@/lib/post-ad-form";

type StepCopy = { eyebrow: string; title: string; subtitle: string; footer: string };

const ABOUT = "A little about you. A better match for your home.";
const LATER = "Skip for now · You can add these details later.";

const STEPS: StepCopy[] = [
  {
    eyebrow: "YOUR SEARCH · COUNTRY",
    title: "Which country are you going to travel to?",
    subtitle: "Let’s find a place where you feel at home.",
    footer: ABOUT,
  },
  {
    eyebrow: "YOUR SEARCH · CITY",
    title: "Which city are you going to travel to?",
    subtitle: "Let’s find a place where you feel at home.",
    footer: ABOUT,
  },
  {
    eyebrow: "YOUR HABITS · OPTIONAL",
    title: "What’s life at home like for you?",
    subtitle: "Share your habits to find a sister you’ll feel comfortable living with.",
    footer: LATER,
  },
  {
    eyebrow: "OPTIONAL",
    title: "What is your occupation?",
    subtitle: "Every sister’s journey is different. Share only what feels right for you.",
    footer: LATER,
  },
  {
    eyebrow: "OPTIONAL",
    title: "How old are you?",
    subtitle: "Find people who are at a similar stage of life.",
    footer: LATER,
  },
  {
    eyebrow: "OPTIONAL",
    title: "What languages do you speak?",
    subtitle: "Find people you can communicate with easily.",
    footer: LATER,
  },
  {
    eyebrow: "OPTIONAL",
    title: "Add a profile photo",
    subtitle: "Sisters see it on your ad. It doesn’t have to show your face.",
    footer: LATER,
  },
  {
    eyebrow: "OPTIONAL",
    title: "What’s your phone number?",
    subtitle: "We’ll use this to verify your account.",
    footer: LATER,
  },
];

const TOTAL = STEPS.length;
const PHOTO_STEP = 7;

export default function OnboardingStep() {
  const params = useLocalSearchParams<{ step: string }>();
  const step = Number(params.step);
  if (!Number.isInteger(step) || step < 1 || step > TOTAL) {
    return <Redirect href={{ pathname: "/onboarding/[step]", params: { step: "1" } }} />;
  }
  return <Step key={step} step={step} />;
}

function Step({ step }: { step: number }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { updateUser, setAvatar } = useAuth();
  const { draft, update } = useOnboardingFlow();
  const copy = STEPS[step - 1];
  const last = step === TOTAL;

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | undefined>();

  /** Saves everything and lands on Search. `withPhone: false` when the phone step is skipped. */
  const finish = async (withPhone: boolean) => {
    setSaving(true);
    setError(null);
    setPhoneError(undefined);
    const { phone_number, avatar, ...rest } = draft;
    if (avatar) {
      try {
        await setAvatar(avatar);
        // Uploaded: a retry after a failed fields save mustn't send it again.
        update({ avatar: null });
      } catch {
        setError("Couldn't upload your photo. Try again, or go back and skip it.");
        setSaving(false);
        return;
      }
    }
    try {
      await updateUser({ ...rest, ...(withPhone ? { phone_number } : {}), onboarded: true });
      router.replace("/");
    } catch (err) {
      const fieldError = err instanceof ApiError ? err.fieldErrors.phone_number : undefined;
      if (fieldError) setPhoneError(fieldError);
      else setError("Couldn't save your answers. Check your connection and try again.");
      setSaving(false);
    }
  };

  const next = (skipping: boolean) => {
    // Skipping the photo step drops a photo picked there.
    if (skipping && step === PHOTO_STEP) update({ avatar: null });
    if (last) void finish(!skipping);
    else router.push({ pathname: "/onboarding/[step]", params: { step: String(step + 1) } });
  };

  return (
    <KeyboardAvoidingView
      behavior="padding"
      className="flex-1 gap-7 bg-background px-4"
      style={{ paddingTop: insets.top + 28, paddingBottom: insets.bottom + 28 }}
    >
      {/* Onboarding progress (163:9123): back, skip, one segment per step */}
      <View className="gap-4.5">
        <View className="flex-row items-center gap-4">
          <View className="flex-1 items-start">
            {step > 1 && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Back"
                hitSlop={8}
                onPress={() => router.back()}
                className="active:opacity-70"
              >
                <Text variant="label-chip" tone="tertiary">
                  ‹ Back
                </Text>
              </Pressable>
            )}
          </View>
          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            disabled={saving}
            onPress={() => next(true)}
            className="active:opacity-70"
          >
            <Text variant="label-counter" tone="secondary">
              Skip
            </Text>
          </Pressable>
        </View>
        <View
          accessibilityRole="progressbar"
          accessibilityLabel={`Step ${step} of ${TOTAL}`}
          accessibilityValue={{ min: 0, max: TOTAL, now: step }}
          className="flex-row gap-1.25"
        >
          {STEPS.map((_, i) => (
            <View key={i} className={`h-1 flex-1 rounded-xs ${i < step ? "bg-accent" : "bg-track"}`} />
          ))}
        </View>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="gap-6 pb-4" keyboardShouldPersistTaps="handled">
        <View className="gap-2">
          <Text variant="label-overline" tone="accent">
            {copy.eyebrow}
          </Text>
          <Text variant="heading-profile" accessibilityRole="header">
            {copy.title}
          </Text>
          <Text variant="body-lead" tone="secondary">
            {copy.subtitle}
          </Text>
        </View>
        <Answer step={step} phoneError={phoneError} onPhoneChange={() => setPhoneError(undefined)} />
      </ScrollView>

      {error && <FormAlert message={error} />}

      {/* Continue and reassurance (163:9119) */}
      <View className="items-center gap-3">
        <Button
          title={last ? "Find my sisters" : "Continue"}
          className="self-stretch"
          loading={saving}
          onPress={() => next(false)}
        />
        <Text variant="label-counter" tone="secondary" className="text-center">
          {copy.footer}
        </Text>
      </View>
    </KeyboardAvoidingView>
  );
}

/** The control for each step. */
function Answer({
  step,
  phoneError,
  onPhoneChange,
}: {
  step: number;
  phoneError?: string;
  onPhoneChange: () => void;
}): ReactNode {
  const { schema, draft, update } = useOnboardingFlow();

  switch (step) {
    case 1:
      return (
        <Select
          label="Country"
          placeholder="Choose a country"
          options={COUNTRIES}
          value={draft.country}
          // A new country's cities differ, so the city is cleared.
          onChange={(country) => update({ country, city: country === draft.country ? draft.city : "" })}
        />
      );

    case 2: {
      const cities = CITIES[draft.country as Country] ?? [];
      return (
        <Select
          label="City"
          placeholder="Choose a city"
          options={cities.map((c) => ({ value: c, label: c }))}
          value={draft.city || null}
          onChange={(city) => update({ city })}
        />
      );
    }

    case 3:
      return (
        <View className="flex-row flex-wrap gap-1.5">
          {schema.habit_tags.map((tag) => {
            const selected = draft.habit_tags.includes(tag);
            return (
              <Chip
                key={tag}
                label={habitLabels[tag] ?? fallbackLabel(tag)}
                selected={selected}
                onPress={() =>
                  update({
                    habit_tags: selected
                      ? draft.habit_tags.filter((t) => t !== tag)
                      : [...draft.habit_tags, tag],
                  })
                }
              />
            );
          })}
        </View>
      );

    case 4:
      return (
        <View accessibilityRole="radiogroup" className="flex-row gap-1.5">
          {schema.occupations.map((o) => {
            const selected = draft.occupation === o.value;
            return (
              <Chip
                key={o.value}
                label={o.label}
                single
                selected={selected}
                // Tapping the chosen one again clears it; the step is optional.
                onPress={() => update({ occupation: selected ? "" : o.value })}
                className="flex-1"
              />
            );
          })}
        </View>
      );

    case 5:
      return (
        <Select
          label="Age"
          placeholder="Age"
          options={AGE_OPTIONS}
          value={draft.age === null ? null : String(draft.age)}
          onChange={(v) => update({ age: Number(v) })}
        />
      );

    case 6: {
      const label = (v: string) => schema.languages.find((l) => l.value === v)?.label ?? fallbackLabel(v);
      const full = draft.languages.length >= MAX_LANGUAGES;
      return (
        <Field label="Languages" helper={full ? `You can add up to ${MAX_LANGUAGES} languages.` : undefined}>
          <Select
            label="Languages"
            placeholder="Add a language"
            options={schema.languages}
            checkedValues={draft.languages}
            onChange={(v) => {
              if (draft.languages.includes(v)) update({ languages: draft.languages.filter((l) => l !== v) });
              else if (!full) update({ languages: [...draft.languages, v] });
            }}
          />
          {draft.languages.length > 0 && (
            <View className="flex-row flex-wrap gap-1.5">
              {draft.languages.map((v) => (
                <Chip
                  key={v}
                  label={label(v)}
                  onRemove={() => update({ languages: draft.languages.filter((l) => l !== v) })}
                />
              ))}
            </View>
          )}
        </Field>
      );
    }

    case PHOTO_STEP:
      return <PhotoAnswer />;

    case 8:
      return <PhoneAnswer error={phoneError} onChange={onPhoneChange} />;

    default:
      return null;
  }
}

function PhotoAnswer() {
  const { user } = useAuth();
  const { draft, update } = useOnboardingFlow();
  const [denied, setDenied] = useState(false);
  return (
    <View className="items-center gap-3">
      <AvatarEditor
        name={user?.first_name ?? ""}
        uri={draft.avatar?.uri ?? mediaUrl(user?.avatar)}
        // Only a photo picked here can be dropped; an existing one is changed on Profile.
        canRemove={!!draft.avatar}
        onChange={(avatar) => {
          setDenied(false);
          update({ avatar });
        }}
        onRemove={() => update({ avatar: null })}
        onDenied={() => setDenied(true)}
      />
      {denied && (
        <Text variant="label-counter" tone="secondary" className="text-center">
          Allow camera access in Settings to take a photo, or choose one from your library.
        </Text>
      )}
    </View>
  );
}

function PhoneAnswer({ error, onChange }: { error?: string; onChange: () => void }) {
  const { draft, update } = useOnboardingFlow();
  return (
    <Input
      label="Phone number"
      placeholder="Phone number"
      keyboardType="phone-pad"
      autoComplete="tel"
      textContentType="telephoneNumber"
      value={draft.phone_number}
      error={error}
      onChangeText={(phone_number) => {
        update({ phone_number });
        onChange();
      }}
    />
  );
}
