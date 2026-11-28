// Employer: Company Profile (Sprint 4). Saved to the employer's own users/{uid} document.
import { useEffect, useState } from "react";

import {
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    Text,
} from "react-native";

import { router } from "expo-router";

import { doc, getDoc, serverTimestamp, updateDoc } from "firebase/firestore";

import {
    Field,
    Loading,
    PrimaryButton,
    ScreenHeader,
    ui,
} from "../components/drivercred-ui";
import { auth, db } from "../config/firebase";

export default function CompanyProfileScreen() {
  const user = auth.currentUser;

  const [companyName, setCompanyName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [usdot, setUsdot] = useState("");
  const [about, setAbout] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      if (!user) {
        router.replace("/login");
        return;
      }
      try {
        const snap = await getDoc(doc(db, "users", user.uid));
        const u = snap.data() || {};
        setCompanyName(u.companyName || "");
        setPhone(u.companyPhone || "");
        setCity(u.companyCity || "");
        setState(u.companyState || "");
        setUsdot(u.usdotNumber || "");
        setAbout(u.companyAbout || "");
      } catch (error) {
        Alert.alert(
          "Unable to Load",
          "There was a problem loading your company profile.",
        );
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user]);

  const handleSave = async () => {
    if (!user) return;
    const name = companyName.trim();
    const st = state.trim().toUpperCase();
    const dot = usdot.trim();

    if (!name) {
      Alert.alert("Company Name Required", "Please enter your company name.");
      return;
    }
    if (st && !/^[A-Z]{2}$/.test(st)) {
      Alert.alert(
        "Invalid State",
        "Please use the 2-letter state code, for example IL.",
      );
      return;
    }
    if (dot && !/^\d{1,8}$/.test(dot)) {
      Alert.alert("Invalid USDOT Number", "A USDOT number has up to 8 digits.");
      return;
    }

    try {
      setSaving(true);
      await updateDoc(doc(db, "users", user.uid), {
        companyName: name,
        companyPhone: phone.trim(),
        companyCity: city.trim(),
        companyState: st,
        usdotNumber: dot,
        companyAbout: about.trim(),
        companyUpdatedAt: serverTimestamp(),
      });
      Alert.alert(
        "Company Profile Saved",
        "Your company information was updated.",
        [
          // Reload the dashboard so a new company name shows right away.
          { text: "OK", onPress: () => router.replace("/dashboard") },
        ],
      );
    } catch (error) {
      Alert.alert(
        "Save Failed",
        "Unable to save your company profile. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading text="Loading company profile..." />;

  return (
    <KeyboardAvoidingView
      style={ui.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={ui.content}
        keyboardShouldPersistTaps="handled"
      >
        <ScreenHeader
          title="Company Profile"
          subtitle="Drivers see your company name when you send a verification request."
        />

        <Field
          label="Company Name"
          placeholder="Enter company name"
          value={companyName}
          onChangeText={setCompanyName}
        />
        <Field
          label="Phone"
          placeholder="Enter company phone"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
        />
        <Field
          label="City"
          placeholder="Enter city"
          value={city}
          onChangeText={setCity}
        />
        <Field
          label="State"
          placeholder="IL"
          value={state}
          onChangeText={setState}
          autoCapitalize="characters"
          maxLength={2}
        />
        <Field
          label="USDOT Number (optional)"
          placeholder="e.g. 1234567"
          value={usdot}
          onChangeText={setUsdot}
          keyboardType="number-pad"
          maxLength={8}
        />
        <Field
          label="About the Company"
          placeholder="Describe your company, fleet and routes"
          value={about}
          onChangeText={setAbout}
          multiline
        />

        <Text style={ui.helper}>
          Earlier verification requests keep the company name from when they
          were sent.
        </Text>

        <PrimaryButton
          title="Save Company Profile"
          onPress={handleSave}
          loading={saving}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
