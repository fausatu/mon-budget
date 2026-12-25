// Envoie les rappels sur les appareils abonnés. Deux appels possibles :
// - le minuteur de la base (en-tête x-minuteur) : envoie les rappels du jour ;
// - la personne connectée : envoie un essai sur ses propres appareils.
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";
import { Buffer } from "node:buffer";
import { timingSafeEqual } from "node:crypto";

const ORIGINE = "https://fausatu.github.io";
const entetes = {
  "Access-Control-Allow-Origin": ORIGINE,
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};
const rep = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status, headers: entetes });
const SERVICES = [/^web\.push\.apple\.com$/, /^fcm\.googleapis\.com$/, /\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/];

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const ok = <T>({ data, error }: { data: T; error: unknown }) => { if (error) throw error; return data; };

async function cles() {
  const lit = async () => ok(await sb.from("cles_envoi").select("publique,privee,minuteur").eq("id", 1).single())!;
  let c = await lit();
  if (!c.publique) {
    const n = webpush.generateVAPIDKeys();
    ok(await sb.from("cles_envoi").update({ publique: n.publicKey, privee: n.privateKey }).eq("id", 1).is("publique", null));
    c = await lit();
  }
  return c;
}

type Abo = { endpoint: string; p256dh: string; auth: string };
type Message = { id: string; titre: string; texte: string; lien: string };
async function envoie(abos: Abo[], m: Message, c: { publique: string; privee: string }) {
  let recus = 0;
  const codes: number[] = [];
  for (const a of abos) {
    try {
      if (!SERVICES.some((s) => s.test(new URL(a.endpoint).hostname))) { codes.push(0); continue; }
      const d = webpush.generateRequestDetails({ endpoint: a.endpoint, keys: { p256dh: a.p256dh, auth: a.auth } }, JSON.stringify(m), {
        vapidDetails: { subject: "mailto:rappels@example.com", publicKey: c.publique, privateKey: c.privee }, TTL: 43200, contentEncoding: "aes128gcm",
      });
      const r = await fetch(d.endpoint, { method: "POST", headers: d.headers as Record<string, string>, body: new Uint8Array(d.body as Buffer) });
      await r.body?.cancel();
      codes.push(r.status);
      if (r.ok) recus++;
      // l'appareil a retiré les rappels : on l'oublie
      else if (r.status === 404 || r.status === 410) await sb.from("abonnements").delete().eq("endpoint", a.endpoint);
    } catch (e) { console.error("envoi", (e as Error).message); codes.push(0); }
  }
  return { recus, codes };
}
const appareils = async (personne?: string) => {
  let q = sb.from("abonnements").select("endpoint,p256dh,auth");
  if (personne) q = q.eq("personne", personne);
  return ok(await q) as Abo[];
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: entetes });
  if (req.method !== "POST") return rep({ erreur: "refusé" }, 405);
  try {
    const c = await cles(), secret = req.headers.get("x-minuteur");
    if (secret) {
      const a = Buffer.from(secret), b = Buffer.from(c.minuteur);
      if (a.length !== b.length || !timingSafeEqual(a, b)) return rep({ erreur: "refusé" }, 401);
      const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).map((x) => [x.type, x.value]));
      const jour = `${p.year}-${p.month}-${p.day}`, h = +p.hour, abos = await appareils(), bilan = [];
      const l = ok(await sb.from("rappels").select("*").lte("heure", h).gte("heure", h - 3))!;
      const fin = new Date(Date.UTC(+p.year, +p.month, 0)).getUTCDate();
      for (const r of l) {
        if (Math.min(r.jour, fin) !== +p.day || r.dernier && r.dernier >= jour) continue;
        const e = await envoie(abos, { id: r.id, titre: r.titre, texte: r.texte, lien: r.lien }, c);
        if (e.recus) ok(await sb.from("rappels").update({ dernier: jour }).eq("id", r.id));
        bilan.push({ id: r.id, ...e });
      }
      return rep({ bilan });
    }
    const jeton = (req.headers.get("authorization") || "").replace(/^Bearer /i, "");
    const { data } = await sb.auth.getUser(jeton);
    if (!data?.user) return rep({ erreur: "refusé" }, 401);
    if (!ok(await sb.from("acces").select("personne").eq("personne", data.user.id)).length) return rep({ erreur: "refusé" }, 403);
    return rep(await envoie(await appareils(data.user.id), { id: "essai", titre: "Ça marche", texte: "Tes rappels arriveront ici.", lien: "./" }, c));
  } catch (e) {
    console.error((e as Error).message);
    return rep({ erreur: "raté" }, 500);
  }
});
