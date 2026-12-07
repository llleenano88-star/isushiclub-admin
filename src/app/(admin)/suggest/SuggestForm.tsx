"use client";

import { useMemo, useState, useTransition } from "react";
import { useToast } from "@/components/Toast";
import { saveSuggest } from "@/actions/suggest";

export type SuggestProduct = { id: string; name: string; price: number; image: string | null; available: boolean; hasOptions: boolean };

export function SuggestForm({ products, initialIds }: { products: SuggestProduct[]; initialIds: string[] }) {
  const toast = useToast();
  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const [ids, setIds] = useState<string[]>(initialIds.filter((id) => byId.has(id)));
  const [q, setQ] = useState("");
  const [pending, startTransition] = useTransition();

  const free = useMemo(() => {
    const s = q.trim().toLowerCase();
    return products.filter((p) => !ids.includes(p.id) && (!s || p.name.toLowerCase().includes(s))).slice(0, 50);
  }, [products, ids, q]);

  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= ids.length) return;
    const a = [...ids];
    [a[i], a[j]] = [a[j], a[i]];
    setIds(a);
  };

  function save() {
    startTransition(async () => {
      const res = await saveSuggest(ids);
      if (!res.ok) toast(res.error, "error");
      else toast("Сохранено");
    });
  }

  const thumb = (p: SuggestProduct) =>
    p.image ? (
      <div className="h-10 w-10 shrink-0 rounded bg-slate-100 bg-cover bg-center" style={{ backgroundImage: `url(${p.image})` }} />
    ) : (
      <div className="grid h-10 w-10 shrink-0 place-items-center rounded bg-slate-100 text-slate-400">🍣</div>
    );

  return (
    <div className="grid max-w-5xl gap-6 lg:grid-cols-2">
      <div className="rounded-lg border border-slate-200 bg-white p-5">
        <h2 className="mb-1 text-lg font-semibold text-slate-800">Показываются в корзине ({ids.length})</h2>
        <p className="mb-3 text-xs text-slate-500">Порядок — как в ленте на сайте, слева направо.</p>
        {ids.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">Пока пусто — лента в корзине не показывается. Добавьте блюда справа.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {ids.map((id, i) => {
              const p = byId.get(id)!;
              return (
                <li key={id} className="flex items-center gap-3 py-2">
                  {thumb(p)}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-slate-800">{p.name}</div>
                    <div className="text-xs text-slate-500">
                      {p.price > 0 ? `от ${p.price} ₽` : "без цены"}
                      {!p.available && <span className="ml-2 text-amber-600">нет в наличии — на сайте скрыто</span>}
                      {p.hasOptions && <span className="ml-2 text-amber-600">с выбором опций — на сайте скрыто</span>}
                    </div>
                  </div>
                  <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="btn disabled:opacity-30" aria-label="Выше">↑</button>
                  <button type="button" onClick={() => move(i, 1)} disabled={i === ids.length - 1} className="btn disabled:opacity-30" aria-label="Ниже">↓</button>
                  <button type="button" onClick={() => setIds(ids.filter((x) => x !== id))} className="btn" aria-label="Убрать">✕</button>
                </li>
              );
            })}
          </ul>
        )}
        <div className="mt-4 flex justify-end">
          <button type="button" onClick={save} disabled={pending} className="btn btn-primary disabled:opacity-50">{pending ? "Сохранение…" : "Сохранить"}</button>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-5">
        <h2 className="mb-3 text-lg font-semibold text-slate-800">Добавить блюдо</h2>
        <input className="input mb-3 w-full" placeholder="Поиск по названию" value={q} onChange={(e) => setQ(e.target.value)} />
        {free.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">Ничего не найдено</p>
        ) : (
          <ul className="max-h-[28rem] divide-y divide-slate-100 overflow-y-auto">
            {free.map((p) => (
              <li key={p.id} className="flex items-center gap-3 py-2">
                {thumb(p)}
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-slate-800">{p.name}</div>
                  <div className="text-xs text-slate-500">{p.price > 0 ? `от ${p.price} ₽` : "без цены"}</div>
                </div>
                <button type="button" onClick={() => setIds([...ids, p.id])} disabled={ids.length >= 20} className="btn disabled:opacity-30">+ Добавить</button>
              </li>
            ))}
          </ul>
        )}
        {ids.length >= 20 && <p className="mt-2 text-xs text-amber-600">Максимум 20 блюд</p>}
      </div>
    </div>
  );
}
