// Life OS – sends push notifications while the app is closed.
// Supabase → Edge Functions → Deploy a new function → Via Editor → name: lifeos-push → paste → Deploy.
// "Verify JWT" can stay ON: the app and the schedule send the public key, and the schedule also proves itself with its own secret.
// The keys make themselves on the first run and stay in the database, out of reach of every user.
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });
// messages only ever go to the push services of the browsers
const HOSTS = /(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com|push\.apple\.com)$/;
const allowed = (u: string) => { try { const x = new URL(u); return x.protocol === "https:" && HOSTS.test(x.hostname); } catch { return false; } };

async function config() {
  const { data, error } = await sb.from("lifeos_push_config").select("*").eq("id", 1).single();
  if (error) throw error;
  if (!data.public_key || !data.private_key) {
    const k = webpush.generateVAPIDKeys();
    // only the first run may write the keys, a second one at the same moment reads them back
    await sb.from("lifeos_push_config").update({ public_key: k.publicKey, private_key: k.privateKey }).eq("id", 1).is("public_key", null);
    const again = await sb.from("lifeos_push_config").select("*").eq("id", 1).single();
    if (again.error) throw again.error;
    return again.data as { public_key: string; private_key: string; cron_secret: string };
  }
  return data as { public_key: string; private_key: string; cron_secret: string };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const cfg = await config();
    if (new URL(req.url).searchParams.has("vapid")) return json({ publicKey: cfg.public_key });
    if (req.headers.get("x-lifeos-cron") !== cfg.cron_secret) return json({ error: "forbidden" }, 403);

    webpush.setVapidDetails("https://dasiek07.github.io/life-os/", cfg.public_key, cfg.private_key);
    // mark first, then send: a slow run can never send the same message twice
    const { data: due, error } = await sb.from("lifeos_due").update({ sent: true })
      .eq("sent", false).lte("fire_at", new Date().toISOString()).select("*");
    if (error) throw error;
    let sent = 0, removed = 0;
    const fresh = (due || []).filter((r) => Date.now() - Date.parse(r.fire_at) < 30 * 60_000);
    if (fresh.length) {
      const { data: devs, error: e2 } = await sb.from("lifeos_devices").select("*").in("user_id", [...new Set(fresh.map((r) => r.user_id))]).eq("active", true);
      if (e2) throw e2;
      const jobs = fresh.flatMap((r) => (devs || []).filter((d) => d.user_id === r.user_id && d.kinds.includes(r.kind) && allowed(d.endpoint)).map((d) => ({ r, d })));
      await Promise.all(jobs.map(async ({ r, d }) => {
        try {
          await webpush.sendNotification({ endpoint: d.endpoint, keys: { p256dh: d.p256dh, auth: d.auth } },
            JSON.stringify({ title: r.title, body: r.body, url: r.url, tag: r.id, kind: r.kind }), { TTL: 1800, urgency: "high" });
          sent++;
        } catch (e) {
          const code = (e as { statusCode?: number }).statusCode;
          if (code === 404 || code === 410) { await sb.from("lifeos_devices").delete().eq("endpoint", d.endpoint); removed++; }
        }
      }));
    }
    await sb.from("lifeos_due").delete().lt("fire_at", new Date(Date.now() - 2 * 86_400_000).toISOString());
    return json({ ok: true, due: due?.length || 0, sent, removed });
  } catch (e) {
    return json({ error: String((e as Error).message || e) }, 500);
  }
});
