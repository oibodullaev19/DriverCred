// Employer: evaluations this employer has written (Sprint 4).
import { useCallback, useState } from "react";

import { Alert, ScrollView, Text, TouchableOpacity, View } from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";

import { collection, getDocs, query, where } from "firebase/firestore";

import {
    Card,
    EmptyState,
    Loading,
    ScreenHeader,
    ui,
} from "../components/drivercred-ui";
import { auth, db } from "../config/firebase";
import { COLORS, formatDate } from "../constants/drivercred";

type Evaluation = {
  id: string;
  driverId: string;
  driverName: string;
  safety: number;
  equipmentCare: number;
  onTime: number;
  communication: number;
  rehireEligible: boolean;
  updatedAt?: { toDate: () => Date } | null;
};

const average = (e: Evaluation) =>
  (e.safety + e.equipmentCare + e.onTime + e.communication) / 4;

export default function EvaluationsScreen() {
  const user = auth.currentUser;
  const [items, setItems] = useState<Evaluation[]>([]);
  const [loading, setLoading] = useState(true);

  // Reload whenever the screen comes back into view (after an update).
  useFocusEffect(
    useCallback(() => {
      const load = async () => {
        if (!user) {
          router.replace("/login");
          return;
        }
        try {
          const snap = await getDocs(
            query(
              collection(db, "evaluations"),
              where("employerId", "==", user.uid),
            ),
          );
          const list = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Evaluation, "id">),
          }));
          list.sort(
            (a, b) =>
              (b.updatedAt?.toDate().getTime() || 0) -
              (a.updatedAt?.toDate().getTime() || 0),
          );
          setItems(list);
        } catch (error) {
          Alert.alert(
            "Unable to Load Evaluations",
            "There was a problem loading your evaluations.",
          );
        } finally {
          setLoading(false);
        }
      };
      load();
    }, [user]),
  );

  if (loading) return <Loading text="Loading evaluations..." />;

  return (
    <ScrollView style={ui.screen} contentContainerStyle={ui.content}>
      <ScreenHeader
        title="Driver Evaluations"
        subtitle="Evaluations you have written. Tap one to update it. To evaluate a new driver, open an approved request in My Requests."
      />

      {items.length === 0 ? (
        <EmptyState
          icon="clipboard-outline"
          text="You have not evaluated any drivers yet."
        />
      ) : (
        items.map((e) => (
          <TouchableOpacity
            key={e.id}
            activeOpacity={0.85}
            onPress={() =>
              router.push({ pathname: "/evaluate", params: { id: e.driverId } })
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
                  <Text style={ui.cardTitle}>{e.driverName}</Text>
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 4,
                      marginTop: 4,
                    }}
                  >
                    <Ionicons name="star" size={16} color="#F5B301" />
                    <Text style={[ui.cardText, { marginTop: 0 }]}>
                      {average(e).toFixed(1)} average
                    </Text>
                  </View>
                  <Text style={ui.cardText}>
                    Safety {e.safety} · Equipment {e.equipmentCare} · On-Time{" "}
                    {e.onTime} · Communication {e.communication}
                  </Text>
                  <Text style={ui.cardText}>
                    Updated {formatDate(e.updatedAt)}
                  </Text>
                </View>
                <View
                  style={{
                    borderWidth: 1.5,
                    borderColor: e.rehireEligible ? COLORS.green : COLORS.red,
                    borderRadius: 14,
                    paddingHorizontal: 10,
                    paddingVertical: 3,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "700",
                      color: e.rehireEligible ? COLORS.green : COLORS.red,
                    }}
                  >
                    {e.rehireEligible ? "Rehire: Yes" : "Rehire: No"}
                  </Text>
                </View>
              </View>
            </Card>
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );
}
