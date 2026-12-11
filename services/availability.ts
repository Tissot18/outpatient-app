import { supabase } from "./supabase";

export interface AvailabilityRow {
  id: string;
  doctor_id: string;
  day_of_week: number; // 0=Sun, 1=Mon, ... 6=Sat
  start_time: string;  // "09:00"
  end_time: string;    // "12:00"
  slot_minutes: number; // 30
}

export const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export async function fetchAvailabilityForDoctor(
  doctorId: string
): Promise<AvailabilityRow[]> {
  const { data, error } = await supabase
    .from("availability")
    .select("*")
    .eq("doctor_id", doctorId)
    .order("day_of_week", { ascending: true })
    .order("start_time", { ascending: true });

  if (error) {
    console.error("fetchAvailabilityForDoctor error:", error);
    throw error;
  }
  return (data ?? []) as AvailabilityRow[];
}

export async function addAvailability(input: {
  doctor_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  slot_minutes?: number;
}): Promise<void> {
  const { error } = await supabase.from("availability").insert({
    doctor_id: input.doctor_id,
    day_of_week: input.day_of_week,
    start_time: input.start_time,
    end_time: input.end_time,
    slot_minutes: input.slot_minutes ?? 30,
  });
  if (error) throw error;
}

export async function deleteAvailability(id: string): Promise<void> {
  const { error } = await supabase.from("availability").delete().eq("id", id);
  if (error) throw error;
}

// Compute bookable time slots for a given date from a doctor's availability.
// Returns "HH:MM" strings.
export function computeSlotsForDate(
  date: string, // YYYY-MM-DD
  availability: AvailabilityRow[]
): string[] {
  if (!date) return [];
  const d = new Date(date + "T00:00:00");
  const dayOfWeek = d.getDay();

  const windows = availability.filter((a) => a.day_of_week === dayOfWeek);

  const slots: string[] = [];
  for (const w of windows) {
    const [sh, sm] = w.start_time.split(":").map(Number);
    const [eh, em] = w.end_time.split(":").map(Number);
    const startMin = sh * 60 + sm;
    const endMin = eh * 60 + em;
    const step = w.slot_minutes || 30;

    for (let m = startMin; m + step <= endMin; m += step) {
      const hh = String(Math.floor(m / 60)).padStart(2, "0");
      const mm = String(m % 60).padStart(2, "0");
      slots.push(`${hh}:${mm}`);
    }
  }
  return Array.from(new Set(slots)).sort();
}