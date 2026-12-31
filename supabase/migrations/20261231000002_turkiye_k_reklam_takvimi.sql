-- Reklam takvimi ve öne çıkarma (31 Ara 2026, Mehmet'in tarifi)
--  * Reklam panosu: her ilde günde 15 yer, günü 1000 TL, bir firma bir takvim ayında en fazla 3 gün.
--    Firma takvimden boş günleri seçer; seçilen günler ödeme için tutulur (ödeme şirketi bağlanana kadar 48 saat, sonra 30 dakika), ödeme gelince yayına girer.
--    Ödenen reklamlar ana ekrandaki büyük panoda 15 saniye sırayla, diğer ekranlarda şerit olarak döner.
--  * Öne çıkarma: Sofra, Mekanlar, Firmalar, Ustalar bölümlerinin her birinde aynı anda en fazla 10 işletme;
--    haftalık (Pazartesi-Pazar) 1500 TL, aylık (takvim ayı) 5000 TL.
-- Fiyat ve sınırlar il_ayar.reklam içinden ile göre değiştirilebilir.

alter table public.il_ayar add column if not exists reklam jsonb not null default '{}'::jsonb;

create or replace function public.reklam_ayar(p_il text) returns jsonb language sql stable security definer set search_path to '' as $$
  select '{"gun":1000,"kapasite":15,"aylik":3,"hafta":1500,"ay":5000,"one_kapasite":10,"tutma_dk":2880}'::jsonb
    || coalesce((select a.reklam from public.il_ayar a where a.il = p_il), '{}'::jsonb);
$$;
grant execute on function public.reklam_ayar(text) to anon, authenticated;

create or replace function public.bugun_tr() returns date language sql stable set search_path to '' as $$ select (now() at time zone 'Europe/Istanbul')::date $$;

create table if not exists public.reklamlar (
  id uuid primary key default gen_random_uuid(),
  il text not null check (public.il_gecerli(il)),
  business_id uuid not null references public.businesses(id) on delete cascade,
  gunler date[] not null check (cardinality(gunler) between 1 and 3),
  baslik text check (baslik is null or char_length(baslik) <= 60),
  image_url text,
  tutar numeric not null,
  durum text not null default 'tutuldu' check (durum in ('tutuldu','odendi','iptal','iade')),
  tutma_bitis timestamptz not null default now() + interval '30 minutes',
  odeme_ref text,
  odendi_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists reklamlar_il on public.reklamlar using gin (gunler);
create index if not exists reklamlar_il2 on public.reklamlar (il, durum);
alter table public.reklamlar enable row level security;
drop policy if exists "reklam sahibi ve yonetici" on public.reklamlar;
create policy "reklam sahibi ve yonetici" on public.reklamlar for select to authenticated using (
  public.is_admin() or exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = (select auth.uid())));

create table if not exists public.one_cikarmalar (
  id uuid primary key default gen_random_uuid(),
  il text not null check (public.il_gecerli(il)),
  kategori text not null check (kategori in ('sofra','mekan','firma','usta')),
  business_id uuid not null references public.businesses(id) on delete cascade,
  donem text not null check (donem in ('hafta','ay')),
  baslangic date not null,
  bitis date not null, -- dahil değil
  tutar numeric not null,
  durum text not null default 'tutuldu' check (durum in ('tutuldu','odendi','iptal','iade')),
  tutma_bitis timestamptz not null default now() + interval '30 minutes',
  odeme_ref text,
  odendi_at timestamptz,
  created_at timestamptz not null default now(),
  check (bitis > baslangic)
);
create index if not exists one_il on public.one_cikarmalar (il, kategori, baslangic);
alter table public.one_cikarmalar enable row level security;
drop policy if exists "one sahibi ve yonetici" on public.one_cikarmalar;
create policy "one sahibi ve yonetici" on public.one_cikarmalar for select to authenticated using (
  public.is_admin() or exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = (select auth.uid())));

-- geçerli (ödenmiş ya da süresi dolmamış tutulmuş) kayıt
create or replace function public.reklam_gecerli(p_durum text, p_tutma timestamptz) returns boolean language sql stable set search_path to '' as $$
  select p_durum = 'odendi' or (p_durum = 'tutuldu' and p_tutma > now())
