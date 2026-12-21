import { requireSupabase } from "./supabase";
import type { MemoryCategory } from "../types/ecosystem";

export type SupabaseMemory = {
  id: string; user_id: string; title: string; content: string;
  category: MemoryCategory; created_at: string; updated_at: string;
};
export type SupabaseSkill = {
  id: string; user_id: string; name: string; description: string;
  trigger_phrase: string; enabled: boolean; created_at: string; updated_at: string;
};
function assertUser(userId: string) {
  if (!userId) throw new Error("A signed-in Supabase user is required.");
}

export async function listSupabaseMemories(userId: string): Promise<SupabaseMemory[]> {
  assertUser(userId);
  const { data, error } = await requireSupabase().from("user_memories").select("*")
    .eq("user_id", userId).order("updated_at", { ascending: false }).limit(50);
  if (error) throw error;
  return data ?? [];
}
export async function createSupabaseMemory(userId: string, input: {
  title: string; content: string; category: MemoryCategory;
}): Promise<string> {
  assertUser(userId);
  const { data, error } = await requireSupabase().from("user_memories").insert({
    user_id: userId, title: input.title.trim().slice(0,120),
    content: input.content.trim().slice(0,1000), category: input.category,
  }).select("id").single();
  if (error) throw error;
  return data.id;
}
export async function deleteSupabaseMemory(userId: string, memoryId: string): Promise<void> {
  assertUser(userId);
  const { error } = await requireSupabase().from("user_memories").delete()
    .eq("id", memoryId).eq("user_id", userId);
  if (error) throw error;
}
export async function listSupabaseSkills(userId: string): Promise<SupabaseSkill[]> {
  assertUser(userId);
  const { data, error } = await requireSupabase().from("user_skills").select("*")
    .eq("user_id", userId).order("created_at", { ascending: true }).limit(100);
  if (error) throw error;
  return data ?? [];
}
export async function createSupabaseSkill(userId: string, input: {
  name: string; description: string; triggerPhrase: string; enabled: boolean;
}): Promise<string> {
  assertUser(userId);
  const { data, error } = await requireSupabase().from("user_skills").insert({
    user_id: userId, name: input.name.trim().slice(0,80),
    description: input.description.trim().slice(0,280),
    trigger_phrase: input.triggerPhrase.trim().slice(0,80), enabled: Boolean(input.enabled),
  }).select("id").single();
  if (error) throw error;
  return data.id;
}
export async function setSupabaseSkillEnabled(userId: string, skillId: string, enabled: boolean): Promise<void> {
  assertUser(userId);
  const { error } = await requireSupabase().from("user_skills").update({
    enabled, updated_at: new Date().toISOString(),
  }).eq("id", skillId).eq("user_id", userId);
  if (error) throw error;
}
export async function deleteSupabaseSkill(userId: string, skillId: string): Promise<void> {
  assertUser(userId);
  const { error } = await requireSupabase().from("user_skills").delete()
    .eq("id", skillId).eq("user_id", userId);
  if (error) throw error;
}
