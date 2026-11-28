// Employer: one driver's profile, Request Verification, and the employment
// history once the driver approves.

import { useEffect, useState } from "react";
import { ReviewsSummary } from "../components/reviews-summary";

import { Alert, ScrollView, Text, View } from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";

import {
    collection,
    doc,
    getDoc,
    getDocs,
    serverTimestamp,
    setDoc,
    updateDoc,
} from "firebase/firestore";

import {
    Card,
    Loading,
    PrimaryButton,
    ScreenHeader,
    StatusBadge,
    ui,
} from "../components/drivercred-ui";
import { auth, db } from "../config/firebase";
import {
    COLORS,
    DriverProfile,
    ENDORSEMENTS,
    Job,
    monthYearKey,
    requestId,
    RequestStatus,
} from "../constants/drivercred";

export default function DriverViewScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const user = auth.currentUser;

  const [driver, setDriver] = useState<DriverProfile | null>(null);
  const [status, setStatus] = useState<RequestStatus | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const loadJobs = async () => {
    if (!id) return;
    const snap = await getDocs(collection(db, "drivers", id, "employment"));
    const list = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Job, "id">),
    }));
    list.sort((a, b) => monthYearKey(b.startDate) - monthYearKey(a.startDate));
    setJobs(list);
  };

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
        const reqStatus = reqDoc.exists()
          ? (reqDoc.data().status as RequestStatus)
          : null;
        setStatus(reqStatus);

        if (reqStatus === "approved") await loadJobs();
      } catch (error) {
        Alert.alert(
          "Unable to Load Driver",
          "There was a problem loading this driver profile.",
        );
      } finally {
        setLoading(false);
      }
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, id]);

  const handleRequest = async () => {
    if (!user || !id || !driver) return;
    try {
      setSending(true);
      const ref = doc(db, "verificationRequests", requestId(user.uid, id));

      if (status === "denied") {
        // Ask again after a denial.
        await updateDoc(ref, {
          status: "pending",
          requestedAt: serverTimestamp(),
          respondedAt: null,
        });
      } else {
        const employerDoc = await getDoc(doc(db, "users", user.uid));
        const e = employerDoc.data() || {};
        await setDoc(ref, {
          driverId: id,
          driverName: `${driver.firstName} ${driver.lastName}`,
          employerId: user.uid,
          employerName: `${e.firstName || ""} ${e.lastName || ""}`.trim(),
          companyName: e.companyName || "",
          status: "pending",
          requestedAt: serverTimestamp(),
          respondedAt: null,
        });
      }

      setStatus("pending");
      Alert.alert(
        "Request Sent",
        `${driver.firstName} will be asked to approve your verification request.`,
      );
    } catch (error) {
      Alert.alert(
        "Request Failed",
        "Unable to send the verification request. Please try again.",
      );
    } finally {
      setSending(false);
    }
  };

  if (loading) return <Loading text="Loading driver..." />;

  if (!driver) {
    return (
      <View style={[ui.screen, ui.content]}>
        <ScreenHeader
          title="Driver Not Found"
          subtitle="This driver profile is no longer available."
        />
      </View>
    );
  }

  const endorsementText =
    driver.endorsements && driver.endorsements.length
      ? driver.endorsements
          .map((c) => ENDORSEMENTS.find((e) => e.code === c)?.label || c)
          .join(", ")
      : "None";

  const renderItem = (job: Job) => (
    <Card key={job.id}>
      <Text style={ui.cardTitle}>{job.companyName}</Text>
      {job.position ? <Text style={ui.cardText}>{job.position}</Text> : null}
      <Text style={ui.cardText}>
        {job.startDate} - {job.current ? "Present" : job.endDate}
      </Text>
    </Card>
  );

  return (
    <ScrollView style={ui.screen} contentContainerStyle={ui.content}>
      <ScreenHeader
        title={`${driver.firstName} ${driver.lastName}`}
        subtitle="Driver Profile"
      />

      <Card>
        <Text style={ui.cardText}>
          CDL Class {driver.cdlClass || "-"} · CDL State{" "}
          {driver.cdlState || "-"}
        </Text>
        <Text style={ui.cardText}>
          {driver.city ? `${driver.city}, ` : ""}
          {driver.state || "-"} · {driver.yearsExperience ?? 0} yrs experience
        </Text>
        <Text style={ui.cardText}>Endorsements: {endorsementText}</Text>
        {driver.about ? (
          <Text style={[ui.cardText, { marginTop: 10 }]}>{driver.about}</Text>
        ) : null}
      </Card>

      <ReviewsSummary driverId={id} />
      <Text style={ui.sectionLabel}>Employment History</Text>

      {status === "approved" ? (
        jobs.length === 0 ? (
          <Card>
            <Text style={ui.cardText}>
              This driver has not added any jobs or CDL training yet.
            </Text>
          </Card>
        ) : (
          <>
            {jobs.filter((j) => j.type !== "school").map(renderItem)}
            {jobs.some((j) => j.type === "school") ? (
              <Text style={ui.sectionLabel}>CDL Training</Text>
            ) : null}
            {jobs.filter((j) => j.type === "school").map(renderItem)}
          </>
        )
      ) : (
        <Card>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <Ionicons
              name="lock-closed-outline"
              size={22}
              color={COLORS.muted}
            />
            <Text style={[ui.cardText, ui.flex1, { marginTop: 0 }]}>
              Employment history is private. It unlocks when the driver approves
              your verification request.
            </Text>
          </View>
        </Card>
      )}

      {status ? (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
            marginTop: 6,
          }}
        >
          <Text style={ui.sectionLabel}>Request Status</Text>
          <StatusBadge status={status} />
        </View>
      ) : null}

      {status === "approved" ? (
        <PrimaryButton
          title="Evaluate Driver"
          onPress={() => router.push({ pathname: "/evaluate", params: { id } })}
        />
      ) : null}

      {status === null || status === "denied" ? (
        <PrimaryButton
          title={status === "denied" ? "Request Again" : "Request Verification"}
          onPress={handleRequest}
          loading={sending}
        />
      ) : null}
    </ScrollView>
  );
}
