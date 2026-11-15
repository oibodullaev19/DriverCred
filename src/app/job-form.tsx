import { useEffect, useState } from "react";

import {
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    Switch,
    Text,
    View,
} from "react-native";

import { router, useLocalSearchParams } from "expo-router";

import {
    addDoc,
    collection,
    deleteDoc,
    doc,
    getDoc,
    serverTimestamp,
    updateDoc,
} from "firebase/firestore";

import {
    Chip,
    Field,
    Loading,
    PrimaryButton,
    ScreenHeader,
    ui,
} from "../components/drivercred-ui";
import { auth, db } from "../config/firebase";
import {
    COLORS,
    currentMonthKey,
    isValidMonthYear,
    MAX_HISTORY_YEARS,
    monthKeyToText,
    monthYearKey,
    oldestAllowedKey,
} from "../constants/drivercred";

type Kind = "job" | "school";

export default function JobFormScreen() {
  const { id, type } = useLocalSearchParams<{ id?: string; type?: string }>();
  const isEdit = Boolean(id);
  const user = auth.currentUser;

  const [kind, setKind] = useState<Kind>(type === "school" ? "school" : "job");
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  const [companyName, setCompanyName] = useState("");
  const [position, setPosition] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [current, setCurrent] = useState(false);

  const isSchool = kind === "school";
  const noun = isSchool ? "School" : "Job";

  useEffect(() => {
    const loadItem = async () => {
      if (!user || !id) return;
      try {
        const snap = await getDoc(
          doc(db, "drivers", user.uid, "employment", id),
        );
        if (snap.exists()) {
          const j = snap.data();
          setKind(j.type === "school" ? "school" : "job");
          setCompanyName(j.companyName || "");
          setPosition(j.position || "");
          setStartDate(j.startDate || "");
          setEndDate(j.endDate || "");
          setCurrent(Boolean(j.current));
        }
      } catch (error) {
        Alert.alert(
          "Unable to Load",
          "There was a problem loading this entry.",
        );
      } finally {
        setLoading(false);
      }
    };
    loadItem();
  }, [user, id]);

  const handleSave = async () => {
    if (!user) return;

    if (
      !companyName.trim() ||
      !position.trim() ||
      !startDate.trim() ||
      (!current && !endDate.trim())
    ) {
      Alert.alert(
        "Missing Information",
        "Please complete all required fields.",
      );
      return;
    }
    if (
      !isValidMonthYear(startDate) ||
      (!current && !isValidMonthYear(endDate))
    ) {
      Alert.alert(
        "Check Dates",
        "Please enter dates as MM/YYYY, for example 03/2021.",
      );
      return;
    }

    const startKey = monthYearKey(startDate);
    const endKey = current ? currentMonthKey() : monthYearKey(endDate);

    if (endKey < startKey) {
      Alert.alert("Check Dates", "End Date must be after Start Date.");
      return;
    }
    if (startKey > currentMonthKey() || endKey > currentMonthKey()) {
      Alert.alert("Check Dates", "Dates cannot be in the future.");
      return;
    }
    if (endKey < oldestAllowedKey()) {
      Alert.alert(
        "Too Old",
        `Only add jobs and schools from the last ${MAX_HISTORY_YEARS} years. The End Date must be ${monthKeyToText(oldestAllowedKey())} or later.`,
      );
      return;
    }

    const data = {
      type: kind,
      companyName: companyName.trim(),
      position: position.trim(),
      startDate: startDate.trim(),
      endDate: current ? "" : endDate.trim(),
      current,
      updatedAt: serverTimestamp(),
    };

    try {
      setSaving(true);
      if (isEdit && id) {
        await updateDoc(doc(db, "drivers", user.uid, "employment", id), data);
      } else {
        await addDoc(collection(db, "drivers", user.uid, "employment"), {
          ...data,
          createdAt: serverTimestamp(),
        });
      }
      Alert.alert(
        `${noun} Saved`,
        "Your employment history has been updated.",
        [{ text: "OK", onPress: () => router.replace("/employment") }],
      );
    } catch (error) {
      Alert.alert("Save Failed", "Unable to save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    if (!user || !id) return;
    Alert.alert(
      `Delete ${noun}`,
      `Are you sure you want to delete this ${noun.toLowerCase()}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteDoc(doc(db, "drivers", user.uid, "employment", id));
              router.replace("/employment");
            } catch (error) {
              Alert.alert(
                "Delete Failed",
                "Unable to delete. Please try again.",
              );
            }
          },
        },
      ],
    );
  };

  if (loading) return <Loading text="Loading..." />;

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
          title={
            isEdit
              ? `Edit ${isSchool ? "CDL School" : "Job"}`
              : `Add ${isSchool ? "CDL School" : "Job"}`
          }
          subtitle={`All fields are required. Only add entries from the last ${MAX_HISTORY_YEARS} years.`}
        />

        <View style={ui.chipRow}>
          <Chip
            label="Job"
            selected={!isSchool}
            onPress={() => setKind("job")}
          />
          <Chip
            label="CDL School"
            selected={isSchool}
            onPress={() => setKind("school")}
          />
        </View>

        <Field
          label={isSchool ? "School Name" : "Company Name"}
          placeholder={isSchool ? "Midwest CDL Academy" : "ABC Logistics"}
          value={companyName}
          onChangeText={setCompanyName}
        />
        <Field
          label={isSchool ? "Program" : "Position"}
          placeholder={isSchool ? "Class A CDL Training" : "OTR Driver"}
          value={position}
          onChangeText={setPosition}
        />

        <View style={ui.row}>
          <View style={ui.flex1}>
            <Field
              label="Start Date"
              placeholder="MM/YYYY"
              value={startDate}
              onChangeText={setStartDate}
              keyboardType="numbers-and-punctuation"
              maxLength={7}
            />
          </View>
          <View style={ui.flex1}>
            {current ? null : (
              <Field
                label="End Date"
                placeholder="MM/YYYY"
                value={endDate}
                onChangeText={setEndDate}
                keyboardType="numbers-and-punctuation"
                maxLength={7}
              />
            )}
          </View>
        </View>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 10,
          }}
        >
          <Text style={ui.sectionLabel}>
            {isSchool ? "Currently Attending" : "Current Job"}
          </Text>
          <Switch
            value={current}
            onValueChange={setCurrent}
            trackColor={{ true: COLORS.primary, false: COLORS.border }}
          />
        </View>

        <PrimaryButton
          title={`Save ${noun}`}
          onPress={handleSave}
          loading={saving}
        />
        {isEdit ? (
          <PrimaryButton
            title={`Delete ${noun}`}
            onPress={handleDelete}
            color={COLORS.red}
            outline
          />
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
