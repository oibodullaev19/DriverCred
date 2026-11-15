// Employer: search driver profiles.
import { useEffect, useMemo, useState } from "react";

import { Alert, ScrollView, Text, TouchableOpacity, View } from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";

import { collection, getDocs } from "firebase/firestore";

import {
    Card,
    Chip,
    EmptyState,
    Field,
    Loading,
    ScreenHeader,
    ui,
} from "../components/drivercred-ui";
import { auth, db } from "../config/firebase";
import { CDL_CLASSES, COLORS, DriverProfile } from "../constants/drivercred";

type DriverResult = DriverProfile & { id: string };

export default function SearchScreen() {
  const user = auth.currentUser;
  const [drivers, setDrivers] = useState<DriverResult[]>([]);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState("");
  const [cdlClass, setCdlClass] = useState("All");
  const [state, setState] = useState("");

  useEffect(() => {
    const loadDrivers = async () => {
      if (!user) {
        router.replace("/login");
        return;
      }
      try {
        // Load the driver cards once and filter on the phone.
        const snap = await getDocs(collection(db, "drivers"));
        setDrivers(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as DriverProfile) })),
        );
      } catch (error) {
        Alert.alert(
          "Unable to Load Drivers",
          "There was a problem loading driver profiles.",
        );
      } finally {
        setLoading(false);
      }
    };
    loadDrivers();
  }, [user]);

  const results = useMemo(() => {
    const n = name.trim().toLowerCase();
    const s = state.trim().toUpperCase();
    return drivers
      .filter((d) => !n || (d.nameLower || "").includes(n))
      .filter((d) => cdlClass === "All" || d.cdlClass === cdlClass)
      .filter((d) => !s || d.state === s)
      .sort((a, b) => (a.nameLower || "").localeCompare(b.nameLower || ""));
  }, [drivers, name, cdlClass, state]);

  if (loading) return <Loading text="Loading drivers..." />;

  return (
    <ScrollView
      style={ui.screen}
      contentContainerStyle={ui.content}
      keyboardShouldPersistTaps="handled"
    >
      <ScreenHeader
        title="Search Drivers"
        subtitle="Find drivers by name, CDL Class or state."
      />

      <Field
        label="Driver Name"
        placeholder="Search by name"
        value={name}
        onChangeText={setName}
        autoCorrect={false}
      />

      <Text style={ui.sectionLabel}>CDL Class</Text>
      <View style={ui.chipRow}>
        {["All", ...CDL_CLASSES].map((c) => (
          <Chip
            key={c}
            label={c === "All" ? "All" : `Class ${c}`}
            selected={cdlClass === c}
            onPress={() => setCdlClass(c)}
          />
        ))}
      </View>

      <Field
        label="State"
        placeholder="IL"
        value={state}
        onChangeText={setState}
        autoCapitalize="characters"
        maxLength={2}
      />

      <Text style={ui.sectionLabel}>
        {results.length} {results.length === 1 ? "driver" : "drivers"} found
      </Text>

      {results.length === 0 ? (
        <EmptyState
          icon="search-outline"
          text="No drivers match your search."
        />
      ) : (
        results.map((d) => (
          <TouchableOpacity
            key={d.id}
            activeOpacity={0.85}
            onPress={() =>
              router.push({ pathname: "/driver-view", params: { id: d.id } })
            }
          >
            <Card>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <View style={ui.flex1}>
                  <Text style={ui.cardTitle}>
                    {d.firstName} {d.lastName}
                  </Text>
                  <Text style={ui.cardText}>
                    CDL Class {d.cdlClass || "-"} · {d.state || "-"} ·{" "}
                    {d.yearsExperience ?? 0} yrs experience
                  </Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={22}
                  color={COLORS.primary}
                />
              </View>
            </Card>
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );
}
