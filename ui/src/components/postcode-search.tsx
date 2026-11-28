/**
 * Search list header row (Figma "Postcode search" 136:5485): a pill keyword field (postcode,
 * area, city or any word in the ad) and the round Filters button with a lavender count badge
 * (hidden at 0).
 */
import { Platform, Pressable, TextInput, View } from "react-native";

import { colors } from "@/theme/colors";

import { Icon } from "./icon";
import { Text } from "./text";

export type PostcodeSearchProps = {
  value: string;
  onChangeText: (text: string) => void;
  /** Active filter groups, shown on the badge. */
  filterCount: number;
  onOpenFilters: () => void;
};

export function PostcodeSearch({ value, onChangeText, filterCount, onOpenFilters }: PostcodeSearchProps) {
  return (
    <View className="h-16 flex-row items-center gap-2.5">
      <View className="h-11.5 flex-1 flex-row items-center gap-2.5 rounded-full border border-border-strong bg-surface px-3.5">
        <Icon name="search-field" color="fgSecondary" />
        <TextInput
          value={value}
          onChangeText={onChangeText}
          accessibilityLabel="Search by postcode or keyword"
          placeholder="SW10, Camden, ensuite…"
          placeholderTextColor={colors.fgSecondary}
          cursorColor={colors.accent}
          selectionColor={colors.accent}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          maxLength={60}
          className="flex-1 px-0.5 py-0 font-inter text-input-search text-fg"
          // The pill is the field; drop the browser's focus ring drawn inside it on web.
          style={Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : undefined}
        />
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={filterCount ? `Filters, ${filterCount} on` : "Filters"}
        onPress={onOpenFilters}
        hitSlop={4}
        className="size-12 items-center justify-center rounded-full border border-border-strong bg-surface active:opacity-70"
      >
        <Icon name="filters" />
        {filterCount > 0 && (
          <View className="absolute -right-1.75 -top-1.25 size-4.75 items-center justify-center rounded-full bg-accent">
            <Text variant="label-count">{filterCount}</Text>
          </View>
        )}
      </Pressable>
    </View>
  );
}
