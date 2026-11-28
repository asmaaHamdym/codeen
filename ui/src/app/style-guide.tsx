/**
 * Dev-only style guide for checking the design system against Figma
 * (prompts/03-design-system.md). Not linked from the app; open /style-guide.
 */
import { useState } from "react";
import { ScrollView, View } from "react-native";

import { Button } from "@/components/button";
import { Avatar } from "@/components/avatar";
import { Card } from "@/components/card";
import { Chip } from "@/components/chip";
import { Field } from "@/components/field";
import { PhotoGrid } from "@/components/photo-grid";
import { SegmentedControl } from "@/components/segmented-control";
import { Select } from "@/components/select";
import { Textarea } from "@/components/textarea";
import { Toast } from "@/components/toast";
import { Icon, type IconName } from "@/components/icon";
import { Input } from "@/components/input";
import { IconButton } from "@/components/icon-button";
import { Text, type TextVariant } from "@/components/text";
import { VerifyShield } from "@/components/verify-shield";
import { Wordmark } from "@/components/wordmark";
import type { Photo } from "@/lib/api";

const textVariants: TextVariant[] = [
  "heading-profile",
  "heading-listing",
  "display-price",
  "heading-card",
  "display-match",
  "label-stat",
  "heading-section",
  "label-strong",
  "body-emphasis",
  "body",
  "label-button",
  "label-chip",
  "label",
  "label-match",
  "link",
  "label-helper",
  "body-secondary",
  "label-helper-heading",
  "label-counter-strong",
  "label-counter",
  "label-badge",
  "display-title",
  "display-initial",
  "display-name",
  "label-meta",
  "label-action",
  "label-tab",
];

// Literal class strings so Tailwind generates them.
const swatches = [
  ["background", "bg-background"],
  ["surface", "bg-surface"],
  ["surface-raised", "bg-surface-raised"],
  ["surface-inset", "bg-surface-inset"],
  ["border", "bg-border"],
  ["border-subtle", "bg-border-subtle"],
  ["border-strong", "bg-border-strong"],
  ["fg", "bg-fg"],
  ["fg-secondary", "bg-fg-secondary"],
  ["fg-tertiary", "bg-fg-tertiary"],
  ["fg-soft", "bg-fg-soft"],
  ["fg-badge", "bg-fg-badge"],
  ["accent", "bg-accent"],
  ["primary", "bg-primary"],
  ["on-primary", "bg-on-primary"],
  ["verified", "bg-verified"],
  ["verified-muted", "bg-verified-muted"],
  ["alert", "bg-alert"],
  ["surface-accent", "bg-surface-accent"],
  ["avatar-from", "bg-avatar-from"],
  ["avatar-to", "bg-avatar-to"],
  ["avatar-border", "bg-avatar-border"],
  ["on-avatar", "bg-on-avatar"],
] as const;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="gap-3">
      <Text variant="heading-card">{title}</Text>
      {children}
    </View>
  );
}

// Live field: tap it to see the focused state.
function InputDemo() {
  const [name, setName] = useState("");
  return (
    <Input label="Full name" placeholder="Full name" value={name} onChangeText={setName} />
  );
}

const iconNames: IconName[] = [
  "back",
  "chevron-down",
  "copy",
  "heart",
  "link",
  "location",
  "search",
  "mail",
  "user",
  "plus",
];

