/**
 * Profile tab (Figma 4:1960, prompts/05-seeker-profile.md). States the designer didn't draw
 * (pending / verified / rejected, has-ads, empty lifestyle, loading, error) follow the
 * "Missing variations" rule in AGENTS.md.
 */
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState, type ReactNode } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AvatarEditor } from "@/components/avatar-editor";
import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { Chip } from "@/components/chip";
import { Field } from "@/components/field";
import { Input } from "@/components/input";
import { Loadable } from "@/components/loadable";
import { TAB_BAR_CLEARANCE } from "@/components/tab-bar";
import { Text, type TextTone } from "@/components/text";
import { Toast, type ToastTone } from "@/components/toast";
import { VerifyShield } from "@/components/verify-shield";
import * as api from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { lifestyleChips } from "@/lib/lifestyle-labels";
import { formatPrice } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import { colors } from "@/theme/colors";

const statusLine: Record<api.VerificationStatus, { text: string; tone: TextTone }> = {
  unverified: { text: "Not verified yet", tone: "accent" }, // Figma
  rejected: { text: "Verification not approved", tone: "alert" },
  pending: { text: "Verification pending", tone: "secondary" },
  verified: { text: "Verified", tone: "verified" },
};

const roleLabel: Record<api.Role, string> = { seeker: "Seeker", host: "Host" };

