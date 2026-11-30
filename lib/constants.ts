import type { PreferredMode, TimeSlot } from "@/lib/types/database";

/** Public synthetic demo credentials (see scripts/seed.ts). Not real accounts. */
export const DEMO_PASSWORD = "DemoPass123!";

export const DEMO_ACCOUNTS = [
  {
    key: "raka",
    name: "Raka Pradipta",
    role: "Learner",
    email: "raka@class-demo.test",
  },
  {
    key: "salsabila",
    name: "Salsabila Putri",
    role: "Dual-Role",
    email: "salsabila@class-demo.test",
  },
] as const;

/** Time slots in Asia/Jakarta, 24h. Shared by onboarding and the recommendation engine. */
export const TIME_SLOTS: {
  value: TimeSlot;
  label: string;
  hours: string;
  /** Inclusive start hour, exclusive end hour (24h, Asia/Jakarta). */
  startHour: number;
  endHour: number;
}[] = [
  { value: "morning", label: "Morning", hours: "06:00-12:00", startHour: 6, endHour: 12 },
  { value: "afternoon", label: "Afternoon", hours: "12:00-15:00", startHour: 12, endHour: 15 },
  { value: "evening", label: "Evening", hours: "15:00-18:00", startHour: 15, endHour: 18 },
  { value: "night", label: "Night", hours: "18:00-22:00", startHour: 18, endHour: 22 },
];

export const MODE_OPTIONS: { value: PreferredMode; label: string }[] = [
  { value: "online", label: "Online" },
  { value: "offline", label: "Offline" },
  { value: "any", label: "Either" },
];

export const CLASS_YEARS = [2026, 2025, 2024, 2023, 2022, 2021, 2020];

export const MAX_INTEREST_TAGS = 8;
