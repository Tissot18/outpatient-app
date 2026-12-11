import { supabase } from "./supabase";
import type { Profile } from "./auth";

export async function updateProfile(
  id: string,
  updates: {
    full_name?: string;
    phone?: string | null;
    date_of_birth?: string | null;
    address?: string | null;
  }
): Promise<Profile> {
  const { data, error } = await supabase
    .from("profiles")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("updateProfile error:", error);
    throw error;
  }
  return data as Profile;
}