// Employer: structured evaluation of a driver (Sprint 4).
// Only allowed when this employer's verification request is Approved.
import { useEffect, useState } from "react";

import { Alert, ScrollView, Text, TouchableOpacity, View } from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";

import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";

import {
    Card,
    Chip,
    Loading,
    PrimaryButton,
    ScreenHeader,
    ui,
} from "../components/drivercred-ui";
import { auth, db } from "../config/firebase";
import { COLORS, DriverProfile, requestId } from "../constants/drivercred";

const CATEGORIES = [
  {
    key: "safety",
    label: "Safety",
    hint: "Follows safety rules, clean inspections",
  },
  {
    key: "equipmentCare",
    label: "Equipment Care",
    hint: "Pre-trip checks, takes care of the truck",
  },
  {
    key: "onTime",
    label: "On-Time",
    hint: "Pickups and deliveries on schedule",
  },
  {
    key: "communication",
    label: "Communication",
    hint: "Keeps dispatch and customers informed",
  },
] as const;

type CategoryKey = (typeof CATEGORIES)[number]["key"];
type Ratings = Record<CategoryKey, number>;

export default function EvaluateScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const user = auth.currentUser;

  const [driver, setDriver] = useState<DriverProfile | null>(null);
  const [approved, setApproved] = useState(false);
  const [ratings, setRatings] = useState<Ratings>({
    safety: 0,
    equipmentCare: 0,
    onTime: 0,
    communication: 0,
  });
  const [rehire, setRehire] = useState<boolean | null>(null);
  const [existing, setExisting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      if (!user) {
        router.replace("/login");
        return;
      }
      if (!id) return;
      try {
        const driverDoc = await getDoc(doc(db, "drivers", id));
        if (driverDoc.exists()) setDriver(driverDoc.data() as DriverProfile);

        const reqDoc = await getDoc(
          doc(db, "verificationRequests", requestId(user.uid, id)),
        );
        setApproved(reqDoc.exists() && reqDoc.data().status === "approved");

        // Load an earlier evaluation so the employer can update it.
        const evalDoc = await getDoc(
          doc(db, "evaluations", requestId(user.uid, id)),
        );
        if (evalDoc.exists()) {
          const e = evalDoc.data();
          setRatings({
            safety: e.safety,
            equipmentCare: e.equipmentCare,
            onTime: e.onTime,
            communication: e.communication,
          });
          setRehire(e.rehireEligible);
          setExisting(true);
        }
      } catch (error) {
        Alert.alert(
          "Unable to Load",
          "There was a problem loading this evaluation.",
        );
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user, id]);

  const handleSave = async () => {
    if (!user || !id || !driver) return;
    const missing = CATEGORIES.filter((c) => ratings[c.key] === 0).map(
      (c) => c.label,
    );
    if (missing.length > 0 || rehire === null) {
      Alert.alert(
        "Evaluation Incomplete",
        missing.length > 0
          ? `Please rate: ${missing.join(", ")}.`
          : "Please choose Rehire Eligible: Yes or No.",
      );
      return;
    }
    try {
      setSaving(true);
      const employerDoc = await getDoc(doc(db, "users", user.uid));
      const e = employerDoc.data() || {};
      await setDoc(
        doc(db, "evaluations", requestId(user.uid, id)),
        {
          driverId: id,
          driverName: `${driver.firstName} ${driver.lastName}`,
          employerId: user.uid,
          companyName: e.companyName || "",
          ...ratings,
          rehireEligible: rehire,
          updatedAt: serverTimestamp(),
          ...(existing ? {} : { createdAt: serverTimestamp() }),
        },
        { merge: true },
      );
      Alert.alert(
        existing ? "Evaluation Updated" : "Evaluation Saved",
        `Thank you for evaluating ${driver.firstName}.`,
        [{ text: "OK", onPress: () => router.back() }],
      );
    } catch (error) {
      Alert.alert(
        "Save Failed",
        "Unable to save the evaluation. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading text="Loading evaluation..." />;

  if (!approved) {
    return (
      <View style={[ui.screen, ui.content]}>
        <ScreenHeader
          title="Evaluate Driver"
          subtitle="You can evaluate a driver after they approve your verification request."
        />
      </View>
    );
  }

  return (
    <ScrollView style={ui.screen} contentContainerStyle={ui.content}>
      <ScreenHeader
        title="Evaluate Driver"
        subtitle={`Rate ${driver?.firstName ?? "this driver"} from 1 (poor) to 5 (excellent) in each category.`}
      />

      {CATEGORIES.map((c) => (
        <Card key={c.key}>
          <Text style={ui.cardTitle}>{c.label}</Text>
          <Text style={ui.cardText}>{c.hint}</Text>
          <View style={{ flexDirection: "row", gap: 6, marginTop: 10 }}>
            {[1, 2, 3, 4, 5].map((n) => (
              <TouchableOpacity
                key={n}
                onPress={() => setRatings((r) => ({ ...r, [c.key]: n }))}
                accessibilityLabel={`${c.label} ${n} star${n > 1 ? "s" : ""}`}
              >
                <Ionicons
                  name={n <= ratings[c.key] ? "star" : "star-outline"}
                  size={32}
                  color={n <= ratings[c.key] ? "#F5B301" : COLORS.muted}
                />
              </TouchableOpacity>
            ))}
          </View>
        </Card>
      ))}

      <Card>
        <Text style={ui.cardTitle}>Rehire Eligible</Text>
        <Text style={ui.cardText}>
          Would your company hire this driver again?
        </Text>
        <View style={[ui.chipRow, { marginTop: 10, marginBottom: 0 }]}>
          <Chip
            label="Yes"
            selected={rehire === true}
            onPress={() => setRehire(true)}
          />
          <Chip
            label="No"
            selected={rehire === false}
            onPress={() => setRehire(false)}
          />
        </View>
      </Card>

      <PrimaryButton
        title={existing ? "Update Evaluation" : "Submit Evaluation"}
        onPress={handleSave}
        loading={saving}
      />
    </ScrollView>
  );
}
