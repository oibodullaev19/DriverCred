// Driver: verification requests from employers (Approve / Deny).
import { useEffect, useState } from "react";

import { Alert, ScrollView, Text, View } from "react-native";

import { router } from "expo-router";

import {
    collection,
    doc,
    getDocs,
    query,
    serverTimestamp,
    updateDoc,
    where,
} from "firebase/firestore";

import {
    Card,
    EmptyState,
    Loading,
    PrimaryButton,
    ScreenHeader,
    StatusBadge,
    ui,
} from "../components/drivercred-ui";
import { auth, db } from "../config/firebase";
import {
    COLORS,
    formatDate,
    RequestStatus,
    VerificationRequest,
} from "../constants/drivercred";

export default function RequestsScreen() {
  const user = auth.currentUser;
  const [requests, setRequests] = useState<VerificationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    const loadRequests = async () => {
      if (!user) {
        router.replace("/login");
        return;
      }
      try {
        const snap = await getDocs(
          query(
            collection(db, "verificationRequests"),
            where("driverId", "==", user.uid),
          ),
        );
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<VerificationRequest, "id">),
        }));
        // Pending requests first, newest first inside each group.
        list.sort((a, b) => {
          if (a.status === "pending" && b.status !== "pending") return -1;
          if (b.status === "pending" && a.status !== "pending") return 1;
          return (
            (b.requestedAt?.toDate().getTime() || 0) -
            (a.requestedAt?.toDate().getTime() || 0)
          );
        });
        setRequests(list);
      } catch (error) {
        Alert.alert(
          "Unable to Load Requests",
          "There was a problem loading your verification requests.",
        );
      } finally {
        setLoading(false);
      }
    };
    loadRequests();
  }, [user]);

  const respond = async (
    request: VerificationRequest,
    status: RequestStatus,
  ) => {
    try {
      setBusyId(request.id);
      await updateDoc(doc(db, "verificationRequests", request.id), {
        status,
        respondedAt: serverTimestamp(),
      });
      setRequests((current) =>
        current.map((r) => (r.id === request.id ? { ...r, status } : r)),
      );
      Alert.alert(
        status === "approved" ? "Request Approved" : "Request Denied",
        status === "approved"
          ? `${request.companyName} can now view your employment history.`
          : `${request.companyName} cannot view your employment history.`,
      );
    } catch (error) {
      Alert.alert(
        "Update Failed",
        "Unable to update this request. Please try again.",
      );
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <Loading text="Loading requests..." />;

  return (
    <ScrollView style={ui.screen} contentContainerStyle={ui.content}>
      <ScreenHeader
        title="Verification Requests"
        subtitle="Approve a request to let that employer view your employment history."
      />

      {requests.length === 0 ? (
        <EmptyState
          icon="shield-checkmark-outline"
          text="No verification requests yet."
        />
      ) : (
        requests.map((r) => (
          <Card key={r.id}>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "flex-start",
              }}
            >
              <View style={ui.flex1}>
                <Text style={ui.cardTitle}>{r.companyName}</Text>
                <Text style={ui.cardText}>Requested by {r.employerName}</Text>
                <Text style={ui.cardText}>{formatDate(r.requestedAt)}</Text>
              </View>
              <StatusBadge status={r.status} />
            </View>

            {r.status === "pending" ? (
              <View style={ui.row}>
                <View style={ui.flex1}>
                  <PrimaryButton
                    title="Approve"
                    color={COLORS.green}
                    loading={busyId === r.id}
                    onPress={() => respond(r, "approved")}
                  />
                </View>
                <View style={ui.flex1}>
                  <PrimaryButton
                    title="Deny"
                    color={COLORS.red}
                    outline
                    loading={busyId === r.id}
                    onPress={() => respond(r, "denied")}
                  />
                </View>
              </View>
            ) : null}
          </Card>
        ))
      )}
    </ScrollView>
  );
}
