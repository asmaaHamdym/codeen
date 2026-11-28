import "../global.css";

import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import { Outfit_900Black } from "@expo-google-fonts/outfit";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, type ReactNode } from "react";
import { Platform, View } from "react-native";

import { AuthProvider, useAuth } from "@/lib/auth";
import { colors } from "@/theme/colors";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="light" />
      <WebColumn>
        <RootNavigator />
      </WebColumn>
    </AuthProvider>
  );
}

/** Web only (prompts/13): a centred phone-width column, so wide screens don't stretch the app. */
function WebColumn({ children }: { children: ReactNode }) {
  if (Platform.OS !== "web") return children;
  return (
    <View className="flex-1 items-center bg-background">
      <View className="w-full max-w-app flex-1">{children}</View>
    </View>
  );
}

function RootNavigator() {
  const { status } = useAuth();
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Outfit_900Black, // wordmark only
  });
  // Keep the splash up until fonts load and the stored session is checked.
  const ready = (fontsLoaded || fontError != null) && status !== "loading";

  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);

  // Without this a failed load is silent and Android falls back to the system font.
  useEffect(() => {
    if (fontError) console.warn("Fonts failed to load; using the system font.", fontError);
  }, [fontError]);

  if (!ready) return null;

  const signedIn = status === "signedIn";

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.fg,
        headerTitleStyle: { fontFamily: "Inter_600SemiBold" },
      }}
    >
      <Stack.Protected guard={!signedIn}>
        {/* Landing carousel (prompts/17). */}
        <Stack.Screen name="welcome" />
        <Stack.Screen name="auth" />
      </Stack.Protected>

      {/* Signed out, these redirect to the landing page; without redirectTo the guard picks the
          first unguarded route alphabetically, which is `auth`. */}
      <Stack.Protected guard={signedIn} redirectTo="/welcome">
        <Stack.Screen name="(tabs)" />
        {/* First login; no swipe back, since there's nothing behind it. */}
        <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
        <Stack.Screen name="verify" />
        <Stack.Screen name="lifestyle" />
      </Stack.Protected>

      {/* Dev-only; reachable by URL, never linked. */}
      <Stack.Screen name="style-guide" options={{ headerShown: true, title: "Style guide" }} />
    </Stack>
  );
}
