import "../global.css";

import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import { PlayfairDisplay_700Bold } from "@expo-google-fonts/playfair-display";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";

import { AuthProvider, useAuth } from "@/lib/auth";
import { colors } from "@/theme/colors";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="light" />
      <RootNavigator />
    </AuthProvider>
  );
}

function RootNavigator() {
  const { status } = useAuth();
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    PlayfairDisplay_700Bold, // wordmark only
  });
  // Keep the splash up until fonts load and the stored session is checked.
  const ready = (fontsLoaded || fontError != null) && status !== "loading";

  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);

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
        {/* TEMPORARY onboarding until the designed one lands (prompts/04-onboarding-auth.md). */}
        <Stack.Screen name="index" />
        <Stack.Screen name="auth" />
      </Stack.Protected>

      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="home" />
      </Stack.Protected>

      {/* Dev-only; reachable by URL, never linked. */}
      <Stack.Screen name="style-guide" options={{ headerShown: true, title: "Style guide" }} />
    </Stack>
  );
}
