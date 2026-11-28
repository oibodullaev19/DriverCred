// Driver: Settings — account info, change password, employer access (revoke), log out (Sprint 4).
import { useCallback, useState } from "react";

import { Alert, ScrollView, Text, View } from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";

import { sendPasswordResetEmail, signOut } from "firebase/auth";
import {
    collection,
    doc,
    getDoc,
    getDocs,
    query,
    serverTimestamp,
    updateDoc,
    where,
} from "firebase/firestore";

import {
    Card,
    Loading,
    PrimaryButton,
    ScreenHeader,
    ui,
} from "../components/drivercred-ui";
import { auth, db } from "../config/firebase";
import {
    COLORS,
    formatDate,
    VerificationRequest,
} from "../constants/drivercred";

export default function SettingsScreen() {
  const user = auth.currentUser;
  const [name, setName] = useState("");
  const [approved, setApproved] = useState<VerificationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [sendingReset, setSendingReset] = useState(false);

  useFocusEffect(
    useCallback(() => {
      const load = async () => {
        if (!user) {
          router.replace("/login");
          return;
        }
        try {
          const userDoc = await getDoc(doc(db, "users", user.uid));
          const u = userDoc.data() || {};
          setName(`${u.firstName || ""} ${u.lastName || ""}`.trim());

          // Employers who can currently see this driver's employment history.
          const snap = await getDocs(
            query(
              collection(db, "verificationRequests"),
              where("driverId", "==", user.uid),
              where("status", "==", "approved"),
            ),
          );
          setApproved(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<VerificationRequest, "id">),
            })),
          );
        } catch (error) {
          Alert.alert(
            "Unable to Load Settings",
            "There was a problem loading your settings.",
          );
        } finally {
          setLoading(false);
        }
      };
      load();
    }, [user]),
  );

  const handleChangePassword = async () => {
    if (!user?.email) return;
    try {
      setSendingReset(true);
      await sendPasswordResetEmail(auth, user.email);
      Alert.alert(
        "Reset Email Sent",
        `A password reset link was sent to ${user.email}.`,
      );
    } catch (error) {
      Alert.alert(
        "Request Failed",
        "Unable to send the reset email. Please try again.",
      );
    } finally {
      setSendingReset(false);
    }
  };

  const revoke = (request: VerificationRequest) => {
    Alert.alert(
      "Revoke Access?",
      `${request.companyName} will no longer see your employment history. They can send a new request later.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Revoke",
          style: "destructive",
          onPress: async () => {
            try {
              setBusyId(request.id);
              await updateDoc(doc(db, "verificationRequests", request.id), {
                status: "denied",
                respondedAt: serverTimestamp(),
              });
              setApproved((list) => list.filter((r) => r.id !== request.id));
              Alert.alert(
                "Access Revoked",
                `${request.companyName} can no longer view your employment history.`,
              );
            } catch (error) {
              Alert.alert(
                "Revoke Failed",
                "Unable to revoke access. Please try again.",
              );
            } finally {
              setBusyId(null);
            }
          },
        },
      ],
    );
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.replace("/login");
    } catch (error) {
      Alert.alert("Logout Failed", "Unable to log out. Please try again.");
    }
  };

  if (loading) return <Loading text="Loading settings..." />;

  return (
    <ScrollView style={ui.screen} contentContainerStyle={ui.content}>
      <ScreenHeader
        title="Settings"
        subtitle="Manage your account and who can see your employment history."
      />

      <Text style={ui.sectionLabel}>Account</Text>
      <Card>
        <Text style={ui.cardTitle}>{name || "Driver"}</Text>
        <Text style={ui.cardText}>{user?.email}</Text>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            marginTop: 8,
          }}
        >
          <Ionicons name="car-outline" size={18} color={COLORS.primary} />
          <Text style={{ color: COLORS.primary, fontWeight: "700" }}>
            Driver Account
          </Text>
        </View>
      </Card>

      <Text style={ui.sectionLabel}>Password</Text>
      <Card>
        <Text style={[ui.cardText, { marginTop: 0, marginBottom: 10 }]}>
          We will email you a link to set a new password.
        </Text>
        <PrimaryButton
          title="Change Password"
          outline
          onPress={handleChangePassword}
          loading={sendingReset}
        />
      </Card>

      <Text style={ui.sectionLabel}>Employer Access</Text>
      {approved.length === 0 ? (
        <Card>
          <Text style={[ui.cardText, { marginTop: 0 }]}>
            No employers can see your employment history right now.
          </Text>
        </Card>
      ) : (
        approved.map((r) => (
          <Card key={r.id}>
            <Text style={ui.cardTitle}>{r.companyName}</Text>
            <Text style={ui.cardText}>Requested by {r.employerName}</Text>
            <Text style={ui.cardText}>
              Approved {formatDate(r.respondedAt)}
            </Text>
            <View style={{ marginTop: 10 }}>
              <PrimaryButton
                title="Revoke Access"
                color={COLORS.red}
                outline
                loading={busyId === r.id}
                onPress={() => revoke(r)}
              />
            </View>
          </Card>
        ))
      )}

      <View style={{ marginTop: 10 }}>
        <PrimaryButton
          title="Log Out"
          color={COLORS.red}
          onPress={handleLogout}
        />
      </View>
    </ScrollView>
  );
}
