/**
 * Sign up / Log in (one screen; the segmented control switches mode).
 * Design: auth frames attached in chat; sizes estimated from screenshots.
 * Error states aren't in Figma and are designed here (prompts/04-onboarding-auth.md).
 */
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useRef, useState, type ComponentRef } from "react";
import { KeyboardAvoidingView, Pressable, ScrollView, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/button";
import { FormAlert } from "@/components/form-alert";
import { GoogleButton, isGoogleAvailable } from "@/components/google-button";
import { Icon } from "@/components/icon";
import { Input } from "@/components/input";
import { RoleCard } from "@/components/role-card";
import { SegmentedControl } from "@/components/segmented-control";
import { Text } from "@/components/text";
import { ApiError, isNoAccountError, type Role } from "@/lib/api";
import { useAuth } from "@/lib/auth";

const sisters = require("@/assets/illustrations/sisters.svg");

type Mode = "signup" | "login";
type Field = "name" | "email" | "password";
type FieldErrors = Partial<Record<Field, string>>;

const modes = [
  { value: "signup", label: "Sign up" },
  { value: "login", label: "Log in" },
] as const;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 8; // UserRegistrationSerializer min_length

const messages = {
  name: "Please enter your full name.",
  email: "Please enter a valid email.",
  emailRequired: "Please enter your email.",
  passwordShort: `Use at least ${MIN_PASSWORD} characters.`,
  passwordRequired: "Please enter your password.",
  emailTaken: "An account with this email already exists.",
  badLogin: "That email and password don't match. Try again.",
  network: "Can't reach CoDeen right now. Check your connection and try again.",
  server: "Something went wrong on our side. Please try again.",
  googleNoAccount: "No account yet. Pick Seeker or Host, then continue with Google.",
  googleUnavailable: "Google sign-in isn't available right now. Try again or use your email.",
} as const;

/** Server field names → the fields on this screen. */
const serverFields: Record<string, Field> = {
  first_name: "name",
  last_name: "name",
  email: "email",
  password: "password",
  password_confirm: "password",
};

function splitName(full: string) {
  const [first, ...rest] = full.trim().split(/\s+/);
  return { first_name: first ?? "", last_name: rest.join(" ") };
}

export default function AuthScreen() {
  const params = useLocalSearchParams<{ mode?: string }>();
  const [mode, setMode] = useState<Mode>(params.mode === "login" ? "login" : "signup");
  const [role, setRole] = useState<Role>("seeker");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string>();
  const [emailTaken, setEmailTaken] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const { login, register, loginWithGoogle } = useAuth();
  const insets = useSafeAreaInsets();
  const nameRef = useRef<ComponentRef<typeof TextInput>>(null);
  const emailRef = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const refs = { name: nameRef, email: emailRef, password: passwordRef };

  const isSignup = mode === "signup";

  const clearErrors = () => {
    setErrors({});
    setFormError(undefined);
    setEmailTaken(false);
  };

  const switchMode = (next: Mode) => {
    if (next === mode) return;
    setMode(next);
    router.setParams({ mode: next });
    clearErrors();
  };

  /** Editing a field clears that field's error (and the banner, which is now stale). */
  const edit = (field: Field, setter: (v: string) => void) => (value: string) => {
    setter(value);
    if (errors[field]) setErrors((e) => ({ ...e, [field]: undefined }));
    if (field === "email") setEmailTaken(false);
    setFormError(undefined);
  };

  const showErrors = (next: FieldErrors) => {
    setErrors(next);
    const first = (["name", "email", "password"] as const).find((f) => next[f]);
    if (first) refs[first].current?.focus();
  };

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};
    if (isSignup) {
      if (!name.trim()) next.name = messages.name;
      if (!EMAIL_RE.test(email.trim())) next.email = messages.email;
      if (password.length < MIN_PASSWORD) next.password = messages.passwordShort;
    } else {
      if (!email.trim()) next.email = messages.emailRequired;
      if (!password) next.password = messages.passwordRequired;
    }
    return next;
  };

  const handleError = (err: unknown) => {
    if (!(err instanceof ApiError) || err.kind === "network") {
      setFormError(messages.network);
      return;
    }
    if (err.status >= 500) {
      setFormError(messages.server);
      return;
    }
    if (!isSignup && err.status === 401) {
      setFormError(messages.badLogin);
      return;
    }

    const next: FieldErrors = {};
    for (const [key, msg] of Object.entries(err.fieldErrors)) {
      const field = serverFields[key];
      if (field && !next[field]) next[field] = msg;
    }
    if (isSignup && err.fieldErrors.email?.toLowerCase().includes("already exists")) {
      next.email = messages.emailTaken;
      setEmailTaken(true);
    }
    // Field errors we can't place (role, unknown keys) still need to be seen.
    const placed = Object.keys(next).length > 0;
    if (!placed) setFormError(err.detail ?? Object.values(err.fieldErrors)[0] ?? messages.server);
    else if (err.detail) setFormError(err.detail);
    showErrors(next);
  };

  /** Google hands back an ID token; on Sign up it carries the chosen role (prompts/17). */
  const continueWithGoogle = async (idToken: string) => {
    clearErrors();
    try {
      await loginWithGoogle(idToken, isSignup ? role : undefined);
    } catch (err) {
      if (isNoAccountError(err)) {
        switchMode("signup");
        setFormError(messages.googleNoAccount);
      } else {
        handleError(err);
      }
    }
  };

  const submit = async () => {
    if (submitting) return;
    clearErrors();
    const invalid = validate();
    if (Object.keys(invalid).length) {
      showErrors(invalid);
      return;
    }

    setSubmitting(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      if (isSignup) {
        await register({ ...splitName(name), email: cleanEmail, role, password });
      } else {
        await login(cleanEmail, password);
      }
      // The Stack.Protected guard in _layout swaps to the tabs once signed in.
    } catch (err) {
      handleError(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-background"
      // Android too: with edge-to-edge (SDK 58) the window no longer resizes for the keyboard.
      behavior="padding"
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="grow px-5"
        contentContainerStyle={{ paddingTop: insets.top + 24, paddingBottom: insets.bottom + 16 }}
      >
        <View className="items-center">
          <Image
            source={sisters}
            contentFit="contain"
            accessible={false}
            style={{ width: "100%", maxWidth: 336, aspectRatio: 336 / 180 }}
          />
          <Text variant="heading-listing" accessibilityRole="header" className="mt-2 text-center">
            Assalamu alaikum, sister
          </Text>
          <Text tone="secondary" className="mt-2 text-center">
            A women-only community to find sisters to share a home with.
          </Text>
          <View className="mt-6 flex-row flex-wrap justify-center gap-4">
            <Text variant="label-counter" tone="secondary">🌸 Women only</Text>
            <Text variant="label-counter" tone="secondary">🪪 Verified ID</Text>
            <Text variant="label-counter" tone="secondary">🕌 Faith-first</Text>
          </View>
        </View>

        <SegmentedControl options={modes} value={mode} onChange={switchMode} className="mt-4" />

        {isSignup ? (
          <View accessibilityRole="radiogroup" className="mt-4 flex-row gap-3">
            {/* Placeholder glyphs until the Figma role icons are exported (prompts/04). */}
            <RoleCard
              className="flex-1"
              title="Seeker"
              description="I'm looking for a room"
              icon={<Icon name="search" color="accent" size={24} strokeWidth={1.75} />}
              selected={role === "seeker"}
              onPress={() => setRole("seeker")}
            />
            <RoleCard
              className="flex-1"
              title="Host"
              description="I have a room to share"
              icon={<Icon name="location" color="accent" size={24} strokeWidth={1.75} />}
              selected={role === "host"}
              onPress={() => setRole("host")}
            />
          </View>
        ) : null}

        <View className="mt-4 gap-3">
          {isSignup ? (
            <Input
              ref={nameRef}
              label="Full name"
              placeholder="Full name"
              value={name}
              onChangeText={edit("name", setName)}
              error={errors.name}
              autoComplete="name"
              textContentType="name"
              autoCapitalize="words"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => emailRef.current?.focus()}
            />
          ) : null}
          <View className="gap-1.5">
            <Input
              ref={emailRef}
              label="Email"
              placeholder="youremail@email.com"
              value={email}
              onChangeText={edit("email", setEmail)}
              error={errors.email}
              autoComplete="email"
              textContentType={isSignup ? "username" : "emailAddress"}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => passwordRef.current?.focus()}
            />
            {emailTaken ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => switchMode("login")}
                hitSlop={8}
                className="self-start active:opacity-70"
              >
                <Text variant="link" tone="accent">
                  Log in instead
                </Text>
              </Pressable>
            ) : null}
          </View>
          <Input
            ref={passwordRef}
            label="Password"
            placeholder="Password"
            value={password}
            onChangeText={edit("password", setPassword)}
            error={errors.password}
            secureTextEntry
            autoComplete={isSignup ? "new-password" : "current-password"}
            textContentType={isSignup ? "newPassword" : "password"}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="go"
            onSubmitEditing={submit}
          />
        </View>

        {formError ? <FormAlert message={formError} className="mt-4" /> : null}

        <Button
          title={isSignup ? "Create account" : "Log in"}
          loading={submitting}
          onPress={submit}
          className="mt-4"
        />

        {isGoogleAvailable ? (
          <>
            <View className="mt-4 flex-row items-center gap-3" aria-hidden>
              <View className="h-px flex-1 bg-border" />
              <Text variant="label-counter" tone="secondary">
                or
              </Text>
              <View className="h-px flex-1 bg-border" />
            </View>
            <GoogleButton
              className="mt-4"
              onIdToken={continueWithGoogle}
              onError={() => setFormError(messages.googleUnavailable)}
            />
          </>
        ) : null}

        {isSignup ? (
          <Text variant="label-counter" tone="secondary" className="mt-auto pt-6 text-center">
            Continuing as a {role}. You can verify your ID after sign-up.
          </Text>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
