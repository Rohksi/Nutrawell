"use client";
import { useRef, useState } from "react";
import { estimateMealAction, logMeal } from "@/app/actions/client";
import type { MealEstimate } from "@/lib/ai";

// Shrinks the photo in the browser before upload: faster and cheaper to analyse.
async function shrink(file: File): Promise<{ data: string; type: "image/jpeg" }> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1024 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  const url = canvas.toDataURL("image/jpeg", 0.82);
  return { data: url.split(",")[1], type: "image/jpeg" };
}

export function MealPhoto({ day, premium }: { day: string; premium: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<MealEstimate | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  async function onFile(f: File | undefined) {
    if (!f) return;
    setError(""); setResult(null); setSaved(false); setBusy(true);
    setPreview(URL.createObjectURL(f));
    try {
      const img = await shrink(f);
      const res = await estimateMealAction(img.data, img.type);
      if ("error" in res) setError(res.error);
      else setResult(res);
    } catch {
      setError("Couldn't read that image. Try a JPEG or PNG.");
    }
    setBusy(false);
  }

  async function saveAll() {
    if (!result) return;
    setBusy(true);
    for (const it of result.items) {
      const fd = new FormData();
      fd.set("day", day); fd.set("name", `${it.name} (${it.portion})`); fd.set("calories", String(it.calories));
      fd.set("protein", String(it.protein_g)); fd.set("carbs", String(it.carbs_g)); fd.set("fat", String(it.fat_g)); fd.set("source", "ai");
      await logMeal(fd);
    }
    setBusy(false); setSaved(true); setResult(null); setPreview(null);
  }

  if (!premium) {
    return (
      <div className="rounded-2xl border border-dashed border-gold/60 bg-gold-soft/50 p-5 text-center">
        <p className="font-semibold text-gold-deep">Snap your plate, get calories in seconds</p>
        <p className="mt-1 text-sm text-ink-muted">Photo calorie AI is part of Premium.</p>
        <a href="/me/premium" className="btn-primary btn-sm mt-3">Upgrade for ₹199/month</a>
      </div>
    );
  }

  const total = result?.items.reduce((s, i) => s + i.calories, 0) ?? 0;
  return (
    <div>
      <input ref={input} type="file" accept="image/*" capture="environment" className="sr-only" id="meal-photo" onChange={(e) => onFile(e.target.files?.[0])} />
      <label htmlFor="meal-photo" className="flex cursor-pointer flex-col items-center gap-1 rounded-2xl border-2 border-dashed border-sage/50 bg-forest-50/50 p-5 text-center hover:bg-forest-50">
        <span className="text-2xl" aria-hidden>📷</span>
        <span className="font-semibold text-forest">{busy ? "Reading your plate…" : "Snap or upload a meal photo"}</span>
        <span className="text-xs text-ink-muted">Calorie AI identifies each item and its portion</span>
      </label>
      {preview && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt="Your meal" className="mt-3 max-h-56 w-full rounded-xl object-cover" />
      )}
      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
      {saved && <p className="mt-2 text-sm font-semibold text-sage">Logged. Your totals are updated.</p>}
      {result && (
        <div className="mt-3 rounded-xl border border-line bg-white p-3">
          {result.items.length === 0 ? <p className="text-sm">{result.note}</p> : (
            <>
              <ul className="divide-y divide-line text-sm">
                {result.items.map((it, i) => (
                  <li key={i} className="flex justify-between gap-3 py-1.5"><span>{it.name} <span className="text-ink-muted">· {it.portion}</span></span><span className="tabular">{Math.round(it.calories)} kcal · {Math.round(it.protein_g)} g</span></li>
                ))}
              </ul>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-sm font-bold">{Math.round(total)} kcal <span className="font-normal text-ink-muted">({result.confidence} confidence)</span></span>
                <button onClick={saveAll} disabled={busy} className="btn-primary btn-sm">Log this meal</button>
              </div>
              <p className="mt-1 text-xs text-ink-muted">{result.note}</p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
