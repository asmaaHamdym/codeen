/**
 * Saved tab (prompts/15-saved.md). Figma has no Saved screen, so it is designed here from the
 * Requests header (94:2) and the Search lists (Roomlist 137:6083, Flatmateslist 130:4510).
 * Rooms / Flatmates toggle; unsaving removes the card at once (a refused unsave brings it back).
 */
import { useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { FlatmateCard, RoomCard } from "@/components/listing-card";
import { Loadable } from "@/components/loadable";
import { MatchGate } from "@/components/match-gate";
import { SegmentedControl } from "@/components/segmented-control";
import { TAB_BAR_CLEARANCE } from "@/components/tab-bar";
import { Text } from "@/components/text";
import { Toast, type ToastTone } from "@/components/toast";
import * as api from "@/lib/api";
import type { SearchKind } from "@/lib/search-filters";
import { useApi } from "@/lib/use-api";
import { useSaveToggle } from "@/lib/use-save-toggle";
import { colors } from "@/theme/colors";

const empty: Record<SearchKind, { title: string; cta: string }> = {
  rooms: { title: "No saved rooms", cta: "Browse rooms" },
  flatmates: { title: "No saved flatmates", cta: "Browse flatmates" },
};

export default function Saved() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const favorites = useApi(api.getFavorites);
  const lifestyle = useApi(api.getLifestyle);
  const answeredAll = lifestyle.data?.completion_percentage === 100;
  const { withSaved, toggle } = useSaveToggle();

  // null until the user picks a side; until then open on whichever side has items.
  const [picked, setPicked] = useState<SearchKind | null>(null);
  const [toast, setToast] = useState<{ message: string; tone: ToastTone } | null>(null);
  const hideToast = useCallback(() => setToast(null), []);

  // The shared heart state decides what's listed, so an unsave hides the card right away
  // and a refused one (flipped back by useSaveToggle) shows it again.
  const ads = (favorites.data ?? []).map(withSaved).filter((ad) => ad.is_favorited);
  const rooms = ads.filter((ad) => ad.ad_type === "room_ad");
  const flatmates = ads.filter((ad) => ad.ad_type !== "room_ad");
  const kind: SearchKind = picked ?? (rooms.length === 0 && flatmates.length > 0 ? "flatmates" : "rooms");
  const items = kind === "rooms" ? rooms : flatmates;
  const Listing = kind === "rooms" ? RoomCard : FlatmateCard;

  const unsave = (ad: api.ListingAd) => {
    toggle(ad, () => setToast({ message: "Couldn't remove it. Try again.", tone: "error" }));
    setToast({ message: "Removed from saved", tone: "info" });
  };

  const header = (
    <View className="gap-5 pb-5">
      {/* Header, as on Requests (94:2) */}
      <View className="gap-3.25">
        <Text variant="heading-profile" accessibilityRole="header">
          Saved
        </Text>
        <Text variant="body-secondary" tone="secondary">
          Homes and people you want to come back to.
        </Text>
      </View>
      <SegmentedControl
        options={[
          { value: "rooms", label: favorites.data ? `Rooms (${rooms.length})` : "Rooms" },
          { value: "flatmates", label: favorites.data ? `Flatmates (${flatmates.length})` : "Flatmates" },
        ]}
        value={kind}
        onChange={setPicked}
      />
      {lifestyle.data && !answeredAll && ads.length > 0 && <MatchGate />}
    </View>
  );

  return (
    <View className="flex-1 bg-background">
      <FlatList
        data={favorites.data ? items : []}
        keyExtractor={(ad) => String(ad.id)}
        renderItem={({ item }) => (
          <Listing
            ad={item}
            showMatch={answeredAll}
            onToggleSave={() => unsave(item)}
            onPress={() => router.push({ pathname: "/listing/[id]", params: { id: String(item.id) } })}
          />
        )}
        ItemSeparatorComponent={Separator}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <Loadable state={favorites} errorMessage="Couldn't load your saved listings.">
            {() => (
              <Card variant="panel">
                <View className="items-center gap-1">
                  <Text variant="heading-section">{empty[kind].title}</Text>
                  <Text variant="body-secondary" tone="tertiary" className="text-center">
                    Tap the heart on a listing to keep it here.
                  </Text>
                </View>
                <Button
                  title={empty[kind].cta}
                  className="self-stretch"
                  onPress={() => router.push({ pathname: "/search/[kind]", params: { kind } })}
                />
              </Card>
            )}
          </Loadable>
        }
        refreshControl={
          <RefreshControl
            refreshing={favorites.loading && favorites.data !== undefined}
            onRefresh={favorites.reload}
            tintColor={colors.accent}
          />
        }
        contentContainerClassName="px-5"
        contentContainerStyle={{
          paddingTop: insets.top + 36,
          paddingBottom: insets.bottom + TAB_BAR_CLEARANCE + 24,
        }}
      />

      {toast && (
        <Toast
          message={toast.message}
          tone={toast.tone}
          onHide={hideToast}
          className="absolute left-5 right-5"
          style={{ bottom: insets.bottom + TAB_BAR_CLEARANCE + 12 }}
        />
      )}
    </View>
  );
}

function Separator() {
  return <View className="h-4" />;
}
