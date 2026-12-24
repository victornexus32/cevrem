import { createClient } from 'jsr:@supabase/supabase-js@2';

// Her gün çalışır: yalnızca saklama süresi dolmuş kayıtları siler. Parametre almaz, tekrar çağrılması zararsızdır.
Deno.serve(async (req) => {
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  const { data: ayar } = await admin.from('private_settings').select('v').eq('k', 'cron_secret').maybeSingle();
  if (!ayar?.v || req.headers.get('x-cron') !== ayar.v) return new Response('yetkisiz', { status: 401 });
  const { data, error } = await admin.rpc('purge_old');
  if (error) return new Response('hata', { status: 500 });
  const paths = ((data as string[]) || []).map((u) => u.split('/object/public/media/')[1]).filter(Boolean);
  if (paths.length) await admin.storage.from('media').remove(paths);
  return new Response('tamam');
});
