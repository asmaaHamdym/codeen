/**
 * Landing page for signed-out users (prompts/17): a 3-photo carousel with one line each,
 * then "Get started" (sign up) and "Log in". Layout follows the user's reference image,
 * with a dark panel instead of its white sheet (the app is dark only).
 *
 * Photos (Unsplash License; kept out of the seed listings on purpose):
 * 1. Kate Darmody (@kdarmody), https://unsplash.com/photos/x9mWESM9hqw
 * 2. Khanh Do (@donguyenkhanhs), https://unsplash.com/photos/5noRgE7qgmI
 * 3. Jakub Żerdzicki (@jakubzerdzicki), https://unsplash.com/photos/8RFiiNaA7V0
 */
import { Image } from "expo-image";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  FlatList,
  Pressable,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

import { Button } from "@/components/button";
import { Icon } from "@/components/icon";
import { Text } from "@/components/text";
import { Wordmark } from "@/components/wordmark";
import { colors } from "@/theme/colors";

const SLIDES = [
  {
    photo: require("@/assets/images/landing-1.jpg"),
    title: "Find a sister to share a home with",
    body: "A women-only, faith-first community for Muslim women looking for a room or a roommate.",
  },
  {
    photo: require("@/assets/images/landing-2.jpg"),
    title: "Matched on how you live",
    body: "Halal kitchen, prayer times, quiet hours. We match you on lifestyle, not just rent and postcode.",
  },
  {
    photo: require("@/assets/images/landing-3.jpg"),
    title: "Every sister is verified",
    body: "ID checks and a Verified badge, so you know who you're moving in with.",
  },
] as const;

const AUTO_ADVANCE_MS = 5000;

export default function Landing() {
  const insets = useSafeAreaInsets();
  const list = useRef<FlatList<(typeof SLIDES)[number]>>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const { width, height } = size;
  const [index, setIndex] = useState(0);
  const [touching, setTouching] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [fade] = useState(() => new Animated.Value(1));

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => {});
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduceMotion);
    return () => sub.remove();
  }, []);

  const goTo = (next: number) => {
    list.current?.scrollToOffset({ offset: next * width, animated: !reduceMotion });
    setIndex(next);
  };

  // Auto-advance; restarts after every slide change, and stops while touched or with reduce motion.
  useEffect(() => {
    if (!width || touching || reduceMotion) return;
    const t = setTimeout(() => goTo((index + 1) % SLIDES.length), AUTO_ADVANCE_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, width, touching, reduceMotion]);

  // Fade the panel copy in when the slide changes.
  useEffect(() => {
    if (reduceMotion) return;
    fade.setValue(0);
    Animated.timing(fade, { toValue: 1, duration: 250, useNativeDriver: true }).start();
  }, [index, reduceMotion, fade]);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!width) return;
    const next = Math.round(e.nativeEvent.contentOffset.x / width);
    if (next !== index && next >= 0 && next < SLIDES.length) setIndex(next);
  };

  const slide = SLIDES[index];

  return (
    <View className="flex-1 bg-background">
      <View
        className="flex-1"
        onLayout={(e: LayoutChangeEvent) =>
          setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })
        }
        onTouchStart={() => setTouching(true)}
        onTouchEnd={() => setTouching(false)}
        onTouchCancel={() => setTouching(false)}
      >
        {width ? (
          <FlatList
            ref={list}
            data={SLIDES}
            keyExtractor={(s) => s.title}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={onScroll}
            scrollEventThrottle={32}
            getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
            renderItem={({ item }) => (
              <Image
                source={item.photo}
                contentFit="cover"
                accessible={false}
                style={{ width, height }}
              />
            )}
          />
        ) : null}

        {/* Darkens the top of the photo so the wordmark stays legible. */}
        <View className="absolute inset-x-0 top-0 h-40" pointerEvents="none" aria-hidden>
          <Svg width="100%" height="100%" preserveAspectRatio="none">
            <Defs>
              <LinearGradient id="top" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={colors.background} stopOpacity={0.75} />
                <Stop offset="1" stopColor={colors.background} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#top)" />
          </Svg>
        </View>
        <View className="absolute left-6" style={{ top: insets.top + 12 }} pointerEvents="none">
          <Wordmark size="sm" />
        </View>
      </View>

      {/* Dark panel with a curved top that overlaps the photo. */}
      <View
        className="-mt-8 rounded-t-hero bg-background px-6 pt-6"
        style={{ paddingBottom: insets.bottom + 16 }}
      >
        <View className="flex-row gap-2" accessibilityRole="tablist">
          {SLIDES.map((s, i) => (
            <Pressable
              key={s.title}
              accessibilityRole="tab"
              accessibilityLabel={`Slide ${i + 1} of ${SLIDES.length}`}
              accessibilityState={{ selected: i === index }}
              hitSlop={10}
              onPress={() => goTo(i)}
            >
              <View
                className={`h-1 rounded-full ${i === index ? "w-8 bg-accent" : "w-5 bg-track"}`}
              />
            </Pressable>
          ))}
        </View>

        <Animated.View style={{ opacity: fade }} className="mt-5 min-h-44 gap-3">
          <Text variant="display-title" accessibilityRole="header" accessibilityLiveRegion="polite">
            {slide.title}
          </Text>
          <Text tone="secondary">{slide.body}</Text>
        </Animated.View>

        <Button
          title="Get started"
          variant="highlight"
          iconEnd={<Icon name="arrow-right" color="onHighlight" size={18} />}
          onPress={() => router.push({ pathname: "/auth", params: { mode: "signup" } })}
          className="mt-4"
        />
        <Pressable
          accessibilityRole="link"
          accessibilityLabel="I already have an account. Log in"
          hitSlop={8}
          onPress={() => router.push({ pathname: "/auth", params: { mode: "login" } })}
          className="mt-4 flex-row justify-center gap-1 self-center py-1 active:opacity-70"
        >
          <Text variant="body-secondary" tone="secondary">
            I already have an account ·
          </Text>
          <Text variant="link" tone="accent">
            Log in
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
