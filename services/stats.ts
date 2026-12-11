import { supabase } from "./supabase";

export interface GlobalStats {
  totalAppointments: number;
  activeDoctors: number;
  totalPatients: number;
  pendingAppointments: number;
}

export interface PatientStats {
  upcoming: number;
  pending: number;
  completed: number;
  cancelled: number;
}

export interface DoctorStats {
  todayCount: number;
  pendingConfirmations: number;
  totalPatientsSeen: number;
  upcomingThisWeek: number;
}

export interface WeekdayPoint {
  name: string;
  count: number;
}

export interface AppointmentPreview {
  id: string;
  patient_name: string;
  doctor_name: string;
  specialty: string | null;
  date: string;
  time: string;
  status: string;
}

export async function fetchGlobalStats(): Promise<GlobalStats> {
  const [appts, doctors, patients, pending] = await Promise.all([
    supabase.from("appointments").select("*", { count: "exact", head: true }),
    supabase.from("doctors").select("*", { count: "exact", head: true }),
    supabase
      .from("profiles")
      .select("*", { count: "exact", head: true })
      .eq("role", "patient"),
    supabase
      .from("appointments")
      .select("*", { count: "exact", head: true })
      .eq("status", "pending"),
  ]);

  return {
    totalAppointments: appts.count ?? 0,
    activeDoctors: doctors.count ?? 0,
    totalPatients: patients.count ?? 0,
    pendingAppointments: pending.count ?? 0,
  };
}

export async function fetchPatientStats(userId: string): Promise<PatientStats> {
  const today = new Date().toISOString().slice(0, 10);
  const { data, error } = await supabase
    .from("appointments")
    .select("status, date")
    .eq("patient_id", userId);
  if (error) {
    console.error("fetchPatientStats error:", error);
    return { upcoming: 0, pending: 0, completed: 0, cancelled: 0 };
  }
  const rows = data ?? [];
  return {
    upcoming: rows.filter(r => r.date >= today && (r.status === "pending" || r.status === "confirmed")).length,
    pending: rows.filter(r => r.status === "pending").length,
    completed: rows.filter(r => r.status === "completed").length,
    cancelled: rows.filter(r => r.status === "cancelled").length,
  };
}

export async function fetchDoctorStats(userId: string): Promise<DoctorStats> {
  const today = new Date().toISOString().slice(0, 10);
  const next7 = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const { data, error } = await supabase
    .from("appointments")
    .select("status, date, patient_id")
    .eq("doctor_id", userId);
  if (error) {
    console.error("fetchDoctorStats error:", error);
    return { todayCount: 0, pendingConfirmations: 0, totalPatientsSeen: 0, upcomingThisWeek: 0 };
  }
  const rows = data ?? [];
  const uniquePatients = new Set(rows.map(r => r.patient_id));

  return {
    todayCount: rows.filter(r => r.date === today && r.status !== "cancelled").length,
    pendingConfirmations: rows.filter(r => r.status === "pending").length,
    totalPatientsSeen: uniquePatients.size,
    upcomingThisWeek: rows.filter(r =>
      r.date >= today &&
      r.date <= next7 &&
      (r.status === "pending" || r.status === "confirmed")
    ).length,
  };
}

export async function fetchWeekdayTraffic(role?: string, userId?: string): Promise<WeekdayPoint[]> {
  let query = supabase.from("appointments").select("date").order("date", { ascending: true }).limit(500);
  if (role === "patient" && userId) query = query.eq("patient_id", userId);
  if (role === "doctor" && userId) query = query.eq("doctor_id", userId);

  const { data, error } = await query;
  if (error) {
    console.error("fetchWeekdayTraffic error:", error);
    return [];
  }

  const counts: Record<string, number> = { Sun: 0, Mon: 0, Tue: 0, Wed: 0, Thu: 0, Fri: 0, Sat: 0 };
  const order = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  for (const row of data ?? []) {
    const d = new Date((row as any).date);
    const key = dayNames[d.getDay()];
    counts[key]++;
  }
  return order.map(name => ({ name, count: counts[name] }));
}

export async function fetchRecentAppointments(
  role?: string,
  userId?: string,
  limit = 5
): Promise<AppointmentPreview[]> {
  let query = supabase
    .from("appointments")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (role === "patient" && userId) query = query.eq("patient_id", userId);
  if (role === "doctor" && userId) query = query.eq("doctor_id", userId);

  const { data, error } = await query;
  if (error) {
    console.error("fetchRecentAppointments error:", error);
    return [];
  }

  const ids = new Set<string>();
  for (const r of data ?? []) {
    ids.add((r as any).patient_id);
    ids.add((r as any).doctor_id);
  }
  const { data: profs } = await supabase
    .from("profiles")
    .select("id, full_name, email")
    .in("id", Array.from(ids));

  const nameMap: Record<string, string> = {};
  for (const p of profs ?? []) nameMap[p.id] = p.full_name || p.email || p.id.slice(0, 8);

  return (data ?? []).map((r: any) => ({
    id: r.id,
    patient_name: nameMap[r.patient_id] ?? "Patient",
    doctor_name: nameMap[r.doctor_id] ?? "Doctor",
    specialty: r.specialty,
    date: r.date,
    time: r.time,
    status: r.status,
  }));
}