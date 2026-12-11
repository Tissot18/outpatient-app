import { supabase } from "./supabase";

export interface DoctorRow {
  id: string;
  full_name: string;
  email: string | null;
  specialty: string;
  bio: string | null;
  license_number: string | null;
}

export async function fetchDoctors(): Promise<DoctorRow[]> {
  // 1. Get the doctor rows (id, specialty, bio, license)
  const { data: docRows, error: docErr } = await supabase
    .from("doctors")
    .select("id, specialty, bio, license_number");

  if (docErr) {
    console.error("fetchDoctors error:", docErr);
    throw docErr;
  }

  const rows = docRows ?? [];
  if (rows.length === 0) return [];

  // 2. Look up the profile names in one query
  const ids = rows.map((r: any) => r.id);
  const { data: profRows, error: profErr } = await supabase
    .from("profiles")
    .select("id, full_name, email")
    .in("id", ids);

  if (profErr) {
    console.error("fetchDoctors profiles error:", profErr);
    throw profErr;
  }

  const nameMap: Record<string, { name: string; email: string | null }> = {};
  for (const p of profRows ?? []) {
    nameMap[p.id] = {
      name: p.full_name || p.email || p.id.slice(0, 8),
      email: p.email ?? null,
    };
  }

  // 3. Merge
  return rows.map((r: any) => ({
    id: r.id,
    specialty: r.specialty,
    bio: r.bio,
    license_number: r.license_number,
    full_name: nameMap[r.id]?.name ?? "Unknown doctor",
    email: nameMap[r.id]?.email ?? null,
  }));
}