export default function StyleGuide() {
  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="px-5 py-6 gap-8"
    >
      <Section title="Wordmark">
        <Wordmark />
        <Wordmark size="sm" />
      </Section>

      <Section title="Typography">
        {textVariants.map((variant) => (
          <View key={variant} className="gap-1">
            <Text variant="label-counter" tone="secondary">
              {variant}
            </Text>
            <Text variant={variant}>Zainab H., 24 · £780</Text>
          </View>
        ))}
      </Section>

      <Section title="Colors">
        <View className="flex-row flex-wrap gap-3">
          {swatches.map(([name, bg]) => (
            <View key={name} className="w-24 gap-1">
              <View className={`h-12 rounded-sm border border-border-subtle ${bg}`} />
              <Text variant="label-counter" tone="secondary">
                {name}
              </Text>
            </View>
          ))}
        </View>
      </Section>

      <Section title="Buttons">
        <Button title="Button" />
        <Button
          title="Button"
          variant="secondary"
          icon={<Icon name="link" color="background" />}
        />
        <View className="flex-row flex-wrap items-center gap-2.5">
          <Button title="Button" size="md" />
          <Button
            title="Button"
            variant="secondary"
            size="md"
            icon={<Icon name="link" color="background" />}
          />
          <Button
            title="Button"
            variant="outline"
            size="sm"
            icon={<Icon name="copy" />}
          />
          <Button title="Button" size="sm" disabled />
          <Button title="Loading" size="md" loading />
        </View>
        <View className="flex-row items-center gap-2.5">
          <Button title="Reset" variant="ghost" />
          <Button title="Show 5 users" className="flex-1" />
        </View>
      </Section>

      <Section title="Inputs">
        <InputDemo />
        <Input label="Full name" placeholder="Full name" value="Zainab Hassan" />
        <Input
          label="Full name"
          placeholder="Full name"
          value="Zainab"
          error="Please enter your full name."
        />
        <Input label="Full name" placeholder="Full name" disabled />
      </Section>

      <Section title="Icon buttons">
        <View className="flex-row gap-12">
          <IconButton accessibilityLabel="Back">
            <Icon name="back" />
          </IconButton>
          <IconButton accessibilityLabel="Save">
            <Icon name="heart" />
          </IconButton>
          <IconButton accessibilityLabel="Search" variant="strong">
            <Icon name="search" size={18} strokeWidth={1.5} />
          </IconButton>
        </View>
      </Section>

      <Section title="Icons">
        <View className="flex-row flex-wrap gap-4">
          {iconNames.map((name) => (
            <View key={name} className="w-14 items-center gap-1">
              <Icon name={name} />
              <Text variant="label-counter" tone="secondary">
                {name}
              </Text>
            </View>
          ))}
        </View>
        <View className="flex-row gap-4">
          <Icon name="search" color="fg" />
          <Icon name="heart" size={23} strokeWidth={1} color="fgSecondary" />
          <Icon name="mail" color="fgSecondary" />
          <Icon name="user" color="fgSecondary" />
          <Icon name="plus" color="fgSecondary" />
        </View>
      </Section>

      <Section title="Card">
        <Card>
          <View className="flex-row gap-3">
            <View className="size-18 rounded-sm bg-accent" />
            <View className="flex-1 gap-0.5">
              <Text variant="label-stat">Iman T., 27</Text>
              <Text variant="label-counter" tone="secondary">
                London E17
              </Text>
              <View className="flex-row items-center justify-between">
                <Text variant="label-helper-heading">£650 /mo</Text>
                <Text variant="label-match" tone="accent">
                  85% match
                </Text>
              </View>
            </View>
          </View>
          <View>
            <Text variant="label-counter-strong">Student · Looking for one room</Text>
            <Text variant="label-counter" tone="secondary">
              Available from 15 Dec
            </Text>
          </View>
          <View className="h-px bg-border" />
          <View className="flex-row items-center justify-between">
            <Text variant="label-counter-strong">Your request is pending</Text>
            <Button title="Check it" variant="outline" size="sm" />
          </View>
        </Card>
      </Section>

      <Section title="Panel card">
        <Card variant="panel">
          <View className="items-center gap-3">
            <VerifyShield />
            <View className="items-center gap-1">
              <Text variant="heading-section">Verify your identity</Text>
              <Text variant="body-secondary" tone="tertiary">
                ID + selfie. Takes about 2 minutes.
              </Text>
            </View>
          </View>
          <Button title="Start verification" className="self-stretch" />
        </Card>
      </Section>

      <Section title="Avatar and chips">
        <Avatar name="Layla" />
        <View className="flex-row flex-wrap gap-2.5">
          <Chip label="🕌 Five daily prayers" />
          <Chip label="🌙 Early bird" />
          <Chip label="Spotless" />
        </View>
      </Section>

      <PostAdSamples />
    </ScrollView>
  );
}

/** Post ad form components (prompts/10-post-ad.md), each in its states. */
function PostAdSamples() {
  const [type, setType] = useState<"seek" | "room">("seek");
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [city, setCity] = useState<string | null>("London");
  const [picked, setPicked] = useState(["double"]);
  const [toast, setToast] = useState(true);
  const toggle = (v: string) =>
    setPicked((p) => (p.includes(v) ? p.filter((x) => x !== v) : [...p, v]));

  return (
    <Section title="Post ad">
      <SegmentedControl
        options={[
          { value: "seek", label: "Looking for a room" },
          { value: "room", label: "Room ad" },
        ]}
        value={type}
        onChange={setType}
      />
      <Field label="Photos">
        <PhotoGrid photos={photos} onChange={setPhotos} />
      </Field>
      <Field label="Photos (error)" error="Add at least one photo of the room.">
        <PhotoGrid photos={[]} onChange={() => {}} invalid />
      </Field>
      <Field label="Ad title">
        <Textarea label="Ad title" placeholder="Quiet professional seeking a double room" />
      </Field>
      <Field label="Ad title (error)">
        <Textarea label="Ad title" placeholder="Give your ad a title" error="Give your ad a title." />
      </Field>
      <Field label="City">
        <Select
          label="City"
          placeholder="City"
          options={["London", "Leeds", "Glasgow"].map((c) => ({ value: c, label: c }))}
          value={city}
          onChange={setCity}
        />
      </Field>
      <Field label="Country (with flag)">
        <Select
          label="Country"
          placeholder="Country"
          options={[{ value: "UK", label: "United Kingdom", leading: "🇬🇧" }]}
          value="UK"
          onChange={() => {}}
        />
      </Field>
      <Field label="Day (empty, error)">
        <Select
          label="Day"
          placeholder="Day"
          options={[{ value: "1", label: "1" }]}
          onChange={() => {}}
          error="Pick a day, month and year."
        />
      </Field>
      <Field label="Room type" hint="Choose everything that describes you." helper="Helper line.">
        <View className="flex-row flex-wrap gap-1.5">
          {["one", "double", "studio"].map((v) => (
            <Chip key={v} label={v} selected={picked.includes(v)} onPress={() => toggle(v)} />
          ))}
          <Chip label="SW10" onRemove={() => {}} />
        </View>
      </Field>
      {toast ? (
        <Toast message="Ad posted" onHide={() => setToast(false)} duration={60_000} />
      ) : null}
    </Section>
  );
}
