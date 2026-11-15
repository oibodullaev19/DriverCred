// Employer: verification requests this employer has sent.
import { useEffect, useState } from "react";

import { Alert, ScrollView, Text, TouchableOpacity, View } from "react-native";

import { router } from "expo-router";

import { collection, getDocs, query, where } from "firebase/firestore";

import {
    Card,
    EmptyState,
    Loading,
    ScreenHeader,
    StatusBadge,
    ui,
} from "../components/drivercred-ui";
import { auth, db } from "../config/firebase";
import { formatDate, VerificationRequest } from "../constants/drivercred";

export default function MyRequestsScreen() {
  const user = auth.currentUser;
  const [requests, setRequests] = useState<VerificationRequest[]>([]);
  const [loading, setLoading] = useState(true);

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
            where("employerId", "==", user.uid),
          ),
        );
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<VerificationRequest, "id">),
        }));
        list.sort(
          (a, b) =>
            (b.requestedAt?.toDate().getTime() || 0) -
            (a.requestedAt?.toDate().getTime() || 0),
        );
        setRequests(list);
      } catch (error) {
        Alert.alert(
          "Unable to Load Requests",
          "There was a problem loading your requests.",
        );
      } finally {
        setLoading(false);
      }
    };
    loadRequests();
  }, [user]);

  if (loading) return <Loading text="Loading requests..." />;

  return (
    <ScrollView style={ui.screen} contentContainerStyle={ui.content}>
      <ScreenHeader
        title="My Requests"
        subtitle="Tap an approved request to view the driver's employment history."
      />

      {requests.length === 0 ? (
        <EmptyState
          icon="paper-plane-outline"
          text="You have not sent any verification requests yet."
        />
      ) : (
        requests.map((r) => (
          <TouchableOpacity
            key={r.id}
            activeOpacity={0.85}
            onPress={() =>
              router.push({
                pathname: "/driver-view",
                params: { id: r.driverId },
              })
            }
          >
            <Card>
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                }}
              >
                <View style={ui.flex1}>
                  <Text style={ui.cardTitle}>{r.driverName}</Text>
                  <Text style={ui.cardText}>
                    Requested {formatDate(r.requestedAt)}
                  </Text>
                </View>
                <StatusBadge status={r.status} />
              </View>
            </Card>
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );
}
