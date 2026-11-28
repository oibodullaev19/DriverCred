// Driver reviews: averages of all structured evaluations for one driver (Sprint 4).
import { useEffect, useState } from "react";

import { Text, View } from "react-native";

import { Ionicons } from "@expo/vector-icons";

import { collection, getDocs, query, where } from "firebase/firestore";

import { db } from "../config/firebase";
import { COLORS } from "../constants/drivercred";
import { Card, ui } from "./drivercred-ui";

const CATEGORIES = [
  { key: "safety", label: "Safety" },
  { key: "equipmentCare", label: "Equipment Care" },
  { key: "onTime", label: "On-Time" },
  { key: "communication", label: "Communication" },
] as const;

type Summary = {
  count: number;
  overall: number;
  categories: Record<string, number>;
  rehireYes: number;
};

export function ReviewsSummary({
  driverId,
  title = "Driver Reviews",
}: {
  driverId: string;
  title?: string;
}) {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const snap = await getDocs(
          query(
            collection(db, "evaluations"),
            where("driverId", "==", driverId),
          ),
        );
        const list = snap.docs.map((d) => d.data());
        if (list.length > 0) {
          const categories: Record<string, number> = {};
          CATEGORIES.forEach((c) => {
            categories[c.key] =
              list.reduce((sum, e) => sum + (e[c.key] || 0), 0) / list.length;
          });
          const overall =
            CATEGORIES.reduce((sum, c) => sum + categories[c.key], 0) /
            CATEGORIES.length;
          setSummary({
            count: list.length,
            overall,
            categories,
            rehireYes: list.filter((e) => e.rehireEligible).length,
          });
        }
      } finally {
        setLoaded(true);
      }
    };
    if (driverId) load();
  }, [driverId]);

  if (!loaded) return null;

  return (
    <>
      <Text style={ui.sectionLabel}>{title}</Text>
      <Card>
        {!summary ? (
          <Text style={[ui.cardText, { marginTop: 0 }]}>
            No evaluations yet.
          </Text>
        ) : (
          <>
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
            >
              <Ionicons name="star" size={22} color="#F5B301" />
              <Text
                style={{ fontSize: 22, fontWeight: "800", color: COLORS.text }}
              >
                {summary.overall.toFixed(1)}
              </Text>
              <Text style={[ui.cardText, { marginTop: 0 }]}>
                from {summary.count}{" "}
                {summary.count === 1 ? "employer" : "employers"}
              </Text>
            </View>

            {CATEGORIES.map((c) => (
              <View
                key={c.key}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  marginTop: 10,
                }}
              >
                <Text style={[ui.cardText, { marginTop: 0, width: 120 }]}>
                  {c.label}
                </Text>
                <View
                  style={{
                    flex: 1,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: "#E5E7EB",
                    overflow: "hidden",
                  }}
                >
                  <View
                    style={{
                      width: `${(summary.categories[c.key] / 5) * 100}%`,
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: COLORS.primary,
                    }}
                  />
                </View>
                <Text
                  style={{
                    width: 36,
                    textAlign: "right",
                    fontWeight: "700",
                    color: COLORS.text,
                  }}
                >
                  {summary.categories[c.key].toFixed(1)}
                </Text>
              </View>
            ))}

            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
                marginTop: 14,
              }}
            >
              <Ionicons
                name={
                  summary.rehireYes > 0 ? "checkmark-circle" : "close-circle"
                }
                size={18}
                color={summary.rehireYes > 0 ? COLORS.green : COLORS.red}
              />
              <Text style={{ fontWeight: "700", color: COLORS.text }}>
                {summary.rehireYes} of {summary.count} would rehire
              </Text>
            </View>
          </>
        )}
      </Card>
    </>
  );
}
