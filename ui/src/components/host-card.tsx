/**
 * "About the host" card on a room listing (Figma "host card" 129:4350): initial circle,
 * name + age with the Verified ID pill, "Professional · Host", the bio, then Languages and
 * Lifestyle chips. prompts/13-listing-details.md.
 */
import { Image } from "expo-image";
import { View } from "react-native";

import { Chip } from "./chip";
import { Text } from "./text";
import { VerifiedPill } from "./verified-pill";

export type HostCardProps = {
  name: string;
  /** Profile photo; the initial shows without one. */
  avatar: string | null;
  verified: boolean;
  /** "Professional · Host" */
  subtitle: string;
  bio: string;
  languages: string[];
  lifestyle: string[];
};

export function HostCard({ name, avatar, verified, subtitle, bio, languages, lifestyle }: HostCardProps) {
  return (
    <View className="gap-2.5 rounded-lg border border-border bg-surface px-4 pb-4 pt-4.5">
      <View className="flex-row items-center gap-3">
        <View aria-hidden className="size-14 items-center justify-center overflow-hidden rounded-full bg-surface-accent">
          {avatar ? (
            <Image source={{ uri: avatar }} style={{ width: 56, height: 56 }} contentFit="cover" />
          ) : (
            <Text variant="display-initial-sm" tone="accent">
              {name.trim().charAt(0).toUpperCase()}
            </Text>
          )}
        </View>
        <View className="flex-1 gap-1">
          <View className="flex-row flex-wrap items-center gap-3">
            <Text variant="label-strong">{name}</Text>
            {verified && <VerifiedPill />}
          </View>
          <Text variant="body-secondary" tone="secondary">
            {subtitle}
          </Text>
        </View>
      </View>
      {bio ? (
        <Text variant="body" tone="secondary">
          {bio}
        </Text>
      ) : null}
      <ChipGroup title="Languages" labels={languages} />
      <ChipGroup title="Lifestyle" labels={lifestyle} />
    </View>
  );
}

function ChipGroup({ title, labels }: { title: string; labels: string[] }) {
  if (labels.length === 0) return null;
  return (
    <>
      <Text variant="label-helper-heading" tone="secondary" accessibilityRole="header">
        {title}
      </Text>
      <View className="flex-row flex-wrap gap-2.5">
        {labels.map((l) => (
          <Chip key={l} label={l} />
        ))}
      </View>
    </>
  );
}
