import { createClient } from 'jsr:@supabase/supabase-js@2';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

// Hesabı ve ona bağlı bütün verileri kalıcı olarak siler. Kimin silineceği istekten değil, oturumdan okunur.
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  const { data: { user }, error } = await admin.auth.getUser(token);
  if (error || !user) return json({ error: 'Oturum bulunamadı. Tekrar giriş yap.' }, 401);
  const body = await req.json().catch(() => ({}));
  if (body.confirm !== 'SIL') return json({ error: 'Onay eksik.' }, 400);

  for (let i = 0; i < 200; i++) {
    const { data: files, error: le } = await admin.storage.from('media').list(user.id, { limit: 100 });
    if (le) return json({ error: 'Fotoğraflar silinemedi, tekrar dene.' }, 500);
    if (!files?.length) break;
    const { error: re } = await admin.storage.from('media').remove(files.map((f) => `${user.id}/${f.name}`));
    if (re) return json({ error: 'Fotoğraflar silinemedi, tekrar dene.' }, 500);
  }
  const { error: pe } = await admin.rpc('prepare_account_delete', { p_user: user.id });
  if (pe) return json({ error: 'Hesap silinemedi, tekrar dene.' }, 500);
  const { error: de } = await admin.auth.admin.deleteUser(user.id);
  if (de) return json({ error: 'Hesap silinemedi, tekrar dene.' }, 500);
  return json({ ok: true });
});
