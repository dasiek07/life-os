'use strict';
/* ==========================================================================
   SYNC — one private row per account in Supabase (table lifeos_state).
   Works offline first: every change is saved on the device, then merged
   with the server copy record-by-record (newest edit wins) and pushed.
   ========================================================================== */
const CFG = window.LIFEOS_CONFIG || {};
const Sync = {
  client: null, user: null, status: 'local', busy: false, again: false, t: 0, chan: null, err: '',
  async init() {
    if (DEMO) { this.status = 'demo'; this.paint(); return; }
    if (!CFG.supabaseUrl || !CFG.supabaseKey) { this.paint(); return; }
    try { await loadScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js'); }
    catch (e) { this.status = 'offline'; this.paint(); return; }
    this.client = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
    const { data } = await this.client.auth.getSession();
    this.setUser(data && data.session ? data.session.user : null);
    this.client.auth.onAuthStateChange((ev, session) => this.setUser(session ? session.user : null));
    addEventListener('online', () => this.pull());
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.pull(); });
  },
  setUser(u) {
    const was = this.user && this.user.id;
    this.user = u || null;
    if (this.user && this.user.id !== was) { this.subscribe(); this.pull(); }
    if (!this.user) { if (this.chan) { this.client.removeChannel(this.chan); this.chan = null; } this.status = 'local'; }
    if (DEMO) this.status = 'demo';
    this.paint(); setRefresh();
  },
  subscribe() {
    if (this.chan) this.client.removeChannel(this.chan);
    this.chan = this.client.channel('lifeos-' + this.user.id)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'lifeos_state', filter: 'user_id=eq.' + this.user.id }, p => {
        if (p.new && p.new.client !== L.dev) this.pull();
      }).subscribe();
  },
  // the demo shares the page with your data, so nothing may travel while it is on
  dirty() { if (DEMO || !this.user) return; clearTimeout(this.t); this.status = 'pending'; this.paint(); this.t = setTimeout(() => this.push(), 1200); },
  async fetchRemote() {
    const { data, error } = await this.client.from('lifeos_state').select('state,rev').eq('user_id', this.user.id).maybeSingle();
    if (error) throw error;
    return data;
  },
  apply(remote) {
    if (DEMO || !remote || !remote.state || !remote.state.recs) return false;
    const before = sig(S), merged = mergeStates(S, remote.state);
    if (sig(merged) === before) return false;
    S = merged; autoTx(); persist(); softRender(); return true;
  },
  async pull() {
    if (DEMO || !this.user) return;
    if (this.busy) { this.again = true; return; }
    this.busy = true;
    try {
      this.status = 'syncing'; this.paint();
      const remote = await this.fetchRemote();
      if (DEMO) return;
      this.apply(remote);
      const rs = remote && remote.state && remote.state.recs ? remote.state : { recs: {} };
      if (!remote || sig(mergeStates(rs, S)) !== sig(rs)) await this.push(true);
      else { this.status = 'synced'; this.err = ''; this.paint(); }
    } catch (e) { this.fail(e); }
    finally { this.busy = false; if (this.again) { this.again = false; this.push(); } }
  },
  async push(inner) {
    if (DEMO || !this.user) return;
    if (!inner) { if (this.busy) { this.again = true; return; } this.busy = true; }
    try {
      this.status = 'syncing'; this.paint();
      const remote = await this.fetchRemote();
      if (DEMO) return;
      this.apply(remote);
      gc(S); persist();
      const { error } = await this.client.from('lifeos_state').upsert({ user_id: this.user.id, state: S, client: L.dev, rev: (remote ? remote.rev || 0 : 0) + 1, saved_at: new Date().toISOString() });
      if (error) throw error;
      if (!DEMO) { this.status = 'synced'; this.err = ''; this.paint(); }
    } catch (e) { this.fail(e); }
    finally { if (!inner) { this.busy = false; if (this.again) { this.again = false; this.push(); } } }
  },
  fail(e) {
    if (DEMO) return;
    this.status = navigator.onLine ? 'error' : 'offline';
    this.err = (e && (e.message || e.error_description)) || String(e);
    if (/relation .*lifeos_state.* does not exist|lifeos_state/i.test(this.err) && /exist|schema cache/i.test(this.err)) this.err = 'The lifeos_state table is missing — run supabase/schema.sql in Supabase (see GUIDE.md).';
    this.paint(); console.warn('Life OS sync:', this.err);
  },
  paint() {
    const el = $('#syncBtn'); if (!el) return;
    const txt = { local: 'Local only', pending: 'Saving…', syncing: 'Syncing…', synced: 'Synced', offline: 'Offline', error: 'Sync problem', demo: 'Demo data' }[this.status] || '';
    el.className = 'sync s-' + this.status; $('#syncTxt').textContent = txt;
    el.title = DEMO ? 'Sample data — your own data is safe and comes back when you turn demo off' : this.user ? `Signed in as ${this.user.email}${this.err ? ' — ' + this.err : ''}` : 'Sign in to sync between your devices';
  },
  async signIn(email, pass) { const { error } = await this.client.auth.signInWithPassword({ email, password: pass }); if (error) throw error; },
  async signUp(email, pass) {
    const { data, error } = await this.client.auth.signUp({ email, password: pass, options: { emailRedirectTo: CFG.siteUrl || location.href.split('#')[0] } });
    if (error) throw error; return data;
  },
  async signOut() { await this.client.auth.signOut(); },
};
function loadScript(src) {
  return new Promise((ok, no) => { if (window.supabase) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
}
