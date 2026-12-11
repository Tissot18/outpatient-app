import { supabase } from "./supabase";

export type AppointmentStatus =
  | "pending"
  | "confirmed"
  | "completed"
  | "cancelled";

export interface AppointmentRow {
  id: string;
  patient_id: string;
  doctor_id: string;
  specialty: string | null;
  date: string;
  time: string;
  reason: string | null;
  status: AppointmentStatus;
  created_at: string;

  patient_name?: string;
  patient_email?: string | null;
  doctor_name?: string;
}

async function lookupProfiles(ids: string[]): Promise<Record<string, { name: string; email: string | null }>> {
  const unique = Array.from(new Set(ids)).filter(Boolean);
  if (unique.length === 0) return {};
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, email")
    .in("id", unique);
  if (error) {
    console.error("lookupProfiles error:", error);
    return {};
  }
  const map: Record<string, { name: string; email: string | null }> = {};
  for (const row of data ?? []) {
    map[row.id] = {
      name: row.full_name || row.email || row.id.slice(0, 8),
      email: row.email ?? null,
    };
  }
  return map;
}

export async function fetchAppointments(): Promise<AppointmentRow[]> {
  const { data, error } = await supabase
    .from("appointments")
    .select("*")
    .order("date", { ascending: true });

  if (error) {
    console.error("fetchAppointments error:", error);
    throw error;
  }

  const rows = data ?? [];
  const idList = rows.flatMap((r: any) => [r.patient_id, r.doctor_id]);
  const profiles = await lookupProfiles(idList);

  return rows.map((row: any) => ({
    id: row.id,
    patient_id: row.patient_id,
    doctor_id: row.doctor_id,
    specialty: row.specialty,
    date: row.date,
    time: row.time,
    reason: row.reason,
    status: row.status,
    created_at: row.created_at,
    patient_name: profiles[row.patient_id]?.name ?? "Unknown patient",
    patient_email: profiles[row.patient_id]?.email ?? null,
    doctor_name: profiles[row.doctor_id]?.name ?? "Unknown doctor",
  }));
}

export async function createAppointment(input: {
  patient_id: string;
  doctor_id: string;
  specialty: string | null;
  date: string;
  time: string;
  reason?: string;
}): Promise<AppointmentRow> {
  const { data, error } = await supabase
    .from("appointments")
    .insert({
      patient_id: input.patient_id,
      doctor_id: input.doctor_id,
      specialty: input.specialty,
      date: input.date,
      time: input.time,
      reason: input.reason ?? null,
      status: "pending",
    })
    .select()
    .single();

  if (error) {
    console.error("createAppointment error:", error);
    throw error;
  }
  return data as AppointmentRow;
}

export async function updateAppointmentStatus(
  id: string,
  status: AppointmentStatus
): Promise<void> {
  const { error } = await supabase
    .from("appointments")
    .update({ status })
    .eq("id", id);
  if (error) throw error;
}

export async function rescheduleAppointment(
  id: string,
  date: string,
  time: string
): Promise<void> {
  const { error } = await supabase
    .from("appointments")
    .update({ date, time, status: "pending" })
    .eq("id", id);
  if (error) throw error;
}