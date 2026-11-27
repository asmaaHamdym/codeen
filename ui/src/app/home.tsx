/**
 * PLACEHOLDER signed-in screen so the auth flow has somewhere to land.
 * Replace with the real home (listings / recommendations).
 */
import { useState } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/button";
import { Text } from "@/components/text";
import { Wordmark } from "@/components/wordmark";
import { useAuth } from "@/lib/auth";

export default function Home() {
  const { user, logout } = useAuth();
  const [busy, setBusy] = useState(false);
  const insets = useSafeAreaInsets();

  return (
    <View
      className="flex-1 justify-between bg-background px-5"
      style={{ paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }}
    >
      <View className="gap-6">
        <Wordmark size="sm" />
        <View className="gap-1">
          <Text variant="heading-card">Assalamu alaikum, {user?.first_name}</Text>
          <Text tone="secondary">
            Signed in as a {user?.role}. This screen is a placeholder until home is built.
          </Text>
        </View>
      </View>
      <Button
        title="Log out"
        variant="outline"
        loading={busy}
        onPress={async () => {
          setBusy(true);
          try {
            await logout();
          } finally {
            setBusy(false);
          }
        }}
      />
    </View>
  );
}
