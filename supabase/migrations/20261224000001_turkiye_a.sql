-- Çevrem 2.0: 81 il ayrı ekran, modüller, reklam panoları
create or replace function public.il_gecerli(k text) returns boolean language sql immutable set search_path to '' as $$
  select k ~ '^(0[1-9]|[1-7][0-9]|8[01])$' $$;

-- 1) İl kolonları
alter table public.profiles add column il text check (il is null or public.il_gecerli(il));
alter table public.businesses add column il text check (il is null or public.il_gecerli(il)),
  add column tur text not null default 'firma' check (tur in ('sofra','mekan','firma','usta')),
  add column ilce text, add column one_until timestamptz;
alter table public.posts add column il text check (il is null or public.il_gecerli(il));
alter table public.stories add column il text check (il is null or public.il_gecerli(il));
create index on public.businesses (il, tur);
create index on public.posts (il, created_at desc);
create index on public.stories (il, expires_at);

-- paylaşımın ili yazarın seçtiği ilden gelir; işletme check-in'i işletmenin ilidir
create or replace function public.set_post_il() returns trigger language plpgsql security definer set search_path to '' as $$
begin
  if new.business_id is not null then select il into new.il from public.businesses where id = new.business_id; end if;
  if new.il is null then select il into new.il from public.profiles where id = new.author_id; end if;
  if new.il is null then raise exception 'IL: Önce ilini seç.' using errcode='P0001'; end if;
  return new;
end $$;
create trigger posts_il before insert on public.posts for each row execute function public.set_post_il();
create trigger stories_il before insert on public.stories for each row execute function public.set_post_il();

-- 2) İl ayarları (modüller, fiyatlar) — herkes okur, yalnız yönetici yazar
create table public.il_ayar (
  il text primary key check (public.il_gecerli(il)),
  moduller jsonb,
  pano jsonb not null default '{"1":1499,"3":3999,"7":8499}',
  ana_pano numeric not null default 49900,
  kapasite int not null default 5 check (kapasite between 0 and 50),
  one_fiyat numeric,
  updated_at timestamptz not null default now()
);
alter table public.il_ayar enable row level security;
create policy "il_ayar okunur" on public.il_ayar for select using (true);
create policy "il_ayar yonetici" on public.il_ayar for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- 3) Reklam panoları
create table public.panolar (
  id uuid primary key default gen_random_uuid(),
  il text not null check (public.il_gecerli(il)),
  business_id uuid not null references public.businesses(id) on delete cascade,
  baslik text not null check (char_length(baslik) between 3 and 60),
  image_url text,
  ana boolean not null default false,
  baslangic date not null,
  gun int not null check (gun in (1,3,7)),
  tutar numeric not null default 0,
  durum text not null default 'odeme' check (durum in ('odeme','onay','yayinda','red','iptal')),
  not_ text,
  created_at timestamptz not null default now()
);
alter table public.panolar enable row level security;
create index on public.panolar (il, baslangic);
create policy "pano yayinda okunur" on public.panolar for select using (
  (durum = 'yayinda' and baslangic <= (now() at time zone 'Europe/Istanbul')::date and (now() at time zone 'Europe/Istanbul')::date < baslangic + gun)
  or public.is_admin() or exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = (select auth.uid())));
create policy "pano yonetici" on public.panolar for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- doluluk: bir gün için o ildeki aktif pano sayısı
create or replace function public.pano_doluluk(p_il text, p_bas date, p_gun int, p_ana boolean default false)
returns table (gun date, dolu int, kapasite int) language sql stable security definer set search_path to '' as $$
  select d::date, (select count(*)::int from public.panolar p where p.il = p_il and p.ana = p_ana and p.durum in ('odeme','onay','yayinda')
      and p.baslangic <= d::date and d::date < p.baslangic + p.gun),
    case when p_ana then 1 else coalesce((select kapasite from public.il_ayar where il = p_il), 5) end
  from generate_series(p_bas, p_bas + p_gun - 1, interval '1 day') d $$;

-- talep: fiyat ve yer sunucuda hesaplanır, ödeme alınana kadar 'odeme' durumunda bekler
create or replace function public.pano_talep(p_business uuid, p_baslik text, p_image text, p_bas date, p_gun int, p_ana boolean)
returns uuid language plpgsql security definer set search_path to '' as $$
declare b public.businesses; a public.il_ayar; fiyat numeric; id uuid;
begin
  select * into b from public.businesses where id = p_business and owner_id = auth.uid() and status = 'onayli';
  if b.id is null then raise exception 'PANO: Yalnızca onaylı işletmeler reklam verebilir.' using errcode='P0001'; end if;
  if not public.account_ok() then raise exception 'PANO: Hesap onayları eksik.' using errcode='P0001'; end if;
  if p_bas <= (now() at time zone 'Europe/Istanbul')::date then raise exception 'PANO: Başlangıç en erken yarın olabilir.' using errcode='P0001'; end if;
  if p_ana then p_gun := 7; elsif p_gun not in (1,3,7) then raise exception 'PANO: Süre 1, 3 ya da 7 gün olmalı.' using errcode='P0001'; end if;
  if public.is_abusive(p_baslik) or public.is_banned_product(p_baslik) then raise exception 'MODERASYON: Reklam yazısı uygun değil.' using errcode='P0001'; end if;
  perform pg_advisory_xact_lock(hashtext('pano' || b.il || p_ana::text));
  if exists (select 1 from public.pano_doluluk(b.il, p_bas, p_gun, p_ana) x where x.dolu >= x.kapasite) then
    raise exception 'PANO: Seçtiğin günlerde yer kalmadı.' using errcode='P0001'; end if;
  select * into a from public.il_ayar where il = b.il;
  fiyat := case when p_ana then coalesce(a.ana_pano, 49900) else coalesce((a.pano->>p_gun::text)::numeric, (('{"1":1499,"3":3999,"7":8499}'::jsonb)->>p_gun::text)::numeric) end;
  insert into public.panolar (il, business_id, baslik, image_url, ana, baslangic, gun, tutar)
    values (b.il, b.id, btrim(p_baslik), p_image, p_ana, p_bas, p_gun, fiyat) returning panolar.id into id;
  return id;
end $$;

create or replace function public.pano_karar(p_id uuid, p_durum text, p_not text default null) returns void language plpgsql security definer set search_path to '' as $$
begin
  if not public.is_admin() then raise exception 'Yetki yok'; end if;
  if p_durum not in ('onay','yayinda','red','iptal') then raise exception 'Geçersiz durum'; end if;
  update public.panolar set durum = p_durum, not_ = p_not where id = p_id;
end $$;

-- öne çıkarma süresi yalnız yönetici tarafından verilir
create or replace function public.protect_one() returns trigger language plpgsql set search_path to '' as $$
begin
  if (select auth.role()) = 'authenticated' and not public.is_admin() then
    if tg_op = 'INSERT' then new.one_until := null; else new.one_until := old.one_until; new.il := coalesce(old.il, new.il); end if;
  end if;
  return new;
end $$;
create trigger businesses_one before insert or update on public.businesses for each row execute function public.protect_one();
