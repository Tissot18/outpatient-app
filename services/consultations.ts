import { supabase } from "./supabase";

export interface ConsultationRow {
  id: string;
  patient_id: string;
  doctor_id: string;
  appointment_id: string | null;
  diagnosis: string | null;
  treatment: string | null;
  prescription: string | null;
  notes: string | null;
  created_at: string;

  // joined/looked up
  patient_name?: string;
  doctor_name?: string;
  appointment_date?: string;
  appointment_time?: string;
}

async function lookupNames(ids: string[]): Promise<Record<string, string>> {
  const unique = Array.from(new Set(ids)).filter(Boolean);
  if (unique.length === 0) return {};
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, email")
    .in("id", unique);
  if (error) {
    console.error("lookupNames error:", error);
    return {};
  }
  const map: Record<string, string> = {};
  for (const row of data ?? []) {
    map[row.id] = row.full_name || row.email || row.id.slice(0, 8);
  }
  return map;
}

export async function fetchConsultations(): Promise<ConsultationRow[]> {
  const { data, error } = await supabase
    .from("medical_records")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("fetchConsultations error:", error);
    throw error;
  }

  const rows = data ?? [];
  const profileIds = rows.flatMap((r: any) => [r.patient_id, r.doctor_id]);
  const appointmentIds = rows
    .map((r: any) => r.appointment_id)
    .filter((x: any) => !!x);

  const [names, apptsRes] = await Promise.all([
    lookupNames(profileIds),
    appointmentIds.length
      ? supabase
          .from("appointments")
          .select("id, date, time")
          .in("id", appointmentIds)
      : Promise.resolve({ data: [] as any[] }),
  ]);

  const apptMap: Record<string, { date: string; time: string }> = {};
  for (const a of (apptsRes as any).data ?? []) {
    apptMap[a.id] = { date: a.date, time: a.time };
  }

  return rows.map((r: any) => ({
    id: r.id,
    patient_id: r.patient_id,
    doctor_id: r.doctor_id,
    appointment_id: r.appointment_id,
    diagnosis: r.diagnosis,
    treatment: r.treatment,
    prescription: r.prescription,
    notes: r.notes,
    created_at: r.created_at,
    patient_name: names[r.patient_id] ?? "Patient",
    doctor_name: names[r.doctor_id] ?? "Doctor",
    appointment_date: r.appointment_id ? apptMap[r.appointment_id]?.date : undefined,
    appointment_time: r.appointment_id ? apptMap[r.appointment_id]?.time : undefined,
  }));
}

export async function createConsultation(input: {
  patient_id: string;
  doctor_id: string;
  appointment_id: string;
  diagnosis: string;
  treatment: string;
  prescription?: string;
  notes?: string;
}): Promise<void> {
  const { error } = await supabase.from("medical_records").insert({
    patient_id: input.patient_id,
    doctor_id: input.doctor_id,
    appointment_id: input.appointment_id,
    diagnosis: input.diagnosis,
    treatment: input.treatment,
    prescription: input.prescription ?? null,
    notes: input.notes ?? null,
  });
  if (error) {
    console.error("createConsultation error:", error);
    throw error;
  }
}

export interface AppointmentOption {
  id: string;
  patient_id: string;
  date: string;
  time: string;
  specialty: string | null;
  status: string;
  patient_name: string;
}

export async function fetchAppointmentsForConsultation(
  doctorId: string
): Promise<AppointmentOption[]> {
  const { data, error } = await supabase
    .from("appointments")
    .select("*")
    .eq("doctor_id", doctorId)
    .in("status", ["confirmed", "completed"])
    .order("date", { ascending: false });

  if (error) {
    console.error("fetchAppointmentsForConsultation error:", error);
    throw error;
  }

  const rows = data ?? [];
  const names = await lookupNames(rows.map((r: any) => r.patient_id));

  return rows.map((r: any) => ({
    id: r.id,
    patient_id: r.patient_id,
    date: r.date,
    time: r.time,
    specialty: r.specialty,
    status: r.status,
    patient_name: names[r.patient_id] ?? "Patient",
  }));
}