/**
 * JS mirror of the color tokens that must be passed as props (ActivityIndicator,
 * icon `color`, navigator options). NativeWind inlines CSS variables at build
 * time, so JS cannot read them.
 *
 * Source of truth is `src/global.css`. Keep these values identical to it, and
 * only add a color here when it is needed outside `className`.
 */
export const colors = {
  background: "#101012",
  surface: "#202023",
  border: "#444149",
  borderSubtle: "#37353C",
  borderStrong: "#A8A7AF",
  fg: "#F4F3F7",
  fgSecondary: "#A8A7AF",
  fgTertiary: "#C7C4CD",
  fgSoft: "#E5E2EB",
  accent: "#B6A2F2",
  onPrimary: "#17161C",
  alert: "#EE929F",
  highlight: "#F9C433",
  onHighlight: "#17161C",
  tileFrom: "#FCFBFF",
  tileTo: "#DDDCE5",
  tileIcon: "#626262",
  avatarFrom: "#DDD3EA",
  avatarTo: "#A388CF",
  avatarBorder: "#C9B8E7",
} as const;

export type ColorToken = keyof typeof colors;
