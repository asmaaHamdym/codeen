/**
 * Search results: Rooms (Figma Roomlist 137:6083) and Flatmates (Flatmateslist 130:4510),
 * with postcode search and the Filters sheet (137:6712). prompts/11-search.md.
 * Loading, error and empty states are designed here (panel-card pattern from Profile).
 */
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState, type JSX } from "react";
import { ActivityIndicator, FlatList, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { FilterSheet } from "@/components/filter-sheet";
import { FormAlert } from "@/components/form-alert";
import { Icon } from "@/components/icon";
import { IconButton } from "@/components/icon-button";
import { FlatmateCard, RoomCard } from "@/components/listing-card";
import { MatchGate } from "@/components/match-gate";
import { PostcodeSearch } from "@/components/postcode-search";
import { Text } from "@/components/text";
import { Toast, type ToastTone } from "@/components/toast";
import * as api from "@/lib/api";
import { CITIES, COUNTRIES, type Country } from "@/lib/places";
import {
  activeGroupCount,
  adTypeFor,
  emptyFilters,
  resultNoun,
  toQuery,
  type SearchFilters,
  type SearchKind,
} from "@/lib/search-filters";
import { useApi } from "@/lib/use-api";
import { useSaveToggle } from "@/lib/use-save-toggle";
import { colors } from "@/theme/colors";

const titles: Record<SearchKind, string> = { rooms: "Rooms", flatmates: "Flatmates" };

/** Letters, digits and spaces only; anything else isn't a postcode, so it isn't sent. */
const POSTCODE_CHARS = /^[A-Z0-9 ]+$/;

type Results = { items: api.ListingAd[]; count: number; page: number; hasMore: boolean };

export default function SearchList() {
  const params = useLocalSearchParams<{ kind: string; country?: string }>();
  const kind: SearchKind = params.kind === "flatmates" ? "flatmates" : "rooms";
  const country: Country = COUNTRIES.some((c) => c.value === params.country)
    ? (params.country as Country)
    : "UK";
  const countryLabel = COUNTRIES.find((c) => c.value === country)?.label ?? country;

  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { withSaved, toggle } = useSaveToggle();
  const [toast, setToast] = useState<{ message: string; tone: ToastTone } | null>(null);
  const hideToast = useCallback(() => setToast(null), []);
  const notify = useCallback((message: string, tone: ToastTone) => setToast({ message, tone }), []);

  const [postcodeText, setPostcodeText] = useState("");
  const [postcode, setPostcode] = useState("");
  const [filters, setFilters] = useState<SearchFilters>(emptyFilters);
  const [sheetOpen, setSheetOpen] = useState(false);

  // Results are stored with the query they answer, so a changed query reads as loading
  // without resetting state in an effect, and late responses for an old query are ignored.
  const [loaded, setLoaded] = useState<{ key: string; results?: Results; error?: boolean }>({ key: "" });
  const [attempt, setAttempt] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);

  const schema = useApi(api.getSchema);
  const lifestyle = useApi(api.getLifestyle);
  const answeredAll = lifestyle.data?.completion_percentage === 100;

  // Debounce typing; only send something that can be a postcode.
  useEffect(() => {
    const code = postcodeText.trim().toUpperCase();
    const timer = setTimeout(() => setPostcode(POSTCODE_CHARS.test(code) ? code : ""), 400);
    return () => clearTimeout(timer);
  }, [postcodeText]);

  const base = useMemo(
    () => ({ ad_type: adTypeFor[kind], country, postcode: postcode || undefined }),
    [kind, country, postcode],
  );
  const query = useMemo(() => toQuery(filters, base), [filters, base]);

  const key = `${JSON.stringify(query)}#${attempt}`;
  const results = loaded.key === key ? loaded.results : undefined;
  const error = loaded.key === key && !!loaded.error;

  useEffect(() => {
    let current = true;
    api
      .getRecommendations(query)
      .then((page) => {
        if (current) {
          setLoaded({
            key,
            results: { items: page.results, count: page.count, page: 1, hasMore: !!page.next },
          });
        }
      })
      .catch(() => current && setLoaded({ key, error: true }));
    return () => {
      current = false;
    };
  }, [key, query]);

  const loadMore = () => {
    if (!results?.hasMore || loadingMore) return;
    setLoadingMore(true);
    api
      .getRecommendations({ ...query, page: results.page + 1 })
      .then((page) =>
        setLoaded((l) => {
          if (l.key !== key || !l.results) return l;
          const r = l.results;
          return {
            key,
            results: {
              items: [...r.items, ...page.results.filter((a) => !r.items.some((b) => b.id === a.id))],
              count: page.count,
              page: r.page + 1,
              hasMore: !!page.next,
            },
          };
        }),
      )
      // A failed next page just stops paging; scrolling again retries.
      .catch(() => {})
      .finally(() => setLoadingMore(false));
  };

  const filterCount = activeGroupCount(filters);
  const order = answeredAll ? "best match first" : "newest first";

  const header = (
    <View className="gap-3 pb-2">
      <View className="flex-row items-center gap-4">
        <IconButton variant="plain" accessibilityLabel="Back" onPress={() => router.back()}>
          <Icon name="back" />
        </IconButton>
        <Text variant="heading-profile" accessibilityRole="header">
          {titles[kind]}
        </Text>
      </View>
      <PostcodeSearch
        value={postcodeText}
        onChangeText={setPostcodeText}
        filterCount={filterCount}
        onOpenFilters={() => setSheetOpen(true)}
      />
      <View className="gap-2">
        {results && (
          <Text variant="body-secondary" tone="secondary" accessibilityLiveRegion="polite">
            {results.count} {resultNoun(kind, results.count)} in {countryLabel} · {order}
          </Text>
        )}
        {lifestyle.data && !answeredAll && <MatchGate profile={lifestyle.data} />}
      </View>
    </View>
  );

  let emptyState: JSX.Element | undefined;
  if (error) {
    emptyState = (
      <View className="gap-2">
        <FormAlert message="Couldn't load results." />
        <Pressable accessibilityRole="button" hitSlop={8} onPress={() => setAttempt((a) => a + 1)} className="self-start">
          <Text variant="link" tone="accent">
            Retry
          </Text>
        </Pressable>
      </View>
    );
  } else if (!results) {
    emptyState = (
      <Card variant="panel">
        <ActivityIndicator color={colors.accent} accessibilityLabel="Loading" />
      </Card>
    );
  } else if (results.items.length === 0) {
    const narrowed = filterCount > 0 || !!postcode;
    emptyState = (
      <Card variant="panel">
        <View className="items-center gap-1">
          <Text variant="heading-section">
            {kind === "rooms" ? "No rooms match" : "No people match"}
          </Text>
          <Text variant="body-secondary" tone="tertiary" className="text-center">
            {narrowed ? "Try a different postcode or fewer filters." : "New ads show up here."}
          </Text>
        </View>
        {filterCount > 0 && (
          <Button title="Reset filters" className="self-stretch" onPress={() => setFilters(emptyFilters)} />
        )}
      </Card>
    );
  }

  const Listing = kind === "rooms" ? RoomCard : FlatmateCard;

  return (
    <View className="flex-1 bg-background">
      <FlatList
        data={results?.items ?? []}
        keyExtractor={(ad) => String(ad.id)}
        renderItem={({ item }) => {
          const ad = withSaved(item);
          return (
            <Listing
              ad={ad}
              showMatch={answeredAll}
              onToggleSave={() => toggle(ad, notify)}
              onPress={() => router.push({ pathname: "/listing/[id]", params: { id: ad.id } })}
            />
          );
        }}
        ItemSeparatorComponent={Separator}
        ListHeaderComponent={header}
        ListEmptyComponent={emptyState}
        ListFooterComponent={
          loadingMore ? <ActivityIndicator className="py-4" color={colors.accent} /> : undefined
        }
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerClassName="px-5"
        contentContainerStyle={{ paddingTop: insets.top + 24, paddingBottom: insets.bottom + 42 }}
      />
      {toast && (
        <Toast
          message={toast.message}
          tone={toast.tone}
          onHide={hideToast}
          className="absolute left-5 right-5"
          style={{ bottom: insets.bottom + 16 }}
        />
      )}
      <FilterSheet
        visible={sheetOpen}
        kind={kind}
        filters={filters}
        base={base}
        cities={CITIES[country]}
        habitTags={schema.data?.habit_tags ?? []}
        onApply={(next) => {
          setFilters(next);
          setSheetOpen(false);
        }}
        onClose={() => setSheetOpen(false)}
      />
    </View>
  );
}

function Separator() {
  return <View className="h-4" />;
}
