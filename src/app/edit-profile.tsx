import { useEffect, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
} from "react-native";
import { ReviewsSummary } from "../components/reviews-summary";

import { router } from "expo-router";

import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";

import {
  Chip,
  Field,
  Loading,
  PrimaryButton,
  ScreenHeader,
  ui,
} from "../components/drivercred-ui";
import { auth, db } from "../config/firebase";
import { CDL_CLASSES, ENDORSEMENTS } from "../constants/drivercred";

export default function EditProfileScreen() {
  const user = auth.currentUser;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [cdlClass, setCdlClass] = useState("");
  const [cdlState, setCdlState] = useState("");
  const [endorsements, setEndorsements] = useState<string[]>([]);
  const [yearsExperience, setYearsExperience] = useState("");
  const [about, setAbout] = useState("");

  useEffect(() => {
    const loadProfile = async () => {
      if (!user) {
        router.replace("/login");
        return;
      }

      try {
        const userDoc = await getDoc(doc(db, "users", user.uid));
        if (userDoc.exists()) {
          setFirstName(userDoc.data().firstName || "");
          setLastName(userDoc.data().lastName || "");
        }

        const driverDoc = await getDoc(doc(db, "drivers", user.uid));
        if (driverDoc.exists()) {
          const d = driverDoc.data();
          setPhone(d.phone || "");
          setCity(d.city || "");
          setState(d.state || "");
          setCdlClass(d.cdlClass || "");
          setCdlState(d.cdlState || "");
          setEndorsements(d.endorsements || []);
          setYearsExperience(
            d.yearsExperience !== undefined ? String(d.yearsExperience) : "",
          );
          setAbout(d.about || "");
        }
      } catch (error) {
        Alert.alert(
          "Unable to Load Profile",
          "There was a problem loading your profile.",
        );
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [user]);

  const toggleEndorsement = (code: string) => {
    setEndorsements((current) =>
      current.includes(code)
        ? current.filter((c) => c !== code)
        : [...current, code],
    );
  };

  const handleSave = async () => {
    if (!user) return;

    const years = Number(yearsExperience);

    if (!cdlClass) {
      Alert.alert("Missing Information", "Please select your CDL Class.");
      return;
    }
    if (
      !/^[A-Za-z]{2}$/.test(state.trim()) ||
      !/^[A-Za-z]{2}$/.test(cdlState.trim())
    ) {
      Alert.alert(
        "Check State",
        "Please use 2-letter state codes, for example IL.",
      );
      return;
    }
    if (
      !yearsExperience.trim() ||
      Number.isNaN(years) ||
      years < 0 ||
      years > 60
    ) {
      Alert.alert(
        "Check Experience",
        "Please enter your years of experience (0-60).",
      );
      return;
    }

    try {
      setSaving(true);

      await setDoc(
        doc(db, "drivers", user.uid),
        {
          firstName,
          lastName,
          nameLower: `${firstName} ${lastName}`.toLowerCase(),
          phone: phone.trim(),
          city: city.trim(),
          state: state.trim().toUpperCase(),
          cdlClass,
          cdlState: cdlState.trim().toUpperCase(),
          endorsements,
          yearsExperience: years,
          about: about.trim(),
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );

      Alert.alert("Profile Saved", "Your driver profile has been updated.", [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (error) {
      Alert.alert(
        "Save Failed",
        "Unable to save your profile. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading text="Loading profile..." />;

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
          title="My Profile"
          subtitle="Employers see your name, CDL Class, state and experience when they search."
        />

        {auth.currentUser ? (
          <ReviewsSummary driverId={auth.currentUser.uid} title="My Reviews" />
        ) : null}
        <Text style={ui.sectionLabel}>
          {firstName} {lastName}
        </Text>

        <Field
          label="Phone"
          placeholder="Enter your phone number"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
        />

        <View style={ui.row}>
          <View style={ui.flex1}>
            <Field
              label="City"
              placeholder="City"
              value={city}
              onChangeText={setCity}
            />
          </View>
          <View style={ui.flex1}>
            <Field
              label="State"
              placeholder="IL"
              value={state}
              onChangeText={setState}
              autoCapitalize="characters"
              maxLength={2}
            />
          </View>
        </View>

        <Text style={ui.sectionLabel}>CDL Class</Text>
        <View style={ui.chipRow}>
          {CDL_CLASSES.map((c) => (
            <Chip
              key={c}
              label={`Class ${c}`}
              selected={cdlClass === c}
              onPress={() => setCdlClass(c)}
            />
          ))}
        </View>

        <Field
          label="CDL State"
          placeholder="IL"
          value={cdlState}
          onChangeText={setCdlState}
          autoCapitalize="characters"
          maxLength={2}
        />

        <Text style={ui.sectionLabel}>Endorsements</Text>
        <View style={ui.chipRow}>
          {ENDORSEMENTS.map((e) => (
            <Chip
              key={e.code}
              label={`${e.code} - ${e.label}`}
              selected={endorsements.includes(e.code)}
              onPress={() => toggleEndorsement(e.code)}
            />
          ))}
        </View>

        <Field
          label="Years of Experience"
          placeholder="0"
          value={yearsExperience}
          onChangeText={setYearsExperience}
          keyboardType="number-pad"
          maxLength={2}
        />

        <Field
          label="About Me"
          placeholder="Tell employers about your driving experience"
          value={about}
          onChangeText={setAbout}
          multiline
          maxLength={400}
        />

        <PrimaryButton
          title="Save Profile"
          onPress={handleSave}
          loading={saving}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
