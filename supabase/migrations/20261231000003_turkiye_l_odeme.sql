-- PayTR ile kartla ödeme: anahtarlar yalnızca yönetici tarafından girilir, private_settings'te durur,
-- hiçbir yerden geri okunmaz (yalnızca ödeme işlevleri sunucu tarafında kullanır).
create or replace function public.odeme_acik() returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.private_settings where k = 'paytr_merchant_id' and coalesce(v, '') <> '')
     and exists (select 1 from public.private_settings where k = 'paytr_merchant_key' and coalesce(v, '') <> '')
     and exists (select 1 from public.private_settings where k = 'paytr_merchant_salt' and coalesce(v, '') <> '')
$$;
grant execute on function public.odeme_acik() to anon, authenticated;

create or replace function public.my_status() returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('admin', public.is_admin(), 'tester', public.is_tester(auth.uid()), 'ok', public.account_ok(),
    'suspended', coalesce((select suspended from public.profiles where id = auth.uid()), false),
    'ready', public.platform_ready(), 'commerce', public.commerce_open(), 'odeme', public.odeme_acik())
$$;

-- ödeme açıkken seçilen günler 30 dakika, kapalıyken 48 saat tutulur
create or replace function public.reklam_ayar(p_il text) returns jsonb language sql stable security definer set search_path to '' as $$
  select '{"gun":1000,"kapasite":15,"aylik":3,"hafta":1500,"ay":5000,"one_kapasite":10}'::jsonb
    || jsonb_build_object('tutma_dk', case when public.odeme_acik() then 30 else 2880 end)
    || coalesce((select a.reklam from public.il_ayar a where a.il = p_il), '{}'::jsonb);
$$;

create or replace function public.admin_odeme_ayar(p_merchant_id text, p_key text, p_salt text, p_test boolean) returns jsonb language plpgsql security definer set search_path to '' as $$
begin
  if not public.is_admin() then raise exception 'Yetkin yok'; end if;
  if coalesce(btrim(p_merchant_id), '') <> '' then insert into public.private_settings (k, v) values ('paytr_merchant_id', btrim(p_merchant_id)) on conflict (k) do update set v = excluded.v; end if;
  if coalesce(btrim(p_key), '') <> '' then insert into public.private_settings (k, v) values ('paytr_merchant_key', btrim(p_key)) on conflict (k) do update set v = excluded.v; end if;
  if coalesce(btrim(p_salt), '') <> '' then insert into public.private_settings (k, v) values ('paytr_merchant_salt', btrim(p_salt)) on conflict (k) do update set v = excluded.v; end if;
  insert into public.private_settings (k, v) values ('paytr_test', case when p_test then '1' else '0' end) on conflict (k) do update set v = excluded.v;
  return public.admin_odeme_durum();
end $$;

create or replace function public.admin_odeme_durum() returns jsonb language plpgsql stable security definer set search_path to '' as $$
begin
  if not public.is_admin() then raise exception 'Yetkin yok'; end if;
  return jsonb_build_object('acik', public.odeme_acik(), 'test', coalesce((select v from public.private_settings where k = 'paytr_test'), '1') = '1',
    'magaza', (select left(v, 2) || repeat('•', greatest(length(v) - 2, 0)) from public.private_settings where k = 'paytr_merchant_id'));
end $$;
revoke all on function public.admin_odeme_ayar(text, text, text, boolean) from public, anon;
revoke all on function public.admin_odeme_durum() from public, anon;
grant execute on function public.admin_odeme_ayar(text, text, text, boolean) to authenticated;
grant execute on function public.admin_odeme_durum() to authenticated;
