// Shared colours, types and helpers for the DriverCred Sprint 2 screens.

export const COLORS = {
  primary: "#07569C",
  green: "#35A936",
  amber: "#D97706",
  red: "#DC2626",
  background: "#F8FAFC",
  card: "#FFFFFF",
  border: "#E2E8F0",
  text: "#1E293B",
  muted: "#64748B",
  placeholder: "#94A3B8",
};

export type RequestStatus = "pending" | "approved" | "denied";

export type DriverProfile = {
  firstName: string;
  lastName: string;
  nameLower: string;
  phone: string;
  city: string;
  state: string;
  cdlClass: "A" | "B" | "C" | "";
  cdlState: string;
  endorsements: string[];
  yearsExperience: number;
  about: string;
};

export type Job = {
  id: string;
  type?: "job" | "school"; // missing on older entries = job
  companyName: string;
  position: string;
  startDate: string; // MM/YYYY
  endDate: string; // MM/YYYY, empty when current
  current: boolean;
};

export type VerificationRequest = {
  id: string;
  driverId: string;
  driverName: string;
  employerId: string;
  employerName: string;
  companyName: string;
  status: RequestStatus;
  requestedAt?: { toDate: () => Date } | null;
  respondedAt?: { toDate: () => Date } | null;
};

export const CDL_CLASSES = ["A", "B", "C"] as const;

export const ENDORSEMENTS: { code: string; label: string }[] = [
  { code: "H", label: "Hazmat" },
  { code: "N", label: "Tank" },
  { code: "P", label: "Passenger" },
  { code: "S", label: "School Bus" },
  { code: "T", label: "Doubles/Triples" },
  { code: "X", label: "Tank + Hazmat" },
];

export const STATUS_LABEL: Record<RequestStatus, string> = {
  pending: "Pending",
  approved: "Approved",
  denied: "Denied",
};

export const STATUS_COLOR: Record<RequestStatus, string> = {
  pending: COLORS.amber,
  approved: COLORS.green,
  denied: COLORS.red,
};

// The request document ID joins the employer and driver IDs, so an employer
// can only have one request per driver and the security rules can find it.
export const requestId = (employerId: string, driverId: string) =>
  `${employerId}_${driverId}`;

const DATE_RE = /^(0[1-9]|1[0-2])\/(19|20)\d{2}$/;

export const isValidMonthYear = (value: string) => DATE_RE.test(value.trim());

// Turns MM/YYYY into a number that sorts correctly (YYYYMM).
export const monthYearKey = (value: string) => {
  if (!isValidMonthYear(value)) return 0;
  const [mm, yyyy] = value.trim().split("/");
  return Number(yyyy) * 100 + Number(mm);
};

export const formatDate = (value?: { toDate: () => Date } | null) =>
  value ? value.toDate().toLocaleDateString() : "";
// Employment history only covers the last 5 years.
export const MAX_HISTORY_YEARS = 5;

// Current month as a sortable number (YYYYMM).
export const currentMonthKey = () => {
  const now = new Date();
  return now.getFullYear() * 100 + (now.getMonth() + 1);
};

// Oldest month a job may have ended in (5 years ago).
export const oldestAllowedKey = () =>
  currentMonthKey() - MAX_HISTORY_YEARS * 100;

// Turns YYYYMM back into MM/YYYY for messages.
export const monthKeyToText = (key: number) =>
  `${String(key % 100).padStart(2, "0")}/${Math.floor(key / 100)}`;
