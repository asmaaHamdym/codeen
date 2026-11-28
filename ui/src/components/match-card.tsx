/**
 * Lifestyle match card (Figma flatmate page 135:5064), used on both listing layouts.
 * Tapping it opens "Why you match": one row per question from the API's `match_breakdown`
 * (designed here, prompts/13-listing-details.md). The app never recalculates the score.
 */
import { useState } from "react";
import { Pressable, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";

import type { MatchBreakdownRow, PreferenceSchema } from "@/lib/api";
import { preferenceTitle } from "@/lib/lifestyle-labels";
import { colors } from "@/theme/colors";

import { Icon } from "./icon";
import { Text } from "./text";

const RING = 76;
const STROKE = 4.5;

export type MatchCardProps = {
  percent: number;
  breakdown: MatchBreakdownRow[];
  /** Schema preferences, for row order and answer labels. */
  preferences: PreferenceSchema[];
};

export function MatchCard({ percent, breakdown, preferences }: MatchCardProps) {
  const [open, setOpen] = useState(false);
  // A failed must-have comes back as 0% with no rows (calculate_match).
  const dealbreaker = percent === 0 && breakdown.length === 0;
  const rows = preferences.flatMap((pref) => {
    const row = breakdown.find((r) => r.key === pref.key);
    return row ? [{ pref, row }] : [];
  });
  const canOpen = rows.length > 0;

  return (
    <View className="overflow-hidden rounded-lg border border-border bg-surface">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${percent}% lifestyle match`}
        accessibilityHint={canOpen ? "Shows why you match" : undefined}
        accessibilityState={{ expanded: canOpen ? open : undefined, disabled: !canOpen }}
        disabled={!canOpen}
        onPress={() => setOpen((o) => !o)}
        className="flex-row items-center gap-3.5 px-4 py-4 active:opacity-80"
      >
        <Ring percent={percent} />
        <View className="flex-1 gap-0.5">
          <Text variant="body-emphasis">{percent}% lifestyle match</Text>
          <Text variant="body-secondary" tone="secondary">
            {dealbreaker
              ? "One of your must-haves doesn't match."
              : "Based on prayer, kitchen, sleep, cleanliness and more."}
          </Text>
        </View>
        {canOpen && (
          <View style={{ transform: [{ rotate: open ? "180deg" : "0deg" }] }}>
            <Icon name="chevron-down" color="fgSecondary" />
          </View>
        )}
      </Pressable>

      {open && (
        <View className="border-t border-border px-4 pb-2">
          <Text variant="label-helper-heading" tone="secondary" accessibilityRole="header" className="pt-3.5 pb-1">
            Why you match
          </Text>
          {rows.map(({ pref, row }, i) => (
            <BreakdownRow key={pref.key} pref={pref} row={row} last={i === rows.length - 1} />
          ))}
        </View>
      )}
    </View>
  );
}

function BreakdownRow({
  pref,
  row,
  last,
}: {
  pref: PreferenceSchema;
  row: MatchBreakdownRow;
  last: boolean;
}) {
  const answer = (v: string | null) =>
    v ? (pref.options.find((o) => o.value === v)?.label ?? v) : "Skipped";
  const verdict =
    row.agreement == null
      ? "Not compared"
      : row.agreement >= 1
        ? "Same"
        : row.agreement > 0
          ? "Close"
          : "Different";

  return (
    <View
      accessible
      className={`flex-row items-center gap-3 py-3 ${last ? "" : "border-b border-border"}`}
    >
      <View className="flex-1 gap-0.5">
        <Text variant="body-secondary">{preferenceTitle(pref)}</Text>
        <Text variant="body-secondary" tone="secondary">
          You: {answer(row.user_a)} · Them: {answer(row.user_b)}
        </Text>
      </View>
      <Text variant="label-chip" tone={verdict === "Same" ? "accent" : "fg"}>
        {verdict}
      </Text>
    </View>
  );
}

/**
 * 76px ring: a track in border-subtle and an arc over `percent` that fades from
 * border-subtle to accent, like Figma's conic gradient. Drawn as short segments, since
 * react-native-svg has no conic gradient.
 */
function Ring({ percent }: { percent: number }) {
  const r = (RING - STROKE) / 2;
  const c = RING / 2;
  const sweep = (Math.max(0, Math.min(100, percent)) / 100) * 360;
  const steps = Math.max(1, Math.ceil(sweep / 6));
  const from = hex(colors.borderSubtle);
  const to = hex(colors.accent);

  const point = (deg: number) => {
    const rad = ((deg - 90) * Math.PI) / 180;
    return `${c + r * Math.cos(rad)} ${c + r * Math.sin(rad)}`;
  };

  return (
    <View aria-hidden className="size-19 items-center justify-center">
      <Svg width={RING} height={RING} style={{ position: "absolute" }}>
        <Circle cx={c} cy={c} r={r} stroke={colors.borderSubtle} strokeWidth={STROKE} fill="none" />
        {Array.from({ length: steps }, (_, i) => {
          const a0 = (sweep * i) / steps;
          // Overlap each segment slightly so no seams show between them.
          const a1 = Math.min(sweep, (sweep * (i + 1)) / steps + 0.6);
          const t = (i + 0.5) / steps;
          return (
            <Path
              key={i}
              d={`M ${point(a0)} A ${r} ${r} 0 0 1 ${point(a1)}`}
              stroke={mix(from, to, t)}
              strokeWidth={STROKE}
              fill="none"
            />
          );
        })}
      </Svg>
      <Text variant="display-match">{percent}%</Text>
    </View>
  );
}

function hex(color: string): [number, number, number] {
  const n = parseInt(color.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mix(a: [number, number, number], b: [number, number, number], t: number): string {
  const [r, g, bl] = a.map((v, i) => Math.round(v + (b[i] - v) * t));
  return `rgb(${r}, ${g}, ${bl})`;
}
