import { Text as RNText, type TextProps as RNTextProps } from "react-native";

/** Figma "Typography/*" text styles. Family + size/line height/tracking tokens from global.css. */
const variants = {
  "heading-profile": "font-inter-bold text-heading-profile",
  "heading-listing": "font-inter-bold text-heading-listing",
  "display-price": "font-inter-bold text-display-price",
  "heading-card": "font-inter-bold text-heading-card",
  "display-match": "font-inter-bold text-display-match",
  "label-stat": "font-inter-bold text-label-stat",
  "heading-section": "font-inter-semibold text-heading-section",
  "label-strong": "font-inter-bold text-label-strong",
  "body-emphasis": "font-inter-medium text-body-emphasis",
  body: "font-inter text-body",
  "label-button": "font-inter-semibold text-label-button",
  "label-chip": "font-inter-medium text-label-chip",
  label: "font-inter-semibold text-label",
  "label-match": "font-inter-bold text-label-match",
  link: "font-inter-bold text-link",
  "label-helper": "font-inter-medium text-label-helper",
  "body-secondary": "font-inter text-body-secondary",
  "label-helper-heading": "font-inter-semibold text-label-helper-heading",
  "label-counter-strong": "font-inter-bold text-label-counter-strong",
  "label-counter": "font-inter text-label-counter",
  "label-badge": "font-inter-bold text-label-badge",
  "display-title": "font-inter-bold text-display-title",
  "display-initial": "font-inter-bold text-display-initial",
  "display-name": "font-inter-bold text-display-name",
  "label-meta": "font-inter text-label-meta",
  "label-action": "font-inter-semibold text-label-action",
  "label-tab": "font-inter-semibold text-label-tab",
  "label-count": "font-inter-bold text-label-count",
  "input-search": "font-inter text-input-search",
  "label-eyebrow": "font-inter-medium text-label-eyebrow",
  /** Onboarding question eyebrow "YOUR HABITS · OPTIONAL" (163:9074): 12 semibold / 17. */
  "label-overline": "font-inter-semibold text-label-eyebrow",
  "body-lead": "font-inter text-body-lead",
  "heading-tile": "font-inter-bold text-heading-tile",
  /** Listing details: host card initial and the photo counter "1 / 2" (135:5057, 12 semibold). */
  "display-initial-sm": "font-inter-bold text-display-initial-sm",
  "label-pager": "font-inter-semibold text-label-counter",
} as const;

/** Text colors. A prop rather than className so the default color never fights an override. */
const tones = {
  fg: "text-fg",
  secondary: "text-fg-secondary",
  tertiary: "text-fg-tertiary",
  soft: "text-fg-soft",
  badge: "text-fg-badge",
  accent: "text-accent",
  verified: "text-verified",
  "verified-muted": "text-verified-muted",
  alert: "text-alert",
  "on-primary": "text-on-primary",
  "on-highlight": "text-on-highlight",
  /** Label on the grey `inactive` button (Figma #444149 on #A8A7AF, a disabled control). */
  "on-inactive": "text-border",
  white: "text-white",
  "on-avatar": "text-on-avatar",
  "on-tile-muted": "text-on-tile-muted",
  "on-tile-soft": "text-on-tile-soft",
} as const;

export type TextVariant = keyof typeof variants;
export type TextTone = keyof typeof tones;

export type TextProps = RNTextProps & {
  variant?: TextVariant;
  tone?: TextTone;
  /** Layout only (margins, flex, alignment). Use `variant` and `tone` for type and color. */
  className?: string;
};

export function Text({ variant = "body", tone = "fg", className, ...props }: TextProps) {
  return (
    <RNText
      className={`${variants[variant]} ${tones[tone]} ${className ?? ""}`}
      {...props}
    />
  );
}
