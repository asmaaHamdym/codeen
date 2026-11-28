import { useState } from "react";
import { FlatList, Modal, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { webColumn } from "@/lib/web-column";

import { Icon } from "./icon";
import { Text } from "./text";

export type SelectOption<T extends string> = {
  value: T;
  label: string;
  leading?: string;
};

export type SelectProps<T extends string> = {
  /** Accessible name and the sheet's title. */
  label: string;
  options: readonly SelectOption<T>[];
  /** Selected value, shown in the field. */
  value?: T | null;
  /** Shown when nothing is selected ("Day", "Age", "Add a language"). */
  placeholder: string;
  onChange: (value: T) => void;
  /** Values ticked in the sheet when the field adds to a list (languages). Defaults to `value`. */
  checkedValues?: readonly T[];
  error?: string;
  /** Layout only (width, flex). */
  className?: string;
};

/**
 * Dropdown (Figma "Options" / "Dropdown field" 109:3078): 44 tall, radius 16, semibold 14,
 * chevron right. Opens a bottom sheet with the options (designed here: the Figma file has
 * no open state). A plain RN Modal, so it works in Expo Go and on web.
 */
export function Select<T extends string>({
  label,
  options,
  value,
  placeholder,
  onChange,
  checkedValues,
  error,
  className,
}: SelectProps<T>) {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const selected = options.find((o) => o.value === value);
  const checked = checkedValues ?? (value ? [value] : []);

  return (
    <View className={`gap-1.5 ${className ?? ""}`}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selected?.label ?? placeholder}`}
        accessibilityHint={error}
        onPress={() => setOpen(true)}
        className={`h-11 flex-row items-center gap-4.5 overflow-hidden rounded-md bg-surface px-4 active:opacity-80 ${
          error ? "border-hairline-strong border-alert" : "border border-border"
        }`}
      >
        <View className="flex-1 flex-row items-center gap-1">
          {selected?.leading ? (
            <Text variant="label">{selected.leading}</Text>
          ) : null}
          <Text
            variant="label"
            tone={selected ? "fg" : "secondary"}
            numberOfLines={1}
            className="flex-1"
          >
            {selected?.label ?? placeholder}
          </Text>
        </View>
        <Icon name="chevron-down" color="fgTertiary" />
      </Pressable>
      {error ? (
        <Text
          variant="label-counter"
          tone="alert"
          accessibilityLiveRegion="polite"
        >
          {error}
        </Text>
      ) : null}

      <Modal
        visible={open}
        transparent
        animationType="slide"
        onRequestClose={() => setOpen(false)}
      >
        <View className="flex-1 justify-end">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close"
            onPress={() => setOpen(false)}
            className="absolute inset-0 bg-background/70"
          />
          <View
            className={`rounded-t-lg border border-border bg-surface pt-4 ${webColumn}`}
            style={{ maxHeight: "70%", paddingBottom: insets.bottom + 8 }}
          >
            <Text
              variant="heading-section"
              accessibilityRole="header"
              className="px-5 pb-2"
            >
              {label}
            </Text>
            <FlatList
              data={options}
              keyExtractor={(o) => o.value}
              renderItem={({ item }) => {
                const isChecked = checked.includes(item.value);
                return (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: isChecked }}
                    onPress={() => {
                      setOpen(false);
                      onChange(item.value);
                    }}
                    className="min-h-12 flex-row items-center gap-2 px-5 active:bg-border-muted"
                  >
                    {item.leading ? (
                      <Text variant="label">{item.leading}</Text>
                    ) : null}
                    <Text
                      variant="label"
                      tone={isChecked ? "accent" : "fg"}
                      className="flex-1"
                    >
                      {item.label}
                    </Text>
                    {isChecked && <Icon name="check" color="accent" />}
                  </Pressable>
                );
              }}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}
