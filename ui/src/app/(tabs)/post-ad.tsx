/**
 * Post ad tab (Figma "Looking for a room" 137:7011 and "Room ad" 138:7853, prompts/10-post-ad.md).
 * One form, two ad types. Changes from Figma after review: "Home features" and "Move-in date"
 * titles, Languages as a dropdown, "My habits" for both roles, one Age dropdown (own age).
 */
import { useRouter } from "expo-router";
import {
  useCallback,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  View,
  type LayoutChangeEvent,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { Chip } from "@/components/chip";
import { Field } from "@/components/field";
import { FormAlert } from "@/components/form-alert";
import { Input } from "@/components/input";
import { PhotoGrid } from "@/components/photo-grid";
import { SegmentedControl } from "@/components/segmented-control";
import { Select } from "@/components/select";
import { TAB_BAR_CLEARANCE } from "@/components/tab-bar";
import { Text } from "@/components/text";
import { Textarea } from "@/components/textarea";
import * as api from "@/lib/api";
import { useAuth } from "@/lib/auth";
import {
  amenityLabels,
  fallbackLabel,
  habitLabels,
  inLabelOrder,
  houseRuleLabels,
  roomTypeLabels,
} from "@/lib/lifestyle-labels";
import { CITIES, COUNTRIES } from "@/lib/places";
import {
  AGE_OPTIONS,
  DAY_OPTIONS,
  fieldOrder,
  initialForm,
  MAX_AREAS,
  MAX_LANGUAGES,
  MONTH_OPTIONS,
  parsePostcode,
  PROFILE_FIELDS,
  profileFilled,
  profilePatch,
  SERVER_FIELDS,
  toInput,
  toggle,
  validate,
  yearOptions,
  type FieldKey,
  type ProfileAnswers,
  type FormErrors,
  type PostAdForm,
} from "@/lib/post-ad-form";
import { useApi } from "@/lib/use-api";
import { colors } from "@/theme/colors";

const TYPE_OPTIONS = [
  { value: "looking_for_room", label: "Looking for a room" },
  { value: "room_ad", label: "Room ad" },
] as const;

/** Copy that differs between the two ad types. */
const copy = {
  looking_for_room: {
    title: "Post your ad",
    subtitle: "Tell hosts and roommates what you’re looking for.",
    titlePlaceholder: "Quiet professional seeking a double room",
    price: "Budget per month (£)",
    date: "Move-in date",
    amenities: "Nice to haves",
  },
  room_ad: {
    title: "Room ad",
    subtitle:
      "Got a flat? Share your spare room. Seekers see this exactly as you build it.",
    titlePlaceholder: "e.g. Bright double near the mosque",
    price: "Monthly rent (£)",
    date: "Available from",
    amenities: "Home features",
  },
} as const;

/** Photos that failed to upload after the ad was created, kept for a retry. */
type PendingUpload = { adId: number; photos: api.Photo[] };

export default function PostAd() {
  const { user, updateUser } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const schema = useApi(api.getSchema);

  const [type, setType] = useState<api.AdType>(
    user?.role === "host" ? "room_ad" : "looking_for_room",
  );
  const [form, setForm] = useState<PostAdForm>(() => initialForm(user));
  // Profile answers shown as one summary card (prompts/18). Fixed when the form starts, so a
  // field never jumps into the card while you type; Edit opens all four fields.
  const [summarized, setSummarized] = useState(() => profileFilled(user));
  const [editingProfile, setEditingProfile] = useState(false);
  // The profile answers after the last post (set in submit), so the reset in finish() isn't
  // stale: finish is called from submit's closure, before the updated user re-renders.
  const nextProfile = useRef<ProfileAnswers | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});
  const [areaDraft, setAreaDraft] = useState("");
  const [formError, setFormError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);
  const [pending, setPending] = useState<PendingUpload>();

  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const positions = useRef<Partial<Record<FieldKey, number>>>({});

  const set = <K extends keyof PostAdForm>(
    key: K,
    value: PostAdForm[K],
    errorKey?: FieldKey,
  ) => {
    setForm((f) => ({ ...f, [key]: value }));
    const k = errorKey ?? (key as FieldKey);
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  /** Wraps a field so its position is known for scroll-to-error. */
  const at = (key: FieldKey, node: ReactNode) => (
    <View
      key={key}
      onLayout={(e: LayoutChangeEvent) => {
        positions.current[key] = e.nativeEvent.layout.y;
      }}
    >
      {node}
    </View>
  );

  const showErrors = (next: FormErrors) => {
    setErrors(next);
    const first = fieldOrder(type).find((k) => next[k]);
    const y = first ? positions.current[first] : undefined;
    if (y !== undefined)
      scroll.current?.scrollTo({ y: Math.max(0, y - 16), animated: true });
  };

  const finish = useCallback(() => {
    setForm(initialForm(nextProfile.current ?? user));
    setSummarized(profileFilled(nextProfile.current ?? user));
    setEditingProfile(false);
    setErrors({});
    setAreaDraft("");
    setPending(undefined);
    setFormError(undefined);
    scroll.current?.scrollTo({ y: 0, animated: false });
    router.navigate({ pathname: "/profile", params: { posted: "1" } });
  }, [router, user]);

  /** Uploads photos one by one; returns the ones that failed. */
  const upload = async (adId: number, photos: api.Photo[]) => {
    const failed: api.Photo[] = [];
    for (const photo of photos) {
      try {
        await api.uploadAdPhoto(adId, photo);
      } catch {
        failed.push(photo);
      }
    }
    return failed;
  };

  const afterUpload = (adId: number, failed: api.Photo[]) => {
    if (failed.length === 0) return finish();
    setPending({ adId, photos: failed });
    setFormError(
      `Your ad is posted, but ${failed.length} photo${failed.length === 1 ? "" : "s"} didn’t upload. Try again.`,
    );
  };

  const submit = async () => {
    setFormError(undefined);
    const found = validate(type, form);
    if (Object.keys(found).length > 0) return showErrors(found);

    setSubmitting(true);
    try {
      const ad = await api.createAd(toInput(type, form));
      // Age, occupation, languages and habits describe the person: keep the profile in step.
      // The ad is already posted, so a failure here never blocks it.
      nextProfile.current = null;
      const patch = user ? profilePatch(form, user) : null;
      if (user && patch) {
        try {
          await updateUser(patch);
          nextProfile.current = { ...user, ...patch } as ProfileAnswers;
        } catch (e) {
          if (__DEV__) console.warn("[post-ad] couldn't save profile answers:", e);
        }
      }
      // Only room ads have photos; a seeker's form keeps none even after switching tabs.
      afterUpload(
        ad.id,
        type === "room_ad" ? await upload(ad.id, form.photos) : [],
      );
    } catch (err) {
      if (err instanceof api.ApiError && err.kind === "http") {
        const server: FormErrors = {};
        for (const [field, message] of Object.entries(err.fieldErrors)) {
          const key = SERVER_FIELDS[field];
          if (key) server[key] = message;
        }
        // A profile field with an error must be visible, not folded into the summary.
        if (PROFILE_FIELDS.some((k) => server[k])) setEditingProfile(true);
        if (Object.keys(server).length > 0) showErrors(server);
        else
          setFormError(err.detail ?? "Something went wrong. Please try again.");
      } else {
        setFormError(
          "Couldn’t reach the server. Check your connection and try again.",
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const retryPhotos = async () => {
    if (!pending) return;
    setSubmitting(true);
    setFormError(undefined);
    afterUpload(pending.adId, await upload(pending.adId, pending.photos));
    setSubmitting(false);
  };

  const addArea = () => {
    const parsed = parsePostcode(areaDraft);
    if ("error" in parsed)
      return setErrors((e) => ({ ...e, areas: parsed.error }));
    if (form.areas.length >= MAX_AREAS) {
      return setErrors((e) => ({
        ...e,
        areas: `You can add up to ${MAX_AREAS} postcodes.`,
      }));
    }
    if (!form.areas.includes(parsed.code))
      set("areas", [...form.areas, parsed.code]);
    else setErrors((e) => ({ ...e, areas: undefined }));
    setAreaDraft("");
  };

  const s = schema.data;
  const text = copy[type];
  const room = type === "room_ad";

  if (!s) {
    return (
      <View
        className="flex-1 items-center justify-center gap-4 bg-background px-4"
        style={{ paddingTop: insets.top }}
      >
        {schema.error ? (
          <>
            <FormAlert
              message="Couldn’t load the form. Check your connection."
              className="self-stretch"
            />
            <Button
              title="Try again"
              variant="outline"
              onPress={schema.reload}
            />
          </>
        ) : (
          <ActivityIndicator color={colors.fg} />
        )}
      </View>
    );
  }

  const languageLabel = (v: string) =>
    s.languages.find((l) => l.value === v)?.label ?? fallbackLabel(v);

  // ---------- Fields (each used by both types, in a different order) ----------

  const photos = at(
    "photos",
    <Field label="Photos" error={errors.photos}>
      <PhotoGrid
        photos={form.photos}
        invalid={!!errors.photos}
        onChange={(p) => set("photos", p)}
      />
    </Field>,
  );

  const title = at(
    "title",
    <Field label="Ad title">
      <Textarea
        label="Ad title"
        placeholder={text.titlePlaceholder}
        value={form.title}
        maxLength={200}
        error={errors.title}
        onChangeText={(v) => set("title", v)}
      />
    </Field>,
  );

  const about = at(
    "description",
    <Field label="About me">
      <Textarea
        label="About me"
        placeholder="Tell people about yourself and the home you want"
        value={form.description}
        error={errors.description}
        onChangeText={(v) => set("description", v)}
      />
    </Field>,
  );

  const price = at(
    "price",
    <Field label={text.price}>
      <Input
        label={text.price}
        placeholder="650"
        keyboardType="number-pad"
        maxLength={5}
        value={form.price}
        error={errors.price}
        onChangeText={(v) => set("price", v.replace(/\D/g, ""))}
      />
    </Field>,
  );

  const postcode = at(
    "postcode",
    <Field label="Postcode">
      <Input
        label="Postcode"
        placeholder="SW10"
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={8}
        value={form.postcode}
        error={errors.postcode}
        onChangeText={(v) => set("postcode", v)}
      />
    </Field>,
  );

  const country = at(
    "country",
    <Field label="Country">
      <Select
        label="Country"
        placeholder="Country"
        options={COUNTRIES}
        value={form.country}
        error={errors.country}
        onChange={(v) => {
          set("country", v);
          if (!CITIES[v].includes(form.city)) set("city", CITIES[v][0]);
        }}
      />
    </Field>,
  );

  const city = at(
    "city",
    <Field label="City">
      <Select
        label="City"
        placeholder="City"
        options={CITIES[form.country].map((c) => ({ value: c, label: c }))}
        value={form.city}
        error={errors.city}
        onChange={(v) => set("city", v)}
      />
    </Field>,
  );

  const areas = at(
    "areas",
    <Field
      label="Preferred areas (Postcodes)"
      helper="Add as many postcodes as you like."
      error={errors.areas}
    >
      <Input
        label="Add a postcode"
        placeholder="Postcode"
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={8}
        returnKeyType="done"
        submitBehavior="submit"
        value={areaDraft}
        onChangeText={setAreaDraft}
        onSubmitEditing={addArea}
        onBlur={() => areaDraft.trim() && addArea()}
      />
      {form.areas.length > 0 && (
        <View className="flex-row flex-wrap gap-1.5">
          {form.areas.map((code) => (
            <Chip
              key={code}
              label={code}
              onRemove={() =>
                set(
                  "areas",
                  form.areas.filter((a) => a !== code),
                )
              }
            />
          ))}
        </View>
      )}
    </Field>,
  );

  const roomType = at(
    "roomType",
    <Field label="Room type" error={errors.roomType}>
      <View
        className="flex-row flex-wrap gap-1.5"
        accessibilityRole="radiogroup"
      >
        {s.room_types.map((o) => (
          <Chip
            key={o.value}
            single
            label={roomTypeLabels[o.value] ?? o.label}
            selected={form.roomType === o.value}
            onPress={() =>
              set("roomType", form.roomType === o.value ? null : o.value)
            }
          />
        ))}
      </View>
    </Field>,
  );

  const amenities = at(
    "amenities",
    <Field label={text.amenities} error={errors.amenities}>
      <View className="flex-row flex-wrap gap-1.5">
        {inLabelOrder(s.amenities, amenityLabels).map((v) => (
          <Chip
            key={v}
            label={amenityLabels[v] ?? fallbackLabel(v)}
            selected={form.amenities.includes(v)}
            onPress={() => set("amenities", toggle(form.amenities, v))}
          />
        ))}
      </View>
    </Field>,
  );

  // Figma "House rules field" 137:7223: same chip row as Home features.
  const houseRules = at(
    "houseRules",
    <Field label="House rules" error={errors.houseRules}>
      <View className="flex-row flex-wrap gap-1.5">
        {inLabelOrder(s.house_rules ?? [], houseRuleLabels).map((v) => (
          <Chip
            key={v}
            label={houseRuleLabels[v] ?? fallbackLabel(v)}
            selected={form.houseRules.includes(v)}
            onPress={() => set("houseRules", toggle(form.houseRules, v))}
          />
        ))}
      </View>
    </Field>,
  );

  // Figma "Stay duration fields" 76:2273: two numeric inputs side by side, gap 10.
  const stay = (
    <View key="stay" className="flex-row gap-2.5">
      {(
        [
          ["minStay", "Min stay (mo)", "6"],
          ["maxStay", "Max stay (mo)", "12"],
        ] as const
      ).map(([key, label, placeholder]) => (
        <View
          key={key}
          className="flex-1"
          onLayout={(e) => {
            positions.current[key] = e.nativeEvent.layout.y;
          }}
        >
          {/* Figma labels these 13 semibold tertiary, smaller than other field labels. */}
          <View className="gap-1.75">
            <Text variant="label-helper-heading" tone="tertiary">
              {label}
            </Text>
            <Input
              label={label}
              placeholder={placeholder}
              keyboardType="number-pad"
              maxLength={2}
              value={form[key]}
              error={errors[key]}
              onChangeText={(v) => set(key, v.replace(/\D/g, ""))}
            />
          </View>
        </View>
      ))}
    </View>
  );

  const date = at(
    "date",
    <Field label={text.date} error={errors.date}>
      <View className="flex-row gap-2">
        <Select
          label={`${text.date}: day`}
          placeholder="Day"
          options={DAY_OPTIONS}
          value={form.day}
          className="w-25"
          onChange={(v) => set("day", v, "date")}
        />
        <Select
          label={`${text.date}: month`}
          placeholder="Month"
          options={MONTH_OPTIONS}
          value={form.month}
          className="w-30.75"
          onChange={(v) => set("month", v, "date")}
        />
        <Select
          label={`${text.date}: year`}
          placeholder="Year"
          options={yearOptions()}
          value={form.year}
          className="flex-1"
          onChange={(v) => set("year", v, "date")}
        />
      </View>
    </Field>,
  );

  const age = at(
    "age",
    <Field label="Age">
      <Select
        label="Age"
        placeholder="Age"
        options={AGE_OPTIONS}
        value={form.age}
        error={errors.age}
        onChange={(v) => set("age", v)}
      />
    </Field>,
  );

  const occupation = at(
    "occupation",
    <Field label="Occupation" error={errors.occupation}>
      <View
        className="flex-row flex-wrap gap-1.5"
        accessibilityRole="radiogroup"
      >
        {s.occupations.map((o) => (
          <Chip
            key={o.value}
            single
            label={o.label}
            selected={form.occupation === o.value}
            onPress={() =>
              set("occupation", form.occupation === o.value ? null : o.value)
            }
          />
        ))}
      </View>
    </Field>,
  );

  const languages = at(
    "languages",
    <Field label="Languages" error={errors.languages}>
      <Select
        label="Languages"
        placeholder="Add a language"
        options={s.languages}
        value={null}
        checkedValues={form.languages}
        onChange={(v) => {
          if (
            !form.languages.includes(v) &&
            form.languages.length >= MAX_LANGUAGES
          ) {
            return setErrors((e) => ({
              ...e,
              languages: `You can add up to ${MAX_LANGUAGES} languages.`,
            }));
          }
          set("languages", toggle(form.languages, v));
        }}
      />
      {form.languages.length > 0 && (
        <View className="flex-row flex-wrap gap-1.5">
          {form.languages.map((v) => (
            <Chip
              key={v}
              label={languageLabel(v)}
              onRemove={() =>
                set(
                  "languages",
                  form.languages.filter((l) => l !== v),
                )
              }
            />
          ))}
        </View>
      )}
    </Field>,
  );

  const habits = at(
    "habits",
    <Field
      label="My habits"
      hint="Choose everything that describes you."
      error={errors.habits}
    >
      <View className="flex-row flex-wrap gap-1.5">
        {inLabelOrder(s.habit_tags, habitLabels).map((v) => (
          <Chip
            key={v}
            label={habitLabels[v] ?? fallbackLabel(v)}
            selected={form.habits.includes(v)}
            onPress={() => set("habits", toggle(form.habits, v))}
          />
        ))}
      </View>
    </Field>,
  );

  // ---------- About you: profile answers (prompts/18, designed here) ----------

  const collapsed = editingProfile ? [] : PROFILE_FIELDS.filter((k) => summarized.has(k));
  const occupationLabel = s.occupations.find((o) => o.value === form.occupation)?.label;
  const ageLine = [
    collapsed.includes("age") ? form.age : null,
    collapsed.includes("occupation") ? occupationLabel : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const profileSummary = (
    <Card key="profile-summary" className="gap-3">
      <View className="flex-row items-center justify-between">
        <Text variant="label-meta" tone="secondary">
          From your profile
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Edit your age, occupation, languages and habits"
          hitSlop={8}
          onPress={() => setEditingProfile(true)}
          className="active:opacity-70"
        >
          <Text variant="label" tone="accent">
            Edit
          </Text>
        </Pressable>
      </View>
      {ageLine ? <Text variant="body">{ageLine}</Text> : null}
      {collapsed.includes("languages") && (
        <Text variant="body-secondary" tone="secondary">
          Speaks {form.languages.map(languageLabel).join(", ")}
        </Text>
      )}
      {collapsed.includes("habits") && (
        <View className="flex-row flex-wrap gap-1.5">
          {form.habits.map((v) => (
            <Chip key={v} label={habitLabels[v] ?? fallbackLabel(v)} />
          ))}
        </View>
      )}
    </Card>
  );

  const editNote = (
    <Text key="profile-edit-note" variant="body-secondary" tone="tertiary">
      Changes here also update your profile.
    </Text>
  );

  const profileNodes: Record<(typeof PROFILE_FIELDS)[number], ReactNode> = {
    age,
    occupation,
    languages,
    habits,
  };
  const aboutYou: ReactNode[] = [
    ...(collapsed.length > 0 ? [profileSummary] : []),
    ...(editingProfile ? [editNote] : []),
    ...PROFILE_FIELDS.filter((k) => !collapsed.includes(k)).map((k) => profileNodes[k]),
  ];

  const hostHeading = (
    <View key="host-heading" className="gap-1">
      <Text variant="heading-card" accessibilityRole="header">
        About you, the host
      </Text>
      <Text variant="body-secondary" tone="secondary">
        Seekers see this profile on your listing.
      </Text>
    </View>
  );

  const fields = room
    ? [
        photos,
        title,
        price,
        postcode,
        country,
        city,
        roomType,
        date,
        amenities,
        houseRules,
        about,
        hostHeading,
        ...aboutYou,
      ]
    : [
        // No Photos for seekers: there's no room to show (review, 28 Nov).
        title,
        about,
        country,
        city,
        areas,
        roomType,
        amenities,
        price,
        date,
        stay,
        ...aboutYou,
      ];

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-background"
      // Android too: with edge-to-edge (SDK 58) the window no longer resizes for the keyboard.
      behavior="padding"
    >
      <ScrollView
        ref={scroll}
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="px-4 gap-4.5"
        contentContainerStyle={{
          paddingTop: insets.top + 20,
          paddingBottom: insets.bottom + TAB_BAR_CLEARANCE + 24,
        }}
      >
        <SegmentedControl
          options={TYPE_OPTIONS}
          value={type}
          onChange={(v) => {
            setType(v);
            setErrors({});
            setFormError(undefined);
          }}
        />

        <View className="gap-1.25">
          <Text variant="heading-profile" accessibilityRole="header">
            {text.title}
          </Text>
          <Text variant="body" tone="secondary">
            {text.subtitle}
          </Text>
        </View>

        {fields}

        {formError && <FormAlert message={formError} />}
        {pending ? (
          <View className="gap-2">
            <Button
              title="Retry photos"
              loading={submitting}
              onPress={retryPhotos}
            />
            <Button
              title="Skip photos"
              variant="ghost"
              disabled={submitting}
              onPress={finish}
            />
          </View>
        ) : (
          <Button title="Post ad" loading={submitting} onPress={submit} />
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
