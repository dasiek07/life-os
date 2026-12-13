// Sync server (Supabase) — the same project as Listo, so the same account works.
// The publishable/anon key is public by design: the database rules (RLS) let every
// account read and write only its own row. Never put the "service_role" key here.
window.LIFEOS_CONFIG = {
  supabaseUrl: 'https://rymgdbonnfrzlsyfdsgb.supabase.co',
  supabaseKey: 'sb_publishable_qhCnlZ-73yDz5fT8tFaHwQ_cef_Gg_h',
  siteUrl: 'https://dasiek07.github.io/life-os/',
};
