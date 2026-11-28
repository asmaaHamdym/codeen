import type { BottomTabBarProps } from "expo-router/js-tabs";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { Icon, type IconName } from "./icon";
import { Text } from "./text";

/** Route name → Figma tab (109:3151). Routes not listed here get no button. */
const tabs: Record<string, { label: string; icon: IconName }> = {
  index: { label: "Search", icon: "search" },
  saved: { label: "Saved", icon: "heart" },
  requests: { label: "Requests", icon: "mail" },
  profile: { label: "Profile", icon: "user" },
  "post-ad": { label: "Post ad", icon: "plus" },
};

/** Total height (72) + gap above the safe area (20). Screens pad their content by this. */
export const TAB_BAR_CLEARANCE = 72 + 20;

/**
 * Floating pill tab bar (Figma 109:3151): 72 tall, 12 from the sides, 20 above the safe
 * area. The active tab gets a filled pill; inactive tabs are `fg-secondary`.
 */
export function TabBar({ state, emitter, navigateToTab, insets }: BottomTabBarProps) {
  // The current route when it has a button. On a page without one (search list, listing,
  // public profile), keep the tab it was opened from highlighted, else Search.
  const current = state.routes[state.index];
  const [lastTab, setLastTab] = useState<string | undefined>(undefined);
  const currentTab = current && tabs[current.name] ? current.key : undefined;
  if (currentTab && currentTab !== lastTab) setLastTab(currentTab);
  const activeKey = currentTab ?? lastTab ?? state.routes.find((r) => r.name === "index")?.key;

  return (
    <View
      role="tablist"
      className="absolute left-3 right-3 h-18 flex-row rounded-full border border-border bg-surface px-1 py-1.5"
      style={{ bottom: 20 + insets.bottom }}
    >
      {state.routes.map((route, index) => {
        const tab = tabs[route.name];
        if (!tab) return null;
        const focused = route.key === activeKey;
        const current = index === state.index;

        const onPress = () => {
          const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
          if (!current && !event.defaultPrevented) navigateToTab(route.key);
        };

        return (
          <Pressable
            key={route.key}
            onPress={onPress}
            onLongPress={() => emitter.emit({ type: "tabLongPress", target: route.key })}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={tab.label}
            className={`flex-1 items-center gap-0.5 rounded-full pt-2 active:opacity-70 ${
              focused ? "bg-border" : ""
            }`}
          >
            <Icon name={tab.icon} size={23} strokeWidth={1} color={focused ? "fg" : "fgSecondary"} />
            <Text variant="label-tab" tone={focused ? "fg" : "secondary"}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