export default function Profile() {
  const { user, logout, updateUser, setAvatar } = useAuth();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);
  // Set by the Post ad tab after a successful post (prompts/10-post-ad.md).
  const { posted } = useLocalSearchParams<{ posted?: string }>();
  const hideToast = useCallback(() => router.setParams({ posted: undefined }), [router]);

  // Contact details (prompts/14): only shared through accepted contact requests.
  const [phone, setPhone] = useState(user?.phone_number ?? "");
  const [phoneError, setPhoneError] = useState<string>();
  const [savingPhone, setSavingPhone] = useState(false);
  const [toast, setToast] = useState<{ message: string; tone: ToastTone } | null>(null);
  const hideToastMessage = useCallback(() => setToast(null), []);

  // Profile photo (prompts/16): saved as soon as it's picked or removed.
  const [savingAvatar, setSavingAvatar] = useState(false);
  const saveAvatar = async (photo: api.Photo | null) => {
    setSavingAvatar(true);
    try {
      await setAvatar(photo);
      setToast({ message: photo ? "Photo updated" : "Photo removed", tone: "success" });
    } catch {
      setToast({ message: "Couldn't update your photo. Try again.", tone: "error" });
    } finally {
      setSavingAvatar(false);
    }
  };
  const savePhone = async () => {
    setSavingPhone(true);
    setPhoneError(undefined);
    try {
      await updateUser({ phone_number: phone.trim() });
      setPhone(phone.trim());
      setToast({ message: "Phone number saved", tone: "success" });
    } catch (err) {
      if (err instanceof api.ApiError && err.fieldErrors.phone_number) {
        setPhoneError(err.fieldErrors.phone_number);
      } else {
        setToast({ message: "Couldn't save. Try again.", tone: "error" });
      }
    } finally {
      setSavingPhone(false);
    }
  };

  const ads = useApi(api.getMyAds);
  const lifestyle = useApi(async () => {
    const [schema, answers] = await Promise.all([api.getSchema(), api.getLifestyle()]);
    return lifestyleChips(schema.preferences, answers);
  });

  const openQuestionnaire = () =>
    router.push({ pathname: "/lifestyle/[step]", params: { step: "1", from: "profile" } });

  if (!user) return null;
  const status = statusLine[user.verification_status];
  const canVerify = user.verification_status === "unverified" || user.verification_status === "rejected";
  const rejected = user.verification_status === "rejected";

  return (
    <KeyboardAvoidingView behavior="padding" className="flex-1 bg-background">
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="px-4 gap-6"
      contentContainerStyle={{
        paddingTop: insets.top + 36,
        paddingBottom: insets.bottom + TAB_BAR_CLEARANCE + 24,
      }}
    >
      {/* Header (109:3520) */}
      <View className="flex-row items-center gap-6">
        <AvatarEditor
          name={user.first_name}
          uri={api.mediaUrl(user.avatar)}
          busy={savingAvatar}
          onChange={saveAvatar}
          onRemove={() => saveAvatar(null)}
          onDenied={() =>
            setToast({ message: "Allow camera access in Settings to take a photo.", tone: "info" })
          }
        />
        <View className="flex-1 gap-2">
          <Text variant="display-name" accessibilityRole="header" numberOfLines={1}>
            {user.first_name}
          </Text>
          <View className="gap-1">
            <Text variant="label-meta" tone="secondary">
              {roleLabel[user.role]}
            </Text>
            <Text variant="label-counter-strong" tone={status.tone}>
              {status.text}
            </Text>
          </View>
        </View>
      </View>

      {/* Sections (109:3652) */}
      <View className="gap-4">
        {canVerify && (
          <Section title="Increase trust with tenants">
            <Card variant="panel">
              <View className="w-full max-w-67.5 items-center gap-3">
                <VerifyShield />
                <View className="items-center gap-1">
                  <Text variant="heading-section" className="text-center">
                    Verify your identity
                  </Text>
                  <Text variant="body-secondary" tone="tertiary" className="text-center">
                    {rejected
                      ? "Your last attempt wasn't approved. Please try again."
                      : "ID + selfie. Takes about 2 minutes."}
                  </Text>
                </View>
              </View>
              <Button
                title={rejected ? "Try again" : "Start verification"}
                className="self-stretch"
                onPress={() => router.push("/verify/document")}
              />
            </Card>
          </Section>
        )}

        <Section title="My ads">
          <Loadable state={ads} errorMessage="Couldn't load your ads.">
            {(list) =>
              list.length === 0 ? (
                <Card variant="panel">
                  <View className="items-center gap-1">
                    <Text variant="heading-section">No ads yet</Text>
                    <Text variant="body-secondary" tone="tertiary">
                      You haven’t posted an ad yet.
                    </Text>
                  </View>
                  <Button
                    title="Post an ad"
                    className="self-stretch"
                    onPress={() => router.navigate("/post-ad")}
                  />
                </Card>
              ) : (
                <View className="gap-3">
                  {list.map((ad) => (
                    <Card key={ad.id}>
                      <Text variant="heading-section" numberOfLines={1}>
                        {ad.title}
                      </Text>
                      <Text variant="body-secondary" tone="tertiary">
                        {[ad.city, formatPrice(ad), ad.is_active ? null : "Paused"]
                          .filter(Boolean)
                          .join(" · ")}
                      </Text>
                    </Card>
                  ))}
                </View>
              )
            }
          </Loadable>
        </Section>

        <Section
          title="My lifestyle"
          action={
            // Edit (Figma 1:91) appears once there's something to edit.
            lifestyle.data && lifestyle.data.length > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Edit my lifestyle"
                hitSlop={8}
                onPress={openQuestionnaire}
                className="active:opacity-70"
              >
                <Text variant="label" tone="accent">
                  Edit
                </Text>
              </Pressable>
            ) : null
          }
        >
          <Loadable state={lifestyle} errorMessage="Couldn't load your lifestyle answers.">
            {(chips) =>
              chips.length === 0 ? (
                <View className="gap-3">
                  <Text variant="body-secondary" tone="tertiary">
                    You haven’t answered the lifestyle questions yet.
                  </Text>
                  <Button title="Answer the questions" onPress={openQuestionnaire} />
                </View>
              ) : (
                <View className="flex-row flex-wrap gap-2.5">
                  {chips.map((chip) => (
                    <Chip key={chip.key} label={chip.label} />
                  ))}
                </View>
              )
            }
          </Loadable>
        </Section>

        {/* Contact details (designed here, prompts/14) */}
        <Section
          title="Contact details"
          action={
            <Pressable
              accessibilityRole="link"
              hitSlop={8}
              onPress={() => router.push({ pathname: "/user/[id]", params: { id: String(user.id) } })}
              className="active:opacity-70"
            >
              <Text variant="label" tone="accent">
                View public profile
              </Text>
            </Pressable>
          }
        >
          <Text variant="body-secondary" tone="tertiary">
            Only shared with people whose contact request you accept, or who accept yours.
          </Text>
          <Field label="Email">
            <Text variant="body" tone="secondary" selectable>
              {user.email}
            </Text>
          </Field>
          <Field label="Phone number">
            <Input
              label="Phone number"
              value={phone}
              onChangeText={(v) => {
                setPhone(v);
                setPhoneError(undefined);
              }}
              placeholder="+44 7700 900123"
              keyboardType="phone-pad"
              autoComplete="tel"
              textContentType="telephoneNumber"
              error={phoneError}
              onSubmitEditing={savePhone}
            />
          </Field>
          <Button
            title="Save"
            size="md"
            variant="outline"
            className="self-start"
            loading={savingPhone}
            disabled={phone.trim() === (user.phone_number ?? "")}
            onPress={savePhone}
          />
        </Section>
      </View>

      {/* Log out (4:2005) */}
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ busy: loggingOut }}
        disabled={loggingOut}
        hitSlop={12}
        className="mt-2 items-center self-center active:opacity-70"
        onPress={async () => {
          setLoggingOut(true);
          try {
            await logout();
          } finally {
            setLoggingOut(false);
          }
        }}
      >
        {loggingOut ? (
          <ActivityIndicator color={colors.fgTertiary} />
        ) : (
          <Text variant="label-action" tone="tertiary">
            Log out
          </Text>
        )}
      </Pressable>
    </ScrollView>
      {toast && (
        <Toast
          message={toast.message}
          tone={toast.tone}
          onHide={hideToastMessage}
          className="absolute left-5 right-5"
          style={{ bottom: insets.bottom + TAB_BAR_CLEARANCE + 12 }}
        />
      )}
      {posted === "1" && (
        <Toast
          message="Ad posted"
          onHide={hideToast}
          className="absolute left-5 right-5"
          // Sits just above the floating tab bar.
          style={{ bottom: insets.bottom + TAB_BAR_CLEARANCE + 12 }}
        />
      )}
    </KeyboardAvoidingView>
  );
}

function Section({
  title,
  action,
  children,
}: {
  title: string;
  /** Optional control on the right of the heading, e.g. Edit. */
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <View className="gap-4">
      <View className="flex-row items-center justify-between">
        <Text variant="heading-card" accessibilityRole="header">
          {title}
        </Text>
        {action}
      </View>
      {children}
    </View>
  );
}
