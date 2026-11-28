/**
 * Public profile page (prompts/14-contact-requests.md, designed here). Reached from a received
 * request ("Check it" or the card) and from "Copy your profile link". Built from the Profile
 * tab's header and sections; Contact & Connect shows once an accepted request links you.
 */
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState, type ReactNode } from "react";
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar } from "@/components/avatar";
import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { Chip } from "@/components/chip";
import { ContactConnect } from "@/components/contact-connect";
import { FormAlert } from "@/components/form-alert";
import { Icon } from "@/components/icon";
import { IconButton } from "@/components/icon-button";
import { FlatmateCard, RoomCard } from "@/components/listing-card";
import { TAB_BAR_CLEARANCE } from "@/components/tab-bar";
import { Text } from "@/components/text";
import { Toast, type ToastTone } from "@/components/toast";
import { VerifiedPill } from "@/components/verified-pill";
import * as api from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { lifestyleChips } from "@/lib/lifestyle-labels";
import { useApi } from "@/lib/use-api";
import { useSaveToggle } from "@/lib/use-save-toggle";
import { colors } from "@/theme/colors";

const roleLabel: Record<api.Role, string> = { seeker: "Seeker", host: "Host" };

type Loaded = { profile: api.PublicProfile; schema: api.Schema; lifestyle: api.LifestyleProfile };

export default function PublicProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const userId = Number(id);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { withSaved, toggle } = useSaveToggle();
  const [toast, setToast] = useState<{ message: string; tone: ToastTone } | null>(null);
  const hideToast = useCallback(() => setToast(null), []);
  const notify = useCallback((message: string, tone: ToastTone) => setToast({ message, tone }), []);

  const state = useApi<Loaded>(async () => {
    if (!Number.isInteger(userId)) throw new api.ApiError("http", 404);
    const [profile, schema, lifestyle] = await Promise.all([
      api.getPublicProfile(userId),
      api.getSchema(),
      api.getLifestyle(),
    ]);
    return { profile, schema, lifestyle };
  });

  const back = () => (router.canGoBack() ? router.back() : router.replace("/"));
  const header = (
    <IconButton variant="plain" accessibilityLabel="Back" onPress={back}>
      <Icon name="back" />
    </IconButton>
  );
  const padding = { paddingTop: insets.top + 24, paddingBottom: insets.bottom + TAB_BAR_CLEARANCE + 24 };

  if (!state.data) {
    const notFound = state.error instanceof api.ApiError && state.error.status === 404;
    return (
      <View className="flex-1 gap-6 bg-background px-5" style={padding}>
        {header}
        {notFound ? (
          <Card variant="panel">
            <View className="items-center gap-1">
              <Text variant="heading-section">This profile isn&apos;t available</Text>
              <Text variant="body-secondary" tone="tertiary" className="text-center">
                The account may have been closed.
              </Text>
            </View>
            <Button title="Back" className="self-stretch" onPress={back} />
          </Card>
        ) : state.error ? (
          <View className="gap-2">
            <FormAlert message="Couldn't load this profile." />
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

  const { profile, schema, lifestyle } = state.data;
  const me = user?.id === profile.id;
  const showMatch = lifestyle.completion_percentage === 100;
  const chips = lifestyleChips(schema.preferences, profile.lifestyle);
  const name = profile.age ? `${profile.display_name}, ${profile.age}` : profile.display_name;
  const meta = [roleLabel[profile.role], profile.city].filter(Boolean).join(" · ");

  return (
    <View className="flex-1 bg-background">
      <ScrollView contentContainerClassName="px-4 gap-6" contentContainerStyle={padding}>
        {header}

        {/* Header, as on the Profile tab (109:3520) */}
        <View className="gap-3">
          <View className="flex-row items-center gap-6">
            <Avatar name={profile.display_name} uri={api.mediaUrl(profile.avatar)} />
            <View className="flex-1 gap-2">
              <Text variant="heading-profile" accessibilityRole="header" numberOfLines={2}>
                {name}
              </Text>
              <View className="flex-row flex-wrap items-center gap-2">
                <Text variant="label-meta" tone="secondary">
                  {meta}
                </Text>
                {profile.is_verified && <VerifiedPill />}
              </View>
            </View>
          </View>
          {me && (
            <Text variant="body-secondary" tone="tertiary">
              This is how others see you.
            </Text>
          )}
        </View>

        {profile.contact && (
          <ContactConnect
            contact={profile.contact}
            intro="You're connected. Reach out to say salaam."
            onCopied={(message) => notify(message, "success")}
          />
        )}

        <Section title="Lifestyle">
          {chips.length === 0 ? (
            <Text variant="body-secondary" tone="tertiary">
              No lifestyle answers yet.
            </Text>
          ) : (
            <View className="flex-row flex-wrap gap-2.5">
              {chips.map((chip) => (
                <Chip key={chip.key} label={chip.label} />
              ))}
            </View>
          )}
        </Section>

        {profile.ads.length > 0 && (
          <Section title="Listings">
            <View className="gap-4">
              {profile.ads.map((item) => {
                const ad = withSaved(item);
                const Listing = ad.ad_type === "room_ad" ? RoomCard : FlatmateCard;
                return (
                  <Listing
                    key={ad.id}
                    ad={ad}
                    showMatch={showMatch && !me}
                    onToggleSave={() => toggle(ad, notify)}
                    onPress={() => router.push({ pathname: "/listing/[id]", params: { id: String(ad.id) } })}
                  />
                );
              })}
            </View>
          </Section>
        )}
      </ScrollView>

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

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-4">
      <Text variant="heading-card" accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}
