/**
 * "Contact & Connect" (Figma 137:6489, on the listing at 137:6828): the other person's email and
 * phone once a contact request is accepted (prompts/14), each with Copy, plus an optional
 * "Copy your profile link". Radius 20, padding 16, gap 16, subtle border.
 */
import { View } from "react-native";

import type { Contact } from "@/lib/api";
import { copyText } from "@/lib/clipboard";

import { Button } from "./button";
import { Icon, type IconName } from "./icon";
import { Text } from "./text";

const DEFAULT_INTRO =
  "Your potential roommate has shared their contact info with you. Reach out and remember to include your profile link in your message.";

export type ContactConnectProps = {
  contact: Contact;
  /** Shown as "Copy your profile link"; hidden when null. */
  profileLink?: string | null;
  intro?: string;
  /** Called with "Copied" or "Couldn't copy" so the screen can show its Toast. */
  onCopied: (message: string) => void;
  /** Layout only. */
  className?: string;
};

export function ContactConnect({
  contact,
  profileLink,
  intro = DEFAULT_INTRO,
  onCopied,
  className,
}: ContactConnectProps) {
  const copy = async (text: string) => onCopied((await copyText(text)) ? "Copied" : "Couldn't copy");
  const rows: { icon: IconName; label: string; value: string }[] = [
    ...(contact.phone_number ? [{ icon: "phone" as const, label: "Phone number", value: contact.phone_number }] : []),
    { icon: "mail-sm", label: "Email address", value: contact.email },
  ];

  return (
    <View className={`gap-4 rounded-lg border border-border-subtle bg-surface p-4 ${className ?? ""}`}>
      <View className="gap-1.5">
        <Text variant="label-stat" accessibilityRole="header">
          Contact & Connect
        </Text>
        <Text variant="body-secondary" tone="secondary">
          {intro}
        </Text>
      </View>

      {rows.map((row, i) => (
        <View key={row.label} className="gap-4">
          {i > 0 && <View className="h-px bg-border-muted" />}
          <View className="gap-2">
            <View className="flex-row items-center gap-2">
              <Icon name={row.icon} color="accent" />
              <Text variant="label" className="flex-1">
                {row.label}
              </Text>
            </View>
            <View className="flex-row items-center justify-between gap-3">
              <Text variant="body-secondary" selectable className="flex-1" numberOfLines={1}>
                {row.value}
              </Text>
              <Button
                title="Copy"
                variant="outline"
                size="sm"
                icon={<Icon name="copy" />}
                onPress={() => copy(row.value)}
              />
            </View>
          </View>
        </View>
      ))}

      {profileLink ? (
        <Button
          title="Copy your profile link"
          variant="secondary"
          icon={<Icon name="link" color="onPrimary" />}
          onPress={() => copy(profileLink)}
        />
      ) : null}
    </View>
  );
}
