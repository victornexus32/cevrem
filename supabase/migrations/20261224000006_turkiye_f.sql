-- Zamanlayıcı: haber okuyucu 30 dakikada bir, temizlik her gece. Gizli anahtar veritabanında üretilir ve dışarı çıkmaz.
create extension if not exists pg_cron;
create extension if not exists pg_net;
insert into public.private_settings (k, v) values ('cron_secret', encode(extensions.gen_random_bytes(24), 'hex')) on conflict (k) do nothing;

create or replace function public.zamanli_cagir(p_fn text) returns bigint language sql security definer set search_path = '' as $$
  select net.http_post(
    url := 'https://cwtexvsagifbbuiiyuou.supabase.co/functions/v1/' || p_fn,
    headers := jsonb_build_object('content-type', 'application/json', 'x-cron', (select v from public.private_settings where k = 'cron_secret')),
    body := '{}'::jsonb, timeout_milliseconds := 120000);
$$;
revoke all on function public.zamanli_cagir(text) from public, anon, authenticated;

select cron.schedule('haber-oku', '*/30 * * * *', $$select public.zamanli_cagir('haber-oku')$$);
select cron.schedule('temizlik', '15 3 * * *', $$select public.zamanli_cagir('temizlik')$$);
