import { createClient } from 'jsr:@supabase/supabase-js@2';

// Her gün çalışır: yalnızca saklama süresi dolmuş kayıtları siler. Parametre almaz, tekrar çağrılması zararsızdır.
Deno.serve(async () => {
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  const { data, error } = await admin.rpc('purge_old');
  if (error) return new Response('hata', { status: 500 });
  const paths = ((data as string[]) || []).map((u) => u.split('/object/public/media/')[1]).filter(Boolean);
  if (paths.length) await admin.storage.from('media').remove(paths);
  return new Response('tamam');
});