$$;

-- Aylık reklam takvimi: her gün için dolu yer, kapasite ve bu kullanıcının işletmesinin o gün reklamı olup olmadığı
create or replace function public.reklam_takvim(p_il text, p_ay date)
returns table (gun date, dolu int, kapasite int, benim boolean) language sql stable security definer set search_path to '' as $$
  with g as (select d::date gun from generate_series(date_trunc('month', p_ay)::date, (date_trunc('month', p_ay) + interval '1 month - 1 day')::date, interval '1 day') d)
  select g.gun,
    (select count(*)::int from public.reklamlar r where r.il = p_il and g.gun = any(r.gunler) and public.reklam_gecerli(r.durum, r.tutma_bitis)),
    (public.reklam_ayar(p_il)->>'kapasite')::int,
    exists (select 1 from public.reklamlar r join public.businesses b on b.id = r.business_id where r.il = p_il and g.gun = any(r.gunler) and public.reklam_gecerli(r.durum, r.tutma_bitis) and b.owner_id = auth.uid())
  from g order by g.gun;
$$;
grant execute on function public.reklam_takvim(text, date) to anon, authenticated;

create or replace function public.reklam_al(p_business uuid, p_gunler date[], p_baslik text default null, p_image text default null)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare b public.businesses; a jsonb; gunler date[]; d date; dolu int; ay date; adet int; id uuid; tutar numeric;
begin
  select * into b from public.businesses where id = p_business and owner_id = auth.uid() and status = 'onayli';
  if b.id is null then raise exception 'REKLAM: Yalnızca onaylı işletmeler reklam alabilir.' using errcode='P0001'; end if;
  if not public.account_ok() then raise exception 'REKLAM: Hesap onayları eksik.' using errcode='P0001'; end if;
  select array_agg(distinct x order by x) into gunler from unnest(p_gunler) x;
  if gunler is null or cardinality(gunler) not between 1 and 3 then raise exception 'REKLAM: 1 ile 3 gün arasında seçmelisin.' using errcode='P0001'; end if;
  if gunler[1] < public.bugun_tr() then raise exception 'REKLAM: Geçmiş bir gün seçilemez.' using errcode='P0001'; end if;
  if gunler[cardinality(gunler)] > public.bugun_tr() + 120 then raise exception 'REKLAM: En fazla 4 ay sonrası için reklam alınabilir.' using errcode='P0001'; end if;
  if p_baslik is not null and (public.is_abusive(p_baslik) or public.is_banned_product(p_baslik)) then raise exception 'MODERASYON: Reklam yazısı uygun değil.' using errcode='P0001'; end if;
  a := public.reklam_ayar(b.il);
  perform pg_advisory_xact_lock(hashtext('reklam' || b.il));
  foreach d in array gunler loop
    select count(*) into dolu from public.reklamlar r where r.il = b.il and d = any(r.gunler) and public.reklam_gecerli(r.durum, r.tutma_bitis);
    if dolu >= (a->>'kapasite')::int then raise exception 'REKLAM: % günü doldu, başka bir gün seç.', to_char(d, 'DD.MM.YYYY') using errcode='P0001'; end if;
    if exists (select 1 from public.reklamlar r where r.business_id = b.id and d = any(r.gunler) and public.reklam_gecerli(r.durum, r.tutma_bitis)) then
      raise exception 'REKLAM: % günü için zaten reklamın var.', to_char(d, 'DD.MM.YYYY') using errcode='P0001'; end if;
  end loop;
  -- bir firma bir takvim ayında en fazla N gün
  for ay in select distinct date_trunc('month', x)::date from unnest(gunler) x loop
    select count(*) into adet from public.reklamlar r, unnest(r.gunler) x
      where r.business_id = b.id and public.reklam_gecerli(r.durum, r.tutma_bitis) and date_trunc('month', x)::date = ay;
    adet := adet + (select count(*) from unnest(gunler) x where date_trunc('month', x)::date = ay);
    if adet > (a->>'aylik')::int then raise exception 'REKLAM: Bir ayda en fazla % gün reklam alabilirsin.', a->>'aylik' using errcode='P0001'; end if;
  end loop;
  tutar := cardinality(gunler) * (a->>'gun')::numeric;
  insert into public.reklamlar (il, business_id, gunler, baslik, image_url, tutar, tutma_bitis)
    values (b.il, b.id, gunler, nullif(btrim(coalesce(p_baslik, '')), ''), p_image, tutar, now() + make_interval(mins => (a->>'tutma_dk')::int))
    returning reklamlar.id into id;
  return jsonb_build_object('id', id, 'tutar', tutar, 'gunler', to_jsonb(gunler));
