/**
 * Request card (Figma 138:8221; variants Approved 109:3456, Pending 138:8260, Accept 138:8282),
 * prompts/14. A sent request shows the ad (154:8604): photo, title, location, then the owner.
 * A received one shows the requester (138:8304): avatar, name, location, budget + match, then
 * their own ad's details. Declined states and the Decline button are designed here.
 */
import { Image } from "expo-image";
import { Pressable, View } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

import type { ContactRequest, ListingAd, Schema } from "@/lib/api";
import { mediaUrl } from "@/lib/api";
import { formatAmount, formatDay } from "@/lib/format";
import { fallbackLabel, roomTypeLabels } from "@/lib/lifestyle-labels";
import { colors } from "@/theme/colors";

import { Button } from "./button";
import { Card } from "./card";
import { Text, type TextTone } from "./text";

const PORTRAIT = 72;

export type RequestCardProps = {
  request: ContactRequest;
  schema: Schema | undefined;
  /** Only once the viewer answered all 8 questions (AGENTS.md, Matching). */
  showMatch: boolean;
  /** Which button is waiting on the server, if any. */
  busy: "accept" | "decline" | null;
  onAccept: () => void;
  onDecline: () => void;
  /** "Check it" on an accepted request, and tapping the card's summary. */
  onOpen: () => void;
};

export function RequestCard({ request, schema, showMatch, busy, onAccept, onDecline, onOpen }: RequestCardProps) {
  const sent = request.direction === "sent";
  const person = request.other_user;
  const name = person.age ? `${person.display_name}, ${person.age}` : person.display_name;
  // The ad this card describes: the requested ad (sent) or the requester's own ad (received).
  const ad: ListingAd | null = sent ? request.ad : request.requester_ad;
  const available = formatDay(ad?.available_from);
  const match = showMatch && request.match_percent != null ? `${request.match_percent}% match` : null;

  const photo = sent
    ? mediaUrl(request.ad.primary_photo?.image) ?? mediaUrl(request.ad.owner_avatar)
    : mediaUrl(person.avatar);
  const location = ad
    ? [ad.city, ad.area || ad.preferred_areas[0]].filter(Boolean).join(" ")
    : person.city;

  return (
    <Card>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={sent ? `Open ${request.ad.title}` : `Open ${person.display_name}'s profile`}
        onPress={onOpen}
        className="gap-1.75 active:opacity-70"
      >
        {/* Profile summary (109:3245): 72 tall, portrait + details, gap 12 */}
        <View className="h-18 flex-row items-start gap-3 overflow-hidden">
          <Portrait uri={photo} initial={(sent ? request.ad.title : person.display_name).charAt(0)} />
          <View className="flex-1 gap-1">
            <Text variant="label-stat" numberOfLines={sent ? 2 : 1}>
              {sent ? request.ad.title : name}
            </Text>
            <View className="gap-3">
              {location ? (
                <Text variant="label-counter" tone="secondary" numberOfLines={1}>
                  {location}
                </Text>
              ) : null}
              {!sent && (ad || match) ? (
                <View className="flex-row items-center justify-between">
                  <Text variant="label-match">{ad ? `${formatAmount(ad)} /mo` : ""}</Text>
                  {match ? (
                    <Text variant="label-match" tone="accent">
                      {match}
                    </Text>
                  ) : null}
                </View>
              ) : null}
            </View>
          </View>
        </View>

        {/* Room preferences (109:3254) */}
        {sent || ad ? (
          <View className="gap-1">
            {sent ? (
              <Text variant="label-strong" numberOfLines={1}>
                {name}
              </Text>
            ) : ad ? (
              <Text variant="label-counter-strong" numberOfLines={1}>
                {adLine(ad, schema)}
              </Text>
            ) : null}
            {available ? (
              <Text variant="label-counter" tone="secondary">
                Available from {available}
              </Text>
            ) : null}
          </View>
        ) : null}
      </Pressable>

      <View className="h-px bg-border-muted" />

      {/* Request status and action (109:3258): 36 tall */}
      <Footer request={request} busy={busy} onAccept={onAccept} onDecline={onDecline} onOpen={onOpen} />
    </Card>
  );
}

function Footer({
  request,
  busy,
  onAccept,
  onDecline,
  onOpen,
}: Pick<RequestCardProps, "request" | "busy" | "onAccept" | "onDecline" | "onOpen">) {
  const sent = request.direction === "sent";
  const status: { text: string; tone: TextTone } = {
    pending: sent
      ? { text: "Your request is pending", tone: "secondary" as const }
      : { text: "New request", tone: "fg" as const },
    accepted: { text: "Request approved", tone: "verified" as const },
    declined: sent
      ? { text: "Request declined", tone: "secondary" as const }
      : { text: "You declined", tone: "secondary" as const },
  }[request.status];

  return (
    <View className="min-h-9 flex-row items-center justify-between gap-2">
      <Text variant="label-counter-strong" tone={status.tone} className="flex-1">
        {status.text}
      </Text>
      {request.status === "accepted" ? (
        <Button title="Check it" size="md" onPress={onOpen} />
      ) : request.status === "pending" && sent ? (
        <Button title="Pending" size="md" variant="inactive" disabled />
      ) : request.status === "pending" ? (
        <View className="flex-row gap-2">
          <Button
            title="Decline"
            size="md"
            variant="outline"
            loading={busy === "decline"}
            disabled={busy === "accept"}
            onPress={onDecline}
          />
          <Button
            title="Accept"
            size="md"
            variant="secondary"
            loading={busy === "accept"}
            disabled={busy === "decline"}
            onPress={onAccept}
          />
        </View>
      ) : null}
    </View>
  );
}

/** "Professional · Looking for a double room" (seekers) or "Professional · Offering a double room". */
function adLine(ad: ListingAd, schema: Schema | undefined): string {
  const occupation = ad.occupation
    ? (schema?.occupations.find((o) => o.value === ad.occupation)?.label ?? fallbackLabel(ad.occupation))
    : null;
  const room = ad.room_type ? (roomTypeLabels[ad.room_type] ?? fallbackLabel(ad.room_type)).toLowerCase() : "room";
  const what = ad.ad_type === "looking_for_room" ? `Looking for a ${room}` : `Offering a ${room}`;
  return [occupation, what].filter(Boolean).join(" · ");
}

/** 72×72, radius 14: the photo, or the lavender gradient (109:3246) with an initial. */
function Portrait({ uri, initial }: { uri: string | null; initial: string }) {
  return (
    <View aria-hidden className="size-18 items-center justify-center overflow-hidden rounded-sm">
      {uri ? (
        <Image source={{ uri }} style={{ width: PORTRAIT, height: PORTRAIT }} contentFit="cover" />
      ) : (
        <>
          <Svg width={PORTRAIT} height={PORTRAIT} style={{ position: "absolute" }}>
            <Defs>
              <LinearGradient id="portrait" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor={colors.avatarFrom} />
                <Stop offset="1" stopColor={colors.avatarTo} />
              </LinearGradient>
            </Defs>
            <Rect width={PORTRAIT} height={PORTRAIT} fill="url(#portrait)" />
          </Svg>
          <Text variant="display-initial-sm" tone="on-avatar">
            {initial.toUpperCase()}
          </Text>
        </>
      )}
    </View>
  );
}
