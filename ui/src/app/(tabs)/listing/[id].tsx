/**
 * Listing details (prompts/13-listing-details.md). One screen, two layouts by `ad_type`:
 * room ads follow Figma `roompage` 129:4215, seekers' ads follow `flatmate` 135:5050.
 * The match card (135:5064) shows on both; loading, error, 404 and own-ad views are designed here.
 * The footer follows the viewer's contact request (prompts/14): Request → Pending (153:8506) →
 * Contact & Connect (137:6828) once accepted; "Request declined" is designed here.
 */
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState, type ReactNode } from "react";
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { Chip } from "@/components/chip";
import { ContactConnect } from "@/components/contact-connect";
import { FormAlert } from "@/components/form-alert";
import { HostCard } from "@/components/host-card";
import { Icon } from "@/components/icon";
import { IconButton } from "@/components/icon-button";
import { MatchCard } from "@/components/match-card";
import { MatchGate } from "@/components/match-gate";
import { PhotoPager } from "@/components/photo-pager";
import { StatTile } from "@/components/stat-tile";
import { TAB_BAR_CLEARANCE } from "@/components/tab-bar";
import { Text } from "@/components/text";
import { Toast, type ToastTone } from "@/components/toast";
import * as api from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatAmount, formatDay } from "@/lib/format";
import { profileLink } from "@/lib/profile-link";
import {
  amenityLabels,
  fallbackLabel,
  habitLabels,
  houseRuleLabels,
  inLabelOrder,
  roomTypeLabels,
} from "@/lib/lifestyle-labels";
import { useApi } from "@/lib/use-api";
import { useSaveToggle } from "@/lib/use-save-toggle";
import { colors } from "@/theme/colors";

/** Footer CTA: 48 button + 16 above it. The scroll content leaves this much room. */
const FOOTER = 48 + 16;

type Loaded = { ad: api.AdDetail; schema: api.Schema; lifestyle: api.LifestyleProfile };

