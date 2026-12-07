"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase/server";

// «Ещё что-нибудь?» в корзине сайта: список id блюд меню (по порядку) в site_settings.cart_suggest
export async function saveSuggest(ids: string[]) {
  await requireAdmin();
  const clean = Array.from(new Set((Array.isArray(ids) ? ids : []).map((x) => String(x).trim()).filter(Boolean)));
  if (clean.length > 20) return { ok: false as const, error: "Не больше 20 блюд" };

  const { error } = await createServiceClient()
    .from("site_settings")
    .upsert([{ key: "cart_suggest", value: clean }], { onConflict: "key" });
  if (error) return { ok: false as const, error: error.message };

  revalidatePath("/suggest");
  return { ok: true as const };
}
