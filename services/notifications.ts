import { supabase } from "./supabase";

export interface NotificationRow {
  id: string;
  user_id: string;
  title: string;
  body: string | null;
  link: string | null;
  read: boolean;
  created_at: string;
}

export async function fetchNotifications(): Promise<NotificationRow[]> {
  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(20);

  if (error) {
    console.error("fetchNotifications error:", error);
    throw error;
  }
  return (data ?? []) as NotificationRow[];
}

export async function markAsRead(id: string): Promise<void> {
  const { error } = await supabase
    .from("notifications")
    .update({ read: true })
    .eq("id", id);
  if (error) throw error;
}

export async function markAllAsRead(): Promise<void> {
  const { error } = await supabase
    .from("notifications")
    .update({ read: true })
    .eq("read", false);
  if (error) throw error;
}

export async function createNotification(input: {
  user_id: string;
  title: string;
  body?: string;
  link?: string;
}): Promise<void> {
  const { error } = await supabase.from("notifications").insert({
    user_id: input.user_id,
    title: input.title,
    body: input.body ?? null,
    link: input.link ?? null,
  });
  if (error) {
    console.error("createNotification error:", error);
    throw error;
  }
}