export default function ListingDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const adId = Number(id);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { withSaved, toggle } = useSaveToggle();
  const [toast, setToast] = useState<{ message: string; tone: ToastTone } | null>(null);
  const hideToast = useCallback(() => setToast(null), []);
  const notify = useCallback((message: string, tone: ToastTone) => setToast({ message, tone }), []);
  const [sending, setSending] = useState(false);

  const state = useApi<Loaded>(async () => {
    if (!Number.isInteger(adId)) throw new api.ApiError("http", 404);
    const [ad, schema, lifestyle] = await Promise.all([
      api.getAd(adId),
      api.getSchema(),
      api.getLifestyle(),
    ]);
    return { ad, schema, lifestyle };
  });

  const back = () => (router.canGoBack() ? router.back() : router.replace("/"));
  const backButton = (variant: "plain" | "muted") => (
    <IconButton variant={variant} accessibilityLabel="Back" onPress={back}>
      <Icon name="back" />
    </IconButton>
  );

  if (!state.data) {
    const notFound = state.error instanceof api.ApiError && state.error.status === 404;
    return (
      <View className="flex-1 gap-6 bg-background px-5" style={{ paddingTop: insets.top + 24 }}>
        {backButton("plain")}
        {notFound ? (
          <Card variant="panel">
            <View className="items-center gap-1">
              <Text variant="heading-section">This listing is no longer available</Text>
              <Text variant="body-secondary" tone="tertiary" className="text-center">
                The ad may have been removed by its owner.
              </Text>
            </View>
            <Button title="Back to search" className="self-stretch" onPress={back} />
          </Card>
        ) : state.error ? (
          <View className="gap-2">
            <FormAlert message="Couldn't load this listing." />
            <Pressable accessibilityRole="button" hitSlop={8} onPress={state.reload} className="self-start">
              <Text variant="link" tone="accent">
                Retry
              </Text>
            </Pressable>
          </View>
        ) : (
          <Card variant="panel">
            <ActivityIndicator color={colors.accent} accessibilityLabel="Loading" />
          </Card>
        )}
      </View>
    );
  }

  const { schema, lifestyle } = state.data;
  const ad = withSaved(state.data.ad);
  const room = ad.ad_type === "room_ad";
  const own = user?.id === ad.owner.id;
  const answeredAll = lifestyle.completion_percentage === 100;

  // Seekers' ads have no photos, so the hero shows the poster's profile photo.
  const photos = ad.photos.map((p) => api.mediaUrl(p.image)).filter((u): u is string => !!u);
  const avatar = api.mediaUrl(ad.owner.avatar);
  const heroUris = photos.length > 0 ? photos : !room && avatar ? [avatar] : [];

  const request = ad.contact_request;
  const accepted = request?.status === "accepted" && !!ad.owner_contact;
  const showFooter = !own && !accepted;

  const sendRequest = async () => {
    if (!answeredAll) {
      setToast({ message: "Answer the lifestyle questions to send a request", tone: "info" });
      return;
    }
    setSending(true);
    try {
      await api.sendContactRequest(ad.id);
      state.reload();
      setToast({ message: `Request sent to ${ad.owner.display_name}`, tone: "success" });
    } catch (err) {
      setToast({
        message:
          err instanceof api.ApiError
            ? (err.detail ?? Object.values(err.fieldErrors)[0] ?? "Couldn't send the request")
            : "Couldn't send the request",
        tone: "error",
      });
    } finally {
      setSending(false);
    }
  };

  const contact = accepted && ad.owner_contact && (
    <ContactConnect
      contact={ad.owner_contact}
      profileLink={user ? profileLink(user.id) : null}
      onCopied={(message) => setToast({ message, tone: "success" })}
    />
  );

  const matchCard = own ? null : answeredAll ? (
    ad.match_percent != null && (
      <MatchCard
        percent={ad.match_percent}
        breakdown={ad.match_breakdown ?? []}
        preferences={schema.preferences}
      />
    )
  ) : (
    <MatchGate profile={lifestyle} />
  );
  // Contact & Connect sits right under the price/name block, above the match card (137:6828).
  const match = (
    <>
      {contact}
      {matchCard}
    </>
  );

  const languageLabels = ad.languages.map(
    (v) => schema.languages.find((l) => l.value === v)?.label ?? fallbackLabel(v),
  );
  const habitChips = inLabelOrder(ad.habit_tags, habitLabels).map(
    (v) => habitLabels[v] ?? fallbackLabel(v),
  );
  const name = ad.age ? `${ad.owner.display_name}, ${ad.age}` : ad.owner.display_name;
  const occupation = ad.occupation
    ? (schema.occupations.find((o) => o.value === ad.occupation)?.label ?? fallbackLabel(ad.occupation))
    : null;

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + TAB_BAR_CLEARANCE + (showFooter ? FOOTER : 0) + 24 }}
      >
        <PhotoPager uris={heroUris} label={ad.title}>
          <View
            className="absolute left-5 right-5 flex-row items-center justify-between"
            style={{ top: insets.top + (room ? 24 : 20) }}
          >
            {backButton(room ? "plain" : "muted")}
            <IconButton
              variant={room ? "plain" : "muted"}
              accessibilityLabel={ad.is_favorited ? "Remove from saved" : "Save"}
              onPress={() => toggle(ad, notify)}
            >
              <Icon name="heart" color={ad.is_favorited ? "accent" : "fg"} filled={ad.is_favorited} />
            </IconButton>
          </View>
        </PhotoPager>

        {/* The sheet overlaps the photo by 24 with 32 top corners (129:4224). */}
        <View className="-mt-6 rounded-t-hero bg-background px-4 pb-2.5 pt-6">
          {room ? (
            <RoomBody
              ad={ad}
              match={match}
              host={
                <HostCard
                  name={name}
                  avatar={avatar}
                  verified={ad.owner.is_verified}
                  subtitle={[occupation, "Host"].filter(Boolean).join(" · ")}
                  bio={ad.description}
                  languages={languageLabels}
                  lifestyle={habitChips}
                />
              }
            />
          ) : (
            <FlatmateBody
              ad={ad}
              name={name}
              occupation={occupation}
              match={match}
              languages={languageLabels}
              habits={habitChips}
            />
          )}
        </View>
      </ScrollView>

      {(showFooter || toast) && (
        <View
          className="absolute left-4 right-4"
          style={{ bottom: insets.bottom + TAB_BAR_CLEARANCE + 12 }}
          pointerEvents="box-none"
        >
          {toast && <Toast message={toast.message} tone={toast.tone} onHide={hideToast} className="mb-3" />}
          {showFooter &&
            (request?.status === "pending" ? (
              <Button title="Pending" variant="inactive" disabled />
            ) : request?.status === "declined" ? (
              <Button title="Request declined" disabled />
            ) : (
              <Button title="Request Contact Info" loading={sending} onPress={sendRequest} />
            ))}
        </View>
      )}
    </View>
  );
}

// ---------- Room ad (129:4224) ----------