end $$;
revoke all on function public.reklam_al(uuid, date[], text, text) from public, anon;
grant execute on function public.reklam_al(uuid, date[], text, text) to authenticated;

-- Öne çıkarma takvimi: ayın her haftası ve ayın tamamı için dolu yer
create or replace function public.one_takvim(p_il text, p_kategori text, p_ay date)
returns table (donem text, baslangic date, bitis date, dolu int, kapasite int, benim boolean) language sql stable security definer set search_path to '' as $$
  with ay as (select date_trunc('month', p_ay)::date bas, (date_trunc('month', p_ay) + interval '1 month')::date son),
  donemler as (
    select 'ay'::text donem, ay.bas baslangic, ay.son bitis from ay
    union all
    select 'hafta', w::date, (w + interval '7 day')::date from ay, generate_series(date_trunc('week', ay.bas), ay.son - 1, interval '7 day') w
  )
  select d.donem, d.baslangic, d.bitis,
    -- dönemin en kalabalık günündeki öne çıkan sayısı (10'u aşmamalı)
    (select coalesce(max(c), 0)::int from (select (select count(*) from public.one_cikarmalar o where o.il = p_il and o.kategori = p_kategori
        and public.reklam_gecerli(o.durum, o.tutma_bitis) and o.baslangic <= g::date and g::date < o.bitis) c
      from generate_series(d.baslangic, d.bitis - 1, interval '1 day') g) t),
    (public.reklam_ayar(p_il)->>'one_kapasite')::int,
    exists (select 1 from public.one_cikarmalar o join public.businesses b on b.id = o.business_id where o.il = p_il and o.kategori = p_kategori
      and public.reklam_gecerli(o.durum, o.tutma_bitis) and o.baslangic < d.bitis and d.baslangic < o.bitis and b.owner_id = auth.uid())
  from donemler d order by d.donem desc, d.baslangic;
$$;
grant execute on function public.one_takvim(text, text, date) to anon, authenticated;

create or replace function public.one_al(p_business uuid, p_donem text, p_baslangic date)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare b public.businesses; a jsonb; bas date; son date; dolu int; id uuid; tutar numeric;
begin
  select * into b from public.businesses where id = p_business and owner_id = auth.uid() and status = 'onayli';
  if b.id is null then raise exception 'ONE: Yalnızca onaylı işletmeler öne çıkabilir.' using errcode='P0001'; end if;
  if b.tur not in ('sofra','mekan','firma','usta') then raise exception 'ONE: Bu işletme türü öne çıkarılamaz.' using errcode='P0001'; end if;
  if not public.account_ok() then raise exception 'ONE: Hesap onayları eksik.' using errcode='P0001'; end if;
  if p_donem = 'hafta' then bas := date_trunc('week', p_baslangic)::date; son := bas + 7;
  elsif p_donem = 'ay' then bas := date_trunc('month', p_baslangic)::date; son := (bas + interval '1 month')::date;
  else raise exception 'ONE: Dönem haftalık ya da aylık olmalı.' using errcode='P0001'; end if;
  if son <= public.bugun_tr() then raise exception 'ONE: Bu dönem geçti.' using errcode='P0001'; end if;
  if bas > public.bugun_tr() + 120 then raise exception 'ONE: En fazla 4 ay sonrası için alınabilir.' using errcode='P0001'; end if;
  a := public.reklam_ayar(b.il);
  perform pg_advisory_xact_lock(hashtext('one' || b.il || b.tur));
  if exists (select 1 from public.one_cikarmalar o where o.business_id = b.id and public.reklam_gecerli(o.durum, o.tutma_bitis) and o.baslangic < son and bas < o.bitis) then
    raise exception 'ONE: Bu dönemde zaten öne çıkıyorsun.' using errcode='P0001'; end if;
  select coalesce(max(c), 0) into dolu from (select (select count(*) from public.one_cikarmalar o where o.il = b.il and o.kategori = b.tur
      and public.reklam_gecerli(o.durum, o.tutma_bitis) and o.baslangic <= g::date and g::date < o.bitis) c
    from generate_series(greatest(bas, public.bugun_tr()), son - 1, interval '1 day') g) t;
  if dolu >= (a->>'one_kapasite')::int then raise exception 'ONE: Bu dönemde öne çıkma yeri kalmadı.' using errcode='P0001'; end if;
  tutar := case when p_donem = 'hafta' then (a->>'hafta')::numeric else (a->>'ay')::numeric end;
  insert into public.one_cikarmalar (il, kategori, business_id, donem, baslangic, bitis, tutar, tutma_bitis)
    values (b.il, b.tur, b.id, p_donem, bas, son, tutar, now() + make_interval(mins => (a->>'tutma_dk')::int)) returning one_cikarmalar.id into id;
  return jsonb_build_object('id', id, 'tutar', tutar, 'baslangic', bas, 'bitis', son);
end $$;
revoke all on function public.one_al(uuid, text, date) from public, anon;
grant execute on function public.one_al(uuid, text, date) to authenticated;

-- Bugün yayında olan reklamlar (ödenmiş) ve öne çıkanlar: herkes okur
create or replace function public.yayindaki_reklamlar(p_il text)
returns table (id uuid, business_id uuid, ad text, tur text, kategori text, logo text, baslik text, foto text) language sql stable security definer set search_path to '' as $$
  select r.id, b.id, b.name, b.tur, b.category, b.logo_url, r.baslik, coalesce(r.image_url, b.banners->0->>'image', b.logo_url)
  from public.reklamlar r join public.businesses b on b.id = r.business_id
  where r.il = p_il and r.durum = 'odendi' and public.bugun_tr() = any(r.gunler) and b.status = 'onayli' and not b.hidden
  order by r.odendi_at nulls last, r.created_at;
$$;
grant execute on function public.yayindaki_reklamlar(text) to anon, authenticated;

create or replace function public.one_cikanlar(p_il text)
returns table (business_id uuid, kategori text, bitis date) language sql stable security definer set search_path to '' as $$
  select o.business_id, o.kategori, o.bitis from public.one_cikarmalar o
  where o.il = p_il and o.durum = 'odendi' and o.baslangic <= public.bugun_tr() and public.bugun_tr() < o.bitis;
$$;
grant execute on function public.one_cikanlar(text) to anon, authenticated;

-- Görülme ve tıklama sayıları (reklam verene rapor için)
create table if not exists public.reklam_sayac (
  reklam_id uuid not null references public.reklamlar(id) on delete cascade,
  gun date not null,
  gorulme int not null default 0,
  tiklama int not null default 0,
  primary key (reklam_id, gun)
);
alter table public.reklam_sayac enable row level security;
drop policy if exists "sayac sahibi" on public.reklam_sayac;
create policy "sayac sahibi" on public.reklam_sayac for select to authenticated using (
  public.is_admin() or exists (select 1 from public.reklamlar r join public.businesses b on b.id = r.business_id where r.id = reklam_id and b.owner_id = (select auth.uid())));
create or replace function public.reklam_say(p_id uuid, p_tik boolean default false) returns void language sql security definer set search_path to '' as $$
  insert into public.reklam_sayac (reklam_id, gun, gorulme, tiklama)
  select r.id, public.bugun_tr(), case when p_tik then 0 else 1 end, case when p_tik then 1 else 0 end
  from public.reklamlar r where r.id = p_id and r.durum = 'odendi' and public.bugun_tr() = any(r.gunler)
  on conflict (reklam_id, gun) do update set gorulme = public.reklam_sayac.gorulme + excluded.gorulme, tiklama = public.reklam_sayac.tiklama + excluded.tiklama;
$$;
grant execute on function public.reklam_say(uuid, boolean) to anon, authenticated;

-- Yönetici: ödeme geldi / iptal / iade
create or replace function public.admin_reklam_durum(p_tablo text, p_id uuid, p_durum text, p_ref text default null) returns void language plpgsql security definer set search_path to '' as $$
begin
  if not public.is_admin() then raise exception 'Yetkin yok'; end if;
  if p_durum not in ('odendi','iptal','iade') then raise exception 'Geçersiz durum'; end if;
  if p_tablo = 'reklam' then
    update public.reklamlar set durum = p_durum, odeme_ref = coalesce(p_ref, odeme_ref), odendi_at = case when p_durum = 'odendi' then now() else odendi_at end where id = p_id;
  elsif p_tablo = 'one' then
    update public.one_cikarmalar set durum = p_durum, odeme_ref = coalesce(p_ref, odeme_ref), odendi_at = case when p_durum = 'odendi' then now() else odendi_at end where id = p_id;
  else raise exception 'Geçersiz tablo'; end if;
end $$;
revoke all on function public.admin_reklam_durum(text, uuid, text, text) from public, anon;
grant execute on function public.admin_reklam_durum(text, uuid, text, text) to authenticated;

-- Yönetici: bir ilin reklam ve öne çıkarma siparişleri
create or replace function public.admin_reklam_listesi(p_il text)
returns table (tablo text, id uuid, ad text, business_id uuid, aciklama text, tutar numeric, durum text, tutma_bitis timestamptz, created_at timestamptz) language plpgsql stable security definer set search_path to '' as $$
begin
  if not public.is_admin() then raise exception 'Yetkin yok'; end if;
  return query
    select 'reklam'::text, r.id, b.name, b.id, array_to_string(array(select to_char(x, 'DD.MM') from unnest(r.gunler) x), ', '), r.tutar, r.durum, r.tutma_bitis, r.created_at
      from public.reklamlar r join public.businesses b on b.id = r.business_id where r.il = p_il and r.created_at > now() - interval '120 days'
    union all
    select 'one'::text, o.id, b.name, b.id, (case o.donem when 'hafta' then 'Haftalık ' else 'Aylık ' end) || o.kategori || ' ' || to_char(o.baslangic, 'DD.MM') || '-' || to_char(o.bitis - 1, 'DD.MM'), o.tutar, o.durum, o.tutma_bitis, o.created_at
      from public.one_cikarmalar o join public.businesses b on b.id = o.business_id where o.il = p_il and o.created_at > now() - interval '120 days'
    order by 9 desc;
end $$;
revoke all on function public.admin_reklam_listesi(text) from public, anon;
grant execute on function public.admin_reklam_listesi(text) to authenticated;

-- Sahibin kendi siparişini vazgeçmesi (yalnızca ödenmemişken)
create or replace function public.reklam_vazgec(p_tablo text, p_id uuid) returns void language plpgsql security definer set search_path to '' as $$
begin
  if p_tablo = 'reklam' then
    update public.reklamlar r set durum = 'iptal' where r.id = p_id and r.durum = 'tutuldu' and exists (select 1 from public.businesses b where b.id = r.business_id and b.owner_id = auth.uid());
  elsif p_tablo = 'one' then
    update public.one_cikarmalar o set durum = 'iptal' where o.id = p_id and o.durum = 'tutuldu' and exists (select 1 from public.businesses b where b.id = o.business_id and b.owner_id = auth.uid());
  end if;
end $$;
revoke all on function public.reklam_vazgec(text, uuid) from public, anon;
grant execute on function public.reklam_vazgec(text, uuid) to authenticated;

-- Süresi dolan tutmaları iptal et (temizlik işi çağırır)
create or replace function public.reklam_tutma_temizle() returns int language sql security definer set search_path to '' as $$
  with a as (update public.reklamlar set durum = 'iptal' where durum = 'tutuldu' and tutma_bitis < now() returning 1),
       b as (update public.one_cikarmalar set durum = 'iptal' where durum = 'tutuldu' and tutma_bitis < now() returning 1)
  select ((select count(*) from a) + (select count(*) from b))::int;
$$;
revoke all on function public.reklam_tutma_temizle() from public, anon, authenticated;

-- (k3) Öne çıkarma yalnızca henüz başlamamış dönemler için alınabilir; tam fiyatla yarım dönem satılmaz.
-- one_al içinde: if bas < public.bugun_tr() then raise exception 'ONE: Bu dönem başladı, sonraki bir dönemi seç.'
