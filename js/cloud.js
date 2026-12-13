/* Shared cloud storage (Supabase).
   - Accounts: Supabase Auth (email + password). Passwords never go into the shared data.
   - Data: one JSON document in table app_state (row id 'main'), readable by everyone (guests browse),
     writable only by signed-in users, saved with a version check so two people cannot overwrite each other.
   - Live: every open page gets new versions through Supabase Realtime.
   If Supabase cannot be reached, the app keeps working on this device only. */
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const URL = 'https://sokoghkzavyattmfxvrs.supabase.co';
const KEY = 'sb_publishable_YHEGpvGuzRbiMQZOlU6r7Q_yOSWJffr'; // publishable key: safe in the browser, access is limited by row level security

export const sb = createClient(URL, KEY, { auth: { persistSession: true, autoRefreshToken: true } });
export let online = false;
let version = 0;

// Read the shared document. Returns { data, version } or null when there is none yet or the network fails.
export async function fetchState() {
  try {
    const { data, error } = await sb.from('app_state').select('data,version').eq('id', 'main').maybeSingle();
    if (error) throw error;
    online = true;
    if (!data) return null;
    version = data.version;
    return { data: data.data, version: data.version };
  } catch (e) { console.warn('Cloud read failed, working on this device only.', e); online = false; return null; }
}

// Save the whole document if nobody saved a newer one meanwhile. Returns 'ok', 'conflict', 'signed-out' or 'offline'.
export async function pushState(doc) {
  const { data: s } = await sb.auth.getSession();
  if (!s.session) return 'signed-out';
  try {
    const { data, error } = await sb.rpc('save_state', { p_data: doc, p_expected: version });
    if (error) throw error;
    if (data == null) return 'conflict';
    version = Number(data); online = true;
    return 'ok';
  } catch (e) { console.warn('Cloud save failed.', e); online = false; return 'offline'; }
}

// Call onChange(data, version) when someone else saves.
export function watch(onChange) {
  sb.channel('app_state').on('postgres_changes', { event: '*', schema: 'public', table: 'app_state', filter: 'id=eq.main' }, p => {
    const row = p.new; if (!row || !row.version || row.version <= version) return;
    version = row.version; onChange(row.data, row.version);
  }).subscribe();
}
export const currentVersion = () => version;

// ---------- accounts ----------
export async function authSignUp(email, password) {
  const { data, error } = await sb.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + location.pathname.replace(/[^/]*$/, '') + 'app.html#/login' } });
  if (error) return { ok: false, error: error.message };
  return { ok: true, needsConfirm: !data.session, userId: data.user?.id };
}
export async function authSignIn(email, password) {
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) return { ok: false, error: /confirm/i.test(error.message) ? 'Confirm your email first: open the link we sent you, then sign in.' : 'Email or password is incorrect.' };
  return { ok: true, email: data.user.email };
}
export async function authSignOut() { try { await sb.auth.signOut(); } catch (e) { } }
export async function authEmail() { const { data } = await sb.auth.getSession(); return data.session?.user?.email || null; }
export async function authChangePassword(password) { const { error } = await sb.auth.updateUser({ password }); return error ? { ok: false, error: error.message } : { ok: true }; }
