// Ajoute les cours de clôture manquants, en euros, dans reglages/bourse. L'action suivie (« symbole ») est dans la base.
// Appelée seulement par le minuteur de la base (en-tête x-minuteur).
import { createClient } from "npm:@supabase/supabase-js@2";

const rep = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status, headers: { "Content-Type": "application/json" } });
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const ok = <T>({ data, error }: { data: T; error: unknown }) => { if (error) throw error; return data; };
const json = async (u: string) => {
  const r = await fetch(u, { headers: { "User-Agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`${new URL(u).hostname} ${r.status}`);
  return r.json();
};

// clôtures en dollars, sans la séance en cours
async function clotures(symbole: string) {
  const r = (await json(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbole)}?range=1mo&interval=1d`)).chart.result[0];
  if (r.meta.currency !== "USD") throw new Error("devise inattendue");
  const jour = (t: number) => new Date((t + r.meta.gmtoffset) * 1000).toISOString().slice(0, 10);
  const seance = r.meta.currentTradingPeriod.regular, ouverte = Date.now() / 1000 < seance.end + 900 ? jour(seance.start) : "";
  const l: [string, number][] = r.timestamp.map((t: number, i: number) => [jour(t), r.indicators.quote[0].close[i]]);
  return l.filter(([d, x]) => d !== ouverte && Number.isFinite(x) && x > 0);
}

Deno.serve(async (req) => {
  try {
    const c = ok(await sb.from("cles_envoi").select("minuteur").eq("id", 1).single())!;
    if (req.method !== "POST" || req.headers.get("x-minuteur") !== c.minuteur) return rep({ erreur: "refusé" }, 401);
    const bilan = [];
    for (const doc of ok(await sb.from("documents").select("proprietaire,donnees").eq("collection", "reglages").eq("id", "bourse"))!) {
      const { symbole, jours = {} } = doc.donnees;
      if (!symbole) continue;
      const dernier = Object.keys(jours).sort().pop() || "", neufs = (await clotures(symbole)).filter(([d]) => d > dernier);
      if (neufs.length) {
        // taux de la Banque centrale européenne, celui du jour ou le dernier connu avant
        const depart = new Date(Date.parse(neufs[0][0]) - 7 * 864e5).toISOString().slice(0, 10);
        const taux = (await json(`https://api.frankfurter.dev/v1/${depart}..?base=USD&symbols=EUR`)).rates, dates = Object.keys(taux).sort();
        for (const [d, x] of neufs) {
          const t = dates.filter((q) => q <= d).pop();
          if (t) jours[d] = Math.round(x * taux[t].EUR * 100) / 100;
        }
        ok(await sb.from("documents").update({ donnees: { ...doc.donnees, jours, maj: Date.now() } }).eq("proprietaire", doc.proprietaire).eq("collection", "reglages").eq("id", "bourse"));
      }
      bilan.push(neufs.map(([d]) => d));
    }
    return rep({ bilan });
  } catch (e) {
    console.error((e as Error).message);
    return rep({ erreur: (e as Error).message }, 500);
  }
});
