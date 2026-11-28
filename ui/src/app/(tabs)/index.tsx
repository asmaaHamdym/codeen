/**
 * Search tab landing (Figma 401, 57:1160; prompts/11-search.md). Role-aware: a host sees
 * seekers who fit their home, a seeker sees rooms. The verify and first-listing cards show
 * only while they are actionable. States the designer didn't draw follow "Missing variations".
 */
import { useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { FlatmateCard, RoomCard } from "@/components/listing-card";
import { Loadable } from "@/components/loadable";
import { MatchGate } from "@/components/match-gate";
import { SearchTile } from "@/components/search-tile";
import { Select } from "@/components/select";
import { TAB_BAR_CLEARANCE } from "@/components/tab-bar";
import { Text } from "@/components/text";
import { Toast, type ToastTone } from "@/components/toast";
import { VerifyShield } from "@/components/verify-shield";
import { WelcomingHome } from "@/components/welcoming-home";
import * as api from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { COUNTRIES, type Country } from "@/lib/places";
import type { SearchKind } from "@/lib/search-filters";
import { useApi } from "@/lib/use-api";
import { useSaveToggle } from "@/lib/use-save-toggle";

/** How many top matches the landing shows; the tiles lead to the full lists. */
const TOP_MATCHES = 3;

export default function Search() {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [country, setCountry] = useState<Country>("UK");
  const { withSaved, toggle } = useSaveToggle();
  const [toast, setToast] = useState<{ message: string; tone: ToastTone } | null>(null);
  const hideToast = useCallback(() => setToast(null), []);
  const notify = useCallback((message: string, tone: ToastTone) => setToast({ message, tone }), []);

  const isHost = user?.role === "host";
  const matchType: api.AdType = isHost ? "looking_for_room" : "room_ad";

  const myAds = useApi(api.getMyAds);
  const lifestyle = useApi(api.getLifestyle);
  const matches = useApi(() =>
    api.getRecommendations({ ad_type: matchType, country }).then((p) => p.results.slice(0, TOP_MATCHES)),
  );

  // Refetch on a country change (focus already covers the first load).
  const reloadMatches = matches.reload;
  const mounted = useRef(false);
  useEffect(() => {
    if (mounted.current) reloadMatches();
    mounted.current = true;
  }, [country, reloadMatches]);

  if (!user) return null;
  const canVerify = user.verification_status === "unverified" || user.verification_status === "rejected";
  const rejected = user.verification_status === "rejected";
  const answeredAll = lifestyle.data?.completion_percentage === 100;
  const openList = (kind: SearchKind) =>
    router.push({ pathname: "/search/[kind]", params: { kind, country } });

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        className="flex-1 bg-background"
        contentContainerClassName="px-4 gap-7"
        contentContainerStyle={{
          paddingTop: insets.top + 20,
          paddingBottom: insets.bottom + TAB_BAR_CLEARANCE + 24,
        }}
      >
        <Text variant="heading-profile" accessibilityRole="header" numberOfLines={1}>
          Hi, {user.first_name}!
        </Text>

        <View className="gap-6">
          {/* Country (109:3841) */}
          <View className="gap-2">
            <Text variant="label">Country</Text>
            <Select
              label="Country"
              options={COUNTRIES}
              value={country}
              placeholder="Country"
              onChange={setCountry}
            />
          </View>

          {/* Tiles (109:3850) */}
          <View className="gap-3">
            <SearchTile kind="rooms" onPress={() => openList("rooms")} />
            <SearchTile kind="flatmates" onPress={() => openList("flatmates")} />
          </View>

          {/* Sections (109:3609) */}
          <View className="gap-4">
            {canVerify && (
              <Section title={isHost ? "Increase trust with tenants" : "Increase trust with hosts"}>
                <Card variant="panel">
                  <View className="w-full max-w-67.5 items-center gap-3">
                    <VerifyShield />
                    <View className="items-center gap-1">
                      <Text variant="heading-section" className="text-center">
                        Verify your identity
                      </Text>
                      <Text variant="body-secondary" tone="tertiary" className="text-center">
                        {rejected
                          ? "Your last attempt wasn't approved. Please try again."
                          : "ID + selfie. Takes about 2 minutes."}
                      </Text>
                    </View>
                  </View>
                  <Button
                    title={rejected ? "Try again" : "Start verification"}
                    className="self-stretch"
                    onPress={() => router.push("/verify/document")}
                  />
                </Card>
              </Section>
            )}

            {/* Only once we know there are none; never nag while loading or offline. */}
            {myAds.data?.length === 0 && (
              <Section title="My ads">
                <Card variant="panel">
                  <View className="w-full max-w-67.5 items-center gap-3">
                    <WelcomingHome />
                    <View className="items-center gap-1">
                      <Text variant="heading-section" className="text-center">
                        Create your first listing
                      </Text>
                      <Text variant="body-secondary" tone="tertiary" className="text-center">
                        Add photos, rent and house rules to start meeting seekers.
                      </Text>
                    </View>
                  </View>
                  <Button
                    title="Create listing"
                    className="self-stretch"
                    onPress={() => router.navigate("/post-ad")}
                  />
                </Card>
              </Section>
            )}

            <Section title={isHost ? "Seekers who fit your home" : "Rooms that fit you"}>
              {lifestyle.data && !answeredAll && <MatchGate profile={lifestyle.data} />}
              <Loadable state={matches} errorMessage="Couldn't load your matches.">
                {(ads) =>
                  ads.length === 0 ? (
                    <Card variant="panel">
                      <View className="items-center gap-1">
                        <Text variant="heading-section">No matches yet</Text>
                        <Text variant="body-secondary" tone="tertiary" className="text-center">
                          New ads show up here.
                        </Text>
                      </View>
                    </Card>
                  ) : (
                    <View className="gap-4">
                      {ads.map((raw) => {
                        const ad = withSaved(raw);
                        const Listing = ad.ad_type === "room_ad" ? RoomCard : FlatmateCard;
                        return (
                          <Listing
                            key={ad.id}
                            ad={ad}
                            showMatch={answeredAll}
                            onToggleSave={() => toggle(ad, notify)}
                            onPress={() =>
                              router.push({ pathname: "/listing/[id]", params: { id: ad.id } })
                            }
                          />
                        );
                      })}
                    </View>
                  )
                }
              </Loadable>
            </Section>
          </View>
        </View>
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
