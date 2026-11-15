import { useEffect, useState } from "react";

import { Alert, ScrollView, Text, TouchableOpacity, View } from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";

import { collection, getDocs } from "firebase/firestore";

import {
    Card,
    Loading,
    PrimaryButton,
    ScreenHeader,
    ui,
} from "../components/drivercred-ui";
import { auth, db } from "../config/firebase";
import { COLORS, Job, monthYearKey } from "../constants/drivercred";

export default function EmploymentScreen() {
  const user = auth.currentUser;
  const [items, setItems] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadItems = async () => {
      if (!user) {
        router.replace("/login");
        return;
      }
      try {
        const snap = await getDocs(
          collection(db, "drivers", user.uid, "employment"),
        );
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Job, "id">),
        }));
        list.sort(
          (a, b) => monthYearKey(b.startDate) - monthYearKey(a.startDate),
        );
        setItems(list);
      } catch (error) {
        Alert.alert(
          "Unable to Load History",
          "There was a problem loading your employment history.",
        );
      } finally {
        setLoading(false);
      }
    };
    loadItems();
  }, [user]);

  const jobs = items.filter((i) => i.type !== "school");
  const schools = items.filter((i) => i.type === "school");

  const renderItem = (item: Job) => (
    <TouchableOpacity
      key={item.id}
      activeOpacity={0.85}
      onPress={() =>
        router.push({ pathname: "/job-form", params: { id: item.id } })
      }
    >
      <Card>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <View style={ui.flex1}>
            <Text style={ui.cardTitle}>{item.companyName}</Text>
            <Text style={ui.cardText}>{item.position}</Text>
            <Text style={ui.cardText}>
              {item.startDate} -{" "}
              {item.current
                ? item.type === "school"
                  ? "In Progress"
                  : "Present"
                : item.endDate}
            </Text>
          </View>
          <Ionicons name="create-outline" size={22} color={COLORS.primary} />
        </View>
      </Card>
    </TouchableOpacity>
  );

  if (loading) return <Loading text="Loading employment history..." />;

  return (
    <ScrollView style={ui.screen} contentContainerStyle={ui.content}>
      <ScreenHeader
        title="Employment History"
        subtitle="Add the companies you have driven for and your CDL training from the last 5 years. New CDL graduates can add their school only. Employers can see this list only after you approve their verification request."
      />

      <Text style={ui.sectionLabel}>Employment</Text>
      {jobs.length === 0 ? (
        <Text style={ui.helper}>No jobs added yet.</Text>
      ) : (
        jobs.map(renderItem)
      )}
      <PrimaryButton title="Add Job" onPress={() => router.push("/job-form")} />

      <Text style={[ui.sectionLabel, { marginTop: 28 }]}>CDL Training</Text>
      {schools.length === 0 ? (
        <Text style={ui.helper}>No CDL school added yet.</Text>
      ) : (
        schools.map(renderItem)
      )}
      <PrimaryButton
        title="Add CDL School"
        outline
        onPress={() =>
          router.push({ pathname: "/job-form", params: { type: "school" } })
        }
      />
    </ScrollView>
  );
}