function RoomBody({ ad, match, host }: { ad: api.AdDetail; match: ReactNode; host: ReactNode }) {
  const location = [ad.area, ad.city].filter(Boolean).join(", ");
  const bills = ad.amenities.includes("bills_included");
  const roomType = ad.room_type ? (roomTypeLabels[ad.room_type] ?? fallbackLabel(ad.room_type)) : null;
  const available = formatDay(ad.available_from);
  const homeLine = [roomType, available && `Available from ${available}`].filter(Boolean).join(" · ");
  const features = inLabelOrder(
    ad.amenities.filter((a) => a !== "bills_included"),
    amenityLabels,
  ).map((v) => amenityLabels[v] ?? fallbackLabel(v));
  const rules = inLabelOrder(ad.house_rules, houseRuleLabels).map(
    (v) => houseRuleLabels[v] ?? fallbackLabel(v),
  );

  return (
    <View className="gap-6">
      <Text variant="heading-listing" accessibilityRole="header">
        {ad.title}
      </Text>

      <View className="gap-2">
        {location ? (
          <View className="flex-row items-center gap-1">
            <Icon name="location" color="fgSecondary" size={15} />
            <Text variant="body" tone="secondary" className="flex-1">
              {location}
            </Text>
          </View>
        ) : null}
        <View className="flex-row items-center gap-0.5">
          <Text variant="display-price">{formatAmount(ad)}</Text>
          <Text variant="body" tone="secondary">
            /month{bills ? " · bills included" : ""}
          </Text>
        </View>
      </View>

      {match}

      <Section title="About the host">{host}</Section>

      {(homeLine || features.length > 0) && (
        <Section title="About the home">
          {homeLine ? (
            <Text variant="body" tone="secondary">
              {homeLine}
            </Text>
          ) : null}
          <Chips labels={features} gap="gap-1.5" />
        </Section>
      )}

      {rules.length > 0 && (
        <Section title="House rules">
          <Chips labels={rules} gap="gap-1.5" />
        </Section>
      )}
    </View>
  );
}

// ---------- Looking for a room (135:5059) ----------

function FlatmateBody({
  ad,
  name,
  occupation,
  match,
  languages,
  habits,
}: {
  ad: api.AdDetail;
  name: string;
  occupation: string | null;
  match: ReactNode;
  languages: string[];
  habits: string[];
}) {
  const looking = ad.room_type
    ? `Looking for a ${(roomTypeLabels[ad.room_type] ?? fallbackLabel(ad.room_type)).toLowerCase()}`
    : "Looking for a room";
  const months = (n: number | null) => (n ? `${n} month${n === 1 ? "" : "s"}` : "Flexible");

  return (
    <View className="gap-4">
      <View>
        <Text variant="heading-profile" accessibilityRole="header">
          {name}
        </Text>
        <Text variant="body" tone="secondary">
          {[occupation, looking].filter(Boolean).join(" · ")}
        </Text>
      </View>

      {match}

      <View className="gap-2.5">
        <View className="flex-row gap-2.5">
          <StatTile label="Budget" value={`${formatAmount(ad)} /month`} />
          <StatTile label="Available from" value={formatDay(ad.available_from) ?? "Flexible"} />
        </View>
        <View className="flex-row gap-2.5">
          <StatTile label="Minimum stay" value={months(ad.min_stay_months)} />
          <StatTile label="Maximum stay" value={months(ad.max_stay_months)} />
        </View>
      </View>

      {ad.description ? (
        <Section title="About me" gap="gap-2.25">
          <Text variant="body" tone="secondary">
            {ad.description}
          </Text>
        </Section>
      ) : null}

      {ad.preferred_areas.length > 0 && (
        <Section title="Searching Area" gap="gap-2.75">
          <Chips labels={[...ad.preferred_areas, ...(ad.city ? [ad.city] : [])]} />
        </Section>
      )}

      {habits.length > 0 && (
        <Section title="Habits" gap="gap-2.75">
          <Chips labels={habits} />
        </Section>
      )}

      {languages.length > 0 && (
        <Section title="Languages" gap="gap-2.75">
          <Chips labels={languages} />
        </Section>
      )}
    </View>
  );
}

// ---------- Shared ----------

function Section({ title, gap = "gap-2", children }: { title: string; gap?: string; children: ReactNode }) {
  return (
    <View className={gap}>
      <Text variant="label-strong" accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}

function Chips({ labels, gap = "gap-2.5" }: { labels: string[]; gap?: string }) {
  if (labels.length === 0) return null;
  return (
    <View className={`flex-row flex-wrap ${gap}`}>
      {labels.map((l) => (
        <Chip key={l} label={l} />
      ))}
    </View>
  );
}
