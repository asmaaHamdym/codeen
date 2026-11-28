/**
 * Requests tab (Figma "Request page" 91:2314 / 154:8596, prompts/14-contact-requests.md).
 * One list of sent and received contact requests: received ones waiting for an answer first.
 * The header bubble counts those. Empty state and Decline are designed here.
 */
import { useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { RefreshControl, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { Loadable } from "@/components/loadable";
import { RequestCard } from "@/components/request-card";
import { TAB_BAR_CLEARANCE } from "@/components/tab-bar";
import { Text } from "@/components/text";
import { Toast, type ToastTone } from "@/components/toast";
import * as api from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { colors } from "@/theme/colors";

type Busy = { id: number; action: "accept" | "decline" } | null;

export default function Requests() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const requests = useApi(api.getContactRequests);
  const schema = useApi(api.getSchema);
  const lifestyle = useApi(api.getLifestyle);
  const answeredAll = lifestyle.data?.completion_percentage === 100;

  // Optimistic answers until the list reloads; rolled back if the server refuses.
  const [answered, setAnswered] = useState<Record<number, api.ContactRequestStatus>>({});
  const [busy, setBusy] = useState<Busy>(null);
  const [toast, setToast] = useState<{ message: string; tone: ToastTone } | null>(null);
  const hideToast = useCallback(() => setToast(null), []);

  const rows = (requests.data ?? []).map((r) => (answered[r.id] ? { ...r, status: answered[r.id] } : r));
  const waiting = rows.filter((r) => r.direction === "received" && r.status === "pending").length;

  const respond = async (request: api.ContactRequest, action: "accept" | "decline") => {
    setBusy({ id: request.id, action });
    setAnswered((a) => ({ ...a, [request.id]: action === "accept" ? "accepted" : "declined" }));
    try {
      await (action === "accept" ? api.acceptContactRequest : api.declineContactRequest)(request.id);
      setToast({
        message: action === "accept" ? `You're connected with ${request.other_user.display_name}` : "Request declined",
        tone: action === "accept" ? "success" : "info",
      });
      requests.reload();
    } catch (err) {
      setAnswered(({ [request.id]: _, ...rest }) => rest);
      setToast({
        message: err instanceof api.ApiError && err.detail ? err.detail : "Couldn't update the request. Try again.",
        tone: "error",
      });
    } finally {
      setBusy(null);
    }
  };

  const open = (request: api.ContactRequest) =>
    request.direction === "sent"
      ? router.push({ pathname: "/listing/[id]", params: { id: String(request.ad.id) } })
      : router.push({ pathname: "/user/[id]", params: { id: String(request.other_user.id) } });

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-5 gap-5"
        contentContainerStyle={{
          paddingTop: insets.top + 36,
          paddingBottom: insets.bottom + TAB_BAR_CLEARANCE + 24,
        }}
        refreshControl={
          <RefreshControl
            refreshing={requests.loading && requests.data !== undefined}
            onRefresh={requests.reload}
            tintColor={colors.accent}
          />
        }
      >
        {/* Requests header (94:2) */}
        <View className="gap-3.25">
          <View className="flex-row items-start justify-between">
            <Text variant="heading-profile" accessibilityRole="header">
              Requests
            </Text>
            {waiting > 0 && (
              <View
                accessibilityLabel={`${waiting} new request${waiting === 1 ? "" : "s"}`}
                className="mt-1 size-8 items-center justify-center rounded-full bg-surface-accent"
              >
                <Text variant="label-pager" tone="accent">
                  {waiting}
                </Text>
              </View>
            )}
          </View>
          <Text variant="body-secondary" tone="secondary">
            Keep track of your roommate connections.
          </Text>
        </View>

        <Loadable state={requests} errorMessage="Couldn't load your requests.">
          {() =>
            rows.length === 0 ? (
              <Card variant="panel">
                <View className="items-center gap-1">
                  <Text variant="heading-section">No requests yet</Text>
                  <Text variant="body-secondary" tone="tertiary" className="text-center">
                    Requests you send and receive will show here.
                  </Text>
                </View>
                <Button title="Browse listings" className="self-stretch" onPress={() => router.navigate("/")} />
              </Card>
            ) : (
              <View className="gap-3">
                {rows.map((r) => (
                  <RequestCard
                    key={r.id}
                    request={r}
                    schema={schema.data}
                    showMatch={answeredAll}
                    busy={busy?.id === r.id ? busy.action : null}
                    onAccept={() => respond(r, "accept")}
                    onDecline={() => respond(r, "decline")}
                    onOpen={() => open(r)}
                  />
                ))}
              </View>
            )
          }
        </Loadable>
      </ScrollView>

      {toast && (
        <Toast
          message={toast.message}
          tone={toast.tone}
          onHide={hideToast}
          className="absolute left-5 right-5"
          style={{ bottom: insets.bottom + TAB_BAR_CLEARANCE + 12 }}
        />
      )}
    </View>
  );
}
