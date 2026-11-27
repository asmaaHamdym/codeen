import type { ReactNode } from "react";
import { View, type ViewProps } from "react-native";

/** Card surfaces from Figma. */
const variants = {
  /** Request card (109:3262): radius 20, padding 14, row gap 7. */
  default: "rounded-lg border border-border p-3.5 gap-1.75",
  /** Listing card (109:3874): radius 16, subtle border, no padding (the photo runs edge to edge). */
  media: "rounded-md border border-border-subtle overflow-hidden",
  /** Profile panels (109:3384 verify card, 109:3658 my ads): radius 16, no border, centered column. */
  panel: "rounded-md px-3 py-4 gap-5 items-center",
} as const;

export type CardProps = Omit<ViewProps, "children"> & {
  children: ReactNode;
  variant?: keyof typeof variants;
  /** Layout only (width, margins, flex). */
  className?: string;
};

export function Card({ children, variant = "default", className, ...props }: CardProps) {
  return (
    <View
      className={`bg-surface ${variants[variant]} ${className ?? ""}`}
      {...props}
    >
      {children}
    </View>
  );
}
