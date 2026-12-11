import { supabase } from "./supabase";

export type Role = "patient" | "doctor" | "admin";

export interface UserRow {
  id: string;
  full_name: string | null;
  email: string | null;
  role: Role;
  phone: string | null;
  active: boolean;
  created_at: string;
}

export async function fetchAllUsers(): Promise<UserRow[]> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, email, role, phone, active, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("fetchAllUsers error:", error);
    throw error;
  }
  return (data ?? []) as UserRow[];
}

export async function setActive(
  userId: string,
  active: boolean
): Promise<void> {
  const { error } = await supabase
    .from("profiles")
    .update({ active })
    .eq("id", userId);
  if (error) throw error;
}

export async function promoteToDoctor(input: {
  userId: string;
  specialty: string;
  bio?: string;
  license_number?: string;
}): Promise<void> {
  // 1. Update role
  const { error: profileErr } = await supabase
    .from("profiles")
    .update({ role: "doctor" })
    .eq("id", input.userId);
  if (profileErr) throw profileErr;

  // 2. Insert doctors row
  const { error: docErr } = await supabase.from("doctors").insert({
    id: input.userId,
    specialty: input.specialty,
    bio: input.bio ?? null,
    license_number: input.license_number ?? null,
  });
  if (docErr) throw docErr;
}

export async function demoteToPatient(userId: string): Promise<void> {
  // 1. Delete doctors row first (FK)
  const { error: delErr } = await supabase
    .from("doctors")
    .delete()
    .eq("id", userId);
  if (delErr) throw delErr;

  // 2. Set role back to patient
  const { error: profileErr } = await supabase
    .from("profiles")
    .update({ role: "patient" })
    .eq("id", userId);
  if (profileErr) throw profileErr;
}

export async function updateDoctorDetails(
  userId: string,
  updates: { specialty?: string; bio?: string | null; license_number?: string | null }
): Promise<void> {
  const { error } = await supabase
    .from("doctors")
    .update(updates)
    .eq("id", userId);
  if (error) throw error;
}