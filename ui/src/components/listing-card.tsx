/**
 * Search result cards (prompts/11-search.md): RoomCard (Figma "RoomCards" 137:6082) for room
 * ads and FlatmateCard (Figma "Cards" 109:3874) for seekers' ads. Both share the photo block:
 * 260 tall, heart top-right, match badge bottom-left.
 */
import { Image } from "expo-image";
import type { ReactNode } from "react";
import { Pressable, View } from "react-native";

import type { ListingAd } from "@/lib/api";
import { mediaUrl } from "@/lib/api";
import { formatAmount, formatDay } from "@/lib/format";
import { fallbackLabel, roomTypeLabels } from "@/lib/lifestyle-labels";

import { Card } from "./card";
import { Icon } from "./icon";
import { IconButton } from "./icon-button";
import { Text } from "./text";

export type ListingCardProps = {
  ad: ListingAd;
  /** Only once the user answered every lifestyle question (AGENTS.md, Matching). */
  showMatch: boolean;
  onToggleSave: () => void;
  /** Opens the listing page (prompts/13). */
  onPress: () => void;
  /** Layout only. */
  className?: string;
};

export function RoomCard({ ad, showMatch, onToggleSave, onPress, className }: ListingCardProps) {
  const available = formatDay(ad.available_from);
  return (
    <Tappable ad={ad} label={ad.title} onPress={onPress} className={className}>
      <Photo ad={ad} showMatch={showMatch} onToggleSave={onToggleSave} />
      <View className="gap-0.75 px-2.5 pb-1.5 pt-4">
        <View className="gap-2">
          <Price ad={ad} variant="heading-card" />
          <Text variant="label-strong" numberOfLines={1}>
            {ad.title}
          </Text>
        </View>
        <Location text={[ad.city, ad.area].filter(Boolean).join(" ")} />
        {available && (
          <Text variant="label-meta" tone="tertiary">
            Available from {available}
          </Text>
        )}
        <Text variant="body-emphasis" numberOfLines={1}>
          {ad.owner_name}
        </Text>
      </View>
    </Tappable>
  );
}

export function FlatmateCard({ ad, showMatch, onToggleSave, onPress, className }: ListingCardProps) {
  const available = formatDay(ad.available_from);
  const name = ad.age ? `${ad.owner_name}, ${ad.age}` : ad.owner_name;
  const looking = ad.room_type
    ? `Looking for ${(roomTypeLabels[ad.room_type] ?? fallbackLabel(ad.room_type)).toLowerCase()}`
    : "Looking for a room";
  const about = [ad.occupation ? fallbackLabel(ad.occupation) : null, looking]
    .filter(Boolean)
    .join(" · ");

  return (
    <Tappable ad={ad} label={name} onPress={onPress} className={className}>
      <Photo ad={ad} showMatch={showMatch} onToggleSave={onToggleSave} />
      <View className="gap-0.75 px-2.5 pb-1.5 pt-4">
        <View className="flex-row items-center justify-between gap-3">
          <Text variant="display-price" numberOfLines={1} className="flex-1">
            {name}
          </Text>
          <Price ad={ad} variant="label-stat" />
        </View>
        <Location text={[ad.city, ad.preferred_areas[0]].filter(Boolean).join(" ")} />
        <Text variant="body-emphasis" className="pt-2">
          {about}
        </Text>
        {available && (
          <Text variant="label-meta" tone="tertiary">
            Available from {available}
          </Text>
        )}
      </View>
    </Tappable>
  );
}

/** The whole card opens the listing; the heart inside stays its own button. */
function Tappable({
  ad,
  label,
  onPress,
  className,
  children,
}: {
  ad: ListingAd;
  label: string;
  onPress: () => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${label}, ${formatAmount(ad)} a month`}
      onPress={onPress}
      className={`active:opacity-80 ${className ?? ""}`}
    >
      <Card variant="media" className="pb-4">
        {children}
      </Card>
    </Pressable>
  );
}

function Photo({ ad, showMatch, onToggleSave }: Omit<ListingCardProps, "className" | "onPress">) {
  // Seekers' ads have no photos, so their card shows the poster's profile photo.
  const uri = mediaUrl(ad.primary_photo?.image) ?? mediaUrl(ad.owner_avatar);
  return (
    <View className="h-65 overflow-hidden bg-surface-raised">
      {uri ? (
        <Image
          source={{ uri }}
          contentFit="cover"
          style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }}
          accessibilityIgnoresInvertColors
        />
      ) : (
        // No photo at all: designed here, a quiet camera mark.
        <View className="absolute inset-0 items-center justify-center">
          <Icon name="camera" color="fgSecondary" />
        </View>
      )}
      <IconButton
        variant="plain"
        accessibilityLabel={ad.is_favorited ? "Remove from saved" : "Save"}
        onPress={onToggleSave}
        className="absolute right-4 top-4"
      >
        <Icon name="heart" color={ad.is_favorited ? "accent" : "fg"} filled={ad.is_favorited} />
      </IconButton>
      {showMatch && ad.match_percent != null && (
        <View className="absolute bottom-3 left-3 rounded-full bg-accent px-2.75 py-1.25">
          <Text variant="label-match">{ad.match_percent}% match</Text>
        </View>
      )}
    </View>
  );
}

function Price({ ad, variant }: { ad: ListingAd; variant: "heading-card" | "label-stat" }) {
  return (
    <View className="flex-row items-center gap-0.5">
      <Text variant={variant}>{formatAmount(ad)}</Text>
      <Text variant="body-secondary" tone="tertiary">
        /mo
      </Text>
    </View>
  );
}

function Location({ text }: { text: string }) {
  if (!text) return null;
  return (
    <View className="min-h-7 flex-row items-center gap-1.25 pt-1">
      <Icon name="location" color="fgTertiary" />
      <Text variant="label-meta" tone="tertiary" numberOfLines={1} className="flex-1">
        {text}
      </Text>
    </View>
  );
}
