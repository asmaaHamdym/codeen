/**
 * Filters bottom sheet (Figma 136:5879 on the Roomlist overlay 137:6943): City (single),
 * Lifestyle (habit tags, multi), Budget (min / max), then Reset + "Show N rooms".
 * Edits a draft: Show applies it, close or the scrim discards it. N is a live count from
 * the API for the draft. A plain RN Modal, like Select, so it works in Expo Go and on web.
 */
import { useEffect, useState, type ReactNode } from "react";
import { Modal, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import * as api from "@/lib/api";
import { habitFilterLabels, fallbackLabel, inLabelOrder } from "@/lib/lifestyle-labels";
import { webColumn } from "@/lib/web-column";
import {
  budgetError,
  emptyFilters,
  resultNoun,
  toQuery,
  type SearchFilters,
  type SearchKind,
} from "@/lib/search-filters";

import { Button } from "./button";
import { Chip } from "./chip";
import { Icon } from "./icon";
import { IconButton } from "./icon-button";
import { Input } from "./input";
import { Text } from "./text";

export type FilterSheetProps = {
  visible: boolean;
  kind: SearchKind;
  /** The applied filters; the draft starts from these each time the sheet opens. */
  filters: SearchFilters;
  /** The rest of the list query, so the live count matches what Show will list. */
  base: { ad_type: api.AdType; country: string; postcode?: string };
  cities: readonly string[];
  /** Schema `habit_tags` values. */
  habitTags: readonly string[];
  onApply: (filters: SearchFilters) => void;
  onClose: () => void;
};

export function FilterSheet({
  visible,
  kind,
  filters,
  base,
  cities,
  habitTags,
  onApply,
  onClose,
}: FilterSheetProps) {
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState(filters);
  const [count, setCount] = useState<number | null>(null);

  // Restart from the applied filters each time the sheet opens (state adjusted during
  // render, React's pattern for resetting state when a prop changes).
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) setDraft(filters);
  }

  const maxError = budgetError(draft);

  // Live "Show N" count for the draft, debounced so typing a budget doesn't flood the API.
  useEffect(() => {
    if (!visible || maxError) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      api
        .getRecommendations(toQuery(draft, base))
        .then((page) => !cancelled && setCount(page.count))
        .catch(() => !cancelled && setCount(null));
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // base is rebuilt by the parent each render; its fields are the real dependencies.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, draft, maxError, base.ad_type, base.country, base.postcode]);

  const toggleTag = (tag: string) =>
    setDraft((d) => ({
      ...d,
      habitTags: d.habitTags.includes(tag) ? d.habitTags.filter((t) => t !== tag) : [...d.habitTags, tag],
    }));
  const digits = (text: string) => text.replace(/\D/g, "").slice(0, 5);

  const showTitle =
    count == null ? "Show results" : `Show ${count} ${resultNoun(kind, count)}`;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 justify-end">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close filters"
          onPress={onClose}
          className="absolute inset-0 bg-scrim"
        />
        <View className={`rounded-t-sheet bg-surface ${webColumn}`} style={{ maxHeight: "88%" }}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerClassName="gap-5 px-3.75 pt-5.5"
            contentContainerStyle={{ paddingBottom: insets.bottom + 22 }}
          >
            <View className="h-10 flex-row items-center justify-between">
              <Text variant="heading-card" accessibilityRole="header">
                Filters
              </Text>
              <IconButton variant="muted" accessibilityLabel="Close filters" onPress={onClose}>
                <Icon name="close-lg" />
              </IconButton>
            </View>

            <Group label="City">
              <Chip
                label="All"
                single
                selected={draft.city == null}
                onPress={() => setDraft((d) => ({ ...d, city: null }))}
              />
              {cities.map((city) => (
                <Chip
                  key={city}
                  label={city}
                  single
                  selected={draft.city === city}
                  onPress={() => setDraft((d) => ({ ...d, city }))}
                />
              ))}
            </Group>

            <Group label="Lifestyle">
              {inLabelOrder(habitTags, habitFilterLabels).map((tag) => (
                <Chip
                  key={tag}
                  label={habitFilterLabels[tag] ?? fallbackLabel(tag)}
                  selected={draft.habitTags.includes(tag)}
                  onPress={() => toggleTag(tag)}
                />
              ))}
            </Group>

            <View className="gap-2">
              <Text variant="label">Budget</Text>
              <View className="flex-row items-start gap-2">
                <Input
                  label="Minimum budget per month in pounds"
                  placeholder="Min"
                  keyboardType="number-pad"
                  value={draft.budgetMin}
                  onChangeText={(t) => setDraft((d) => ({ ...d, budgetMin: digits(t) }))}
                  className="flex-1"
                />
                <Input
                  label="Maximum budget per month in pounds"
                  placeholder="Max"
                  keyboardType="number-pad"
                  value={draft.budgetMax}
                  error={maxError ?? undefined}
                  onChangeText={(t) => setDraft((d) => ({ ...d, budgetMax: digits(t) }))}
                  className="flex-1"
                />
              </View>
            </View>

            <View className="flex-row gap-2">
              <Button
                title="Reset"
                variant="secondary"
                className="w-25.25"
                onPress={() => setDraft(emptyFilters)}
              />
              <Button
                title={showTitle}
                className="flex-1"
                disabled={!!maxError}
                onPress={() => onApply(draft)}
              />
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View className="gap-2">
      <Text variant="label">{label}</Text>
      <View className="flex-row flex-wrap gap-2.5">{children}</View>
    </View>
  );
}
