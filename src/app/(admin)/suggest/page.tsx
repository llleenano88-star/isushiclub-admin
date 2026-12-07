import { requireAdmin } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase/server";
import { SuggestForm, type SuggestProduct } from "./SuggestForm";

export const dynamic = "force-dynamic";

export default async function SuggestPage() {
  await requireAdmin();
  const db = createServiceClient();
  const [prods, set] = await Promise.all([
    db.from("products").select("*").order("name", { ascending: true }),
    db.from("site_settings").select("value").eq("key", "cart_suggest").maybeSingle(),
  ]);

  let raw: unknown = (set.data as any)?.value;
  if (typeof raw === "string") { try { raw = JSON.parse(raw); } catch { raw = []; } }
  const ids = (Array.isArray(raw) ? raw : []).map((x) => String(x));

  const products: SuggestProduct[] = ((prods.data ?? []) as any[]).map((p) => {
    const prices = (Array.isArray(p.variants) ? p.variants : []).map((v: any) => Number(v?.price)).filter((n: number) => Number.isFinite(n) && n > 0);
    return {
      id: String(p.id),
      name: String(p.name ?? ""),
      price: prices.length ? Math.min(...prices) : 0,
      image: p.image_url ? String(p.image_url) : null,
      available: p.is_available !== false,
      hasOptions: Array.isArray(p.options) && p.options.length > 0,
    };
  });

  return (
    <div>
      <h1 className="mb-1 text-2xl font-semibold text-slate-800">Ещё что-нибудь</h1>
      <p className="mb-4 max-w-2xl text-sm text-slate-500">
        Блюда из меню, которые показываются в корзине под заказом отдельной лентой «Ещё что-нибудь?». Клиент листает их вбок и добавляет одним нажатием.
        Это не «Доп. товары»: здесь обычные блюда меню (напитки, десерты, соусы и т.д.).
      </p>
      {prods.error ? (
        <div className="rounded-md bg-red-50 p-4 text-sm text-red-700">Не удалось загрузить блюда: {prods.error.message}</div>
      ) : (
        <SuggestForm products={products} initialIds={ids} />
      )}
    </div>
  );
}
