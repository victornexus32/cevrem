-- Çevrem 2.0: il içerikleri
-- yardımcı: yazar ya da yönetici
create or replace function public.ben_veya_yonetici(u uuid) returns boolean language sql stable security definer set search_path to '' as $$
  select u = auth.uid() or public.is_admin() $$;
create or replace function public.isletme_sahibi(b uuid) returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.businesses where id = b and owner_id = auth.uid() and status = 'onayli') $$;

-- 1) Kampanyalar: QR kupon ve damga kartı
create table public.kampanyalar (
  id uuid primary key default gen_random_uuid(),
  il text not null check (public.il_gecerli(il)),
  business_id uuid not null references public.businesses(id) on delete cascade,
  tip text not null check (tip in ('kupon','damga')),
  oran int check (oran between 5 and 90),
  damga_sayi int check (damga_sayi between 3 and 20),
  baslik text not null check (char_length(baslik) between 3 and 80),
  son date not null,
  aktif boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.kampanyalar enable row level security;
create index on public.kampanyalar (il, son);
create policy "kampanya okunur" on public.kampanyalar for select using (aktif or public.isletme_sahibi(business_id) or public.is_admin());
create policy "kampanya sahip ekler" on public.kampanyalar for insert to authenticated with check (public.isletme_sahibi(business_id) and il = (select il from public.businesses where id = business_id));
create policy "kampanya sahip gunceller" on public.kampanyalar for update to authenticated using (public.isletme_sahibi(business_id) or public.is_admin());
create policy "kampanya sahip siler" on public.kampanyalar for delete to authenticated using (public.isletme_sahibi(business_id) or public.is_admin());

create table public.kampanya_kullanim (
  kampanya_id uuid references public.kampanyalar(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  damga int not null default 0,
  kullanildi timestamptz,
  updated_at timestamptz not null default now(),
  primary key (kampanya_id, user_id)
);
alter table public.kampanya_kullanim enable row level security;
create policy "kullanim kendi" on public.kampanya_kullanim for select to authenticated using (user_id = (select auth.uid()) or exists (select 1 from public.kampanyalar k where k.id = kampanya_id and public.isletme_sahibi(k.business_id)));

-- QR: 30 saniyelik dilimle imzalanır; ekran görüntüsü kısa sürede geçersiz olur
insert into public.private_settings (k, v) values ('qr_secret', encode(extensions.gen_random_bytes(32), 'hex')) on conflict (k) do nothing;
create or replace function public.kampanya_qr(p_kampanya uuid) returns text language plpgsql stable security definer set search_path to '' as $$
declare dilim bigint := floor(extract(epoch from now()) / 30); s text;
begin
  if auth.uid() is null then raise exception 'Giriş gerekli'; end if;
  select v into s from public.private_settings where k = 'qr_secret';
  return 'CVRM1.' || p_kampanya || '.' || auth.uid() || '.' || dilim || '.' || left(encode(extensions.hmac(p_kampanya::text || auth.uid()::text || dilim::text, s, 'sha256'), 'hex'), 20);
end $$;
create or replace function public.kampanya_okut(p_kod text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare p text[] := string_to_array(p_kod, '.'); k public.kampanyalar; s text; d bigint; u public.kampanya_kullanim;
begin
  if array_length(p, 1) <> 5 or p[1] <> 'CVRM1' then raise exception 'QR: Geçersiz kod.' using errcode='P0001'; end if;
  select * into k from public.kampanyalar where id = p[2]::uuid;
  if k.id is null or not public.isletme_sahibi(k.business_id) then raise exception 'QR: Bu kod senin işletmene ait değil.' using errcode='P0001'; end if;
  d := p[4]::bigint;
  if abs(floor(extract(epoch from now()) / 30) - d) > 1 then raise exception 'QR: Kodun süresi doldu, müşteri ekranı yenilesin.' using errcode='P0001'; end if;
  select v into s from public.private_settings where k = 'qr_secret';
  if left(encode(extensions.hmac(p[2] || p[3] || d::text, s, 'sha256'), 'hex'), 20) <> p[5] then raise exception 'QR: Geçersiz kod.' using errcode='P0001'; end if;
  if not k.aktif or k.son < (now() at time zone 'Europe/Istanbul')::date then raise exception 'QR: Kampanya sona ermiş.' using errcode='P0001'; end if;
  insert into public.kampanya_kullanim (kampanya_id, user_id) values (k.id, p[3]::uuid) on conflict do nothing;
  select * into u from public.kampanya_kullanim where kampanya_id = k.id and user_id = p[3]::uuid for update;
  if k.tip = 'kupon' then
    if u.kullanildi is not null then raise exception 'QR: Bu kupon daha önce kullanılmış.' using errcode='P0001'; end if;
    update public.kampanya_kullanim set kullanildi = now(), updated_at = now() where kampanya_id = k.id and user_id = u.user_id;
    return jsonb_build_object('tip', 'kupon', 'oran', k.oran);
  end if;
  if u.updated_at > now() - interval '30 seconds' and u.damga > 0 then raise exception 'QR: Bu damga az önce verildi.' using errcode='P0001'; end if;
  if u.damga + 1 >= k.damga_sayi then
    update public.kampanya_kullanim set damga = 0, updated_at = now() where kampanya_id = k.id and user_id = u.user_id;
    return jsonb_build_object('tip', 'damga', 'bedava', true);
  end if;
  update public.kampanya_kullanim set damga = u.damga + 1, updated_at = now() where kampanya_id = k.id and user_id = u.user_id;
  return jsonb_build_object('tip', 'damga', 'damga', u.damga + 1, 'hedef', k.damga_sayi);
end $$;

-- 2) İlanlar: pazar, kariyer, kayıp/bulundu
create table public.ilanlar (
  id uuid primary key default gen_random_uuid(),
  il text not null check (public.il_gecerli(il)),
  tur text not null check (tur in ('pazar','kariyer','kayip')),
  author_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  baslik text not null check (char_length(baslik) between 3 and 80),
  aciklama text check (char_length(aciklama) <= 1000),
  fiyat numeric check (fiyat >= 0),
  image_url text,
  ilce text,
  durum text check (durum in ('Kayıp','Bulundu')),
  firma text, calisma text, maas text,
  kapali boolean not null default false,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.ilanlar enable row level security;
create index on public.ilanlar (il, tur, created_at desc);
create policy "ilan okunur" on public.ilanlar for select using ((not hidden and not kapali and not public.blocked_with(author_id)) or public.ben_veya_yonetici(author_id));
create policy "ilan ekle" on public.ilanlar for insert to authenticated with check (author_id = (select auth.uid()) and public.account_ok());
create policy "ilan guncelle" on public.ilanlar for update to authenticated using (public.ben_veya_yonetici(author_id));
create policy "ilan sil" on public.ilanlar for delete to authenticated using (public.ben_veya_yonetici(author_id));
create or replace function public.check_ilan() returns trigger language plpgsql set search_path to '' as $$
begin
  if public.is_bad_text(new.baslik || ' ' || coalesce(new.aciklama,'')) then raise exception 'MODERASYON: İlanda uygunsuz ifade ya da açık telefon numarası var. İletişim uygulama içi mesajla olur.' using errcode='P0001'; end if;
  if new.tur = 'pazar' and public.is_banned_product(new.baslik || ' ' || coalesce(new.aciklama,'')) then raise exception 'MODERASYON: Alkol, tütün, ilaç, silah, bahis ve taklit ürünler satılamaz.' using errcode='P0001'; end if;
  if (select auth.role()) = 'authenticated' and tg_op = 'UPDATE' and not public.is_admin() then new.hidden := old.hidden; new.author_id := old.author_id; new.il := old.il; end if;
  return new;
end $$;
create trigger ilan_check before insert or update on public.ilanlar for each row execute function public.check_ilan();
create trigger ilan_rate before insert on public.ilanlar for each row execute function public.rate_limit('5');

create table public.basvurular (
  ilan_id uuid references public.ilanlar(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade default auth.uid(),
  ad text not null check (char_length(ad) between 2 and 60),
  telefon text not null check (telefon ~ '^[0-9 +()]{10,20}$'),
  notu text check (char_length(notu) <= 600),
  created_at timestamptz not null default now(),
  primary key (ilan_id, user_id)
);
alter table public.basvurular enable row level security;
create policy "basvuru goren" on public.basvurular for select to authenticated using (user_id = (select auth.uid()) or exists (select 1 from public.ilanlar i where i.id = ilan_id and i.author_id = (select auth.uid())) or public.is_admin());
create policy "basvuru ekle" on public.basvurular for insert to authenticated with check (user_id = (select auth.uid()) and public.account_ok() and exists (select 1 from public.ilanlar i where i.id = ilan_id and i.tur = 'kariyer'));
create policy "basvuru geri al" on public.basvurular for delete to authenticated using (user_id = (select auth.uid()));

-- 3) Etkinlikler (işletmeler ve yönetim ekler)
create table public.etkinlikler (
  id uuid primary key default gen_random_uuid(),
  il text not null check (public.il_gecerli(il)),
  author_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  business_id uuid references public.businesses(id) on delete cascade,
  tur text not null check (tur in ('Konser','Tiyatro','Festival','Atölye','Söyleşi','Spor','Sergi','Diğer')),
  baslik text not null check (char_length(baslik) between 3 and 90),
  yer text not null, tarih timestamptz not null, fiyat numeric not null default 0 check (fiyat >= 0),
  aciklama text, image_url text, kaynak_url text,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.etkinlikler enable row level security;
create index on public.etkinlikler (il, tarih);
create policy "etkinlik okunur" on public.etkinlikler for select using (not hidden or public.ben_veya_yonetici(author_id));
create policy "etkinlik ekle" on public.etkinlikler for insert to authenticated with check (author_id = (select auth.uid()) and (public.is_admin() or (business_id is not null and public.isletme_sahibi(business_id) and il = (select il from public.businesses where id = business_id))));
create policy "etkinlik guncelle" on public.etkinlikler for update to authenticated using (public.ben_veya_yonetici(author_id));
create policy "etkinlik sil" on public.etkinlikler for delete to authenticated using (public.ben_veya_yonetici(author_id));

-- 4) Haberler: RSS ile toplanır, yalnız başlık + kısa özet + bağlantı
create table public.haber_kaynaklari (
  id uuid primary key default gen_random_uuid(),
  il text not null check (public.il_gecerli(il)),
  ad text not null, rss_url text not null unique, resmi boolean not null default false, aktif boolean not null default true,
  son_okuma timestamptz, son_hata text
);
alter table public.haber_kaynaklari enable row level security;
create policy "kaynak okunur" on public.haber_kaynaklari for select using (true);
create policy "kaynak yonetici" on public.haber_kaynaklari for all to authenticated using (public.is_admin()) with check (public.is_admin());
create table public.haberler (
  id uuid primary key default gen_random_uuid(),
  il text not null check (public.il_gecerli(il)),
  kaynak_id uuid references public.haber_kaynaklari(id) on delete cascade,
  kaynak text not null, baslik text not null, ozet text, link text not null unique, yayin timestamptz not null default now(),
  gizli boolean not null default false
);
alter table public.haberler enable row level security;
create index on public.haberler (il, yayin desc);
create policy "haber okunur" on public.haberler for select using (not gizli or public.is_admin());
create policy "haber yonetici" on public.haberler for update to authenticated using (public.is_admin());

-- 5) Resmi bilgiler (yönetim girer, her kaydın kaynağı yazılır)
create table public.kurumlar (
  id uuid primary key default gen_random_uuid(),
  il text not null check (public.il_gecerli(il)),
  grup text not null, ad text not null, telefon text, adres text, web text, kaynak_url text, sira int not null default 100
);
alter table public.kurumlar enable row level security;
create policy "kurum okunur" on public.kurumlar for select using (true);
create policy "kurum yonetici" on public.kurumlar for all to authenticated using (public.is_admin()) with check (public.is_admin());

create table public.nobetci_eczaneler (
  id uuid primary key default gen_random_uuid(),
  il text not null check (public.il_gecerli(il)),
  tarih date not null, ilce text, ad text not null, adres text, telefon text, kaynak_url text
);
alter table public.nobetci_eczaneler enable row level security;
create index on public.nobetci_eczaneler (il, tarih);
create policy "eczane okunur" on public.nobetci_eczaneler for select using (true);
create policy "eczane yonetici" on public.nobetci_eczaneler for all to authenticated using (public.is_admin()) with check (public.is_admin());

create table public.hatlar (
  id uuid primary key default gen_random_uuid(),
  il text not null check (public.il_gecerli(il)),
  no text not null, ad text not null, duraklar jsonb not null default '[]', seferler jsonb not null default '[]', kaynak_url text
);
alter table public.hatlar enable row level security;
create policy "hat okunur" on public.hatlar for select using (true);
create policy "hat yonetici" on public.hatlar for all to authenticated using (public.is_admin()) with check (public.is_admin());

create table public.gezi (
  id uuid primary key default gen_random_uuid(),
  il text not null check (public.il_gecerli(il)),
  ad text not null, aciklama text, image_url text, kaynak_url text, sira int not null default 100
);
alter table public.gezi enable row level security;
create policy "gezi okunur" on public.gezi for select using (true);
create policy "gezi yonetici" on public.gezi for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- 6) Kan çağrıları: yalnız yönetimin yetkilendirdiği hastane / Kızılay hesapları açar
create table public.kan_yetkili (user_id uuid primary key references public.profiles(id) on delete cascade, kurum text not null, il text not null);
alter table public.kan_yetkili enable row level security;
create policy "kan yetkili yonetici" on public.kan_yetkili for all to authenticated using (public.is_admin()) with check (public.is_admin());
create table public.kan_cagrilari (
  id uuid primary key default gen_random_uuid(),
  il text not null check (public.il_gecerli(il)),
  author_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  grup text not null check (grup in ('A Rh+','A Rh-','B Rh+','B Rh-','AB Rh+','AB Rh-','0 Rh+','0 Rh-')),
  hastane text not null, unite int not null check (unite between 1 and 20),
  aciliyet text not null check (aciliyet in ('Normal','Acil','Çok acil')),
  aktif boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.kan_cagrilari enable row level security;
create policy "kan okunur" on public.kan_cagrilari for select using (aktif or public.ben_veya_yonetici(author_id));
create policy "kan ekle" on public.kan_cagrilari for insert to authenticated with check (author_id = (select auth.uid()) and exists (select 1 from public.kan_yetkili y where y.user_id = (select auth.uid()) and y.il = kan_cagrilari.il));
create policy "kan guncelle" on public.kan_cagrilari for update to authenticated using (public.ben_veya_yonetici(author_id));
create table public.kan_gonullu (
  cagri_id uuid references public.kan_cagrilari(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade default auth.uid(),
  telefon text not null check (telefon ~ '^[0-9 +()]{10,20}$'),
  created_at timestamptz not null default now(),
  primary key (cagri_id, user_id)
);
alter table public.kan_gonullu enable row level security;
create policy "gonullu goren" on public.kan_gonullu for select to authenticated using (user_id = (select auth.uid()) or exists (select 1 from public.kan_cagrilari c where c.id = cagri_id and c.author_id = (select auth.uid())));
create policy "gonullu ol" on public.kan_gonullu for insert to authenticated with check (user_id = (select auth.uid()) and public.account_ok());
create policy "gonullu vazgec" on public.kan_gonullu for delete to authenticated using (user_id = (select auth.uid()));
create or replace function public.kan_sayilari(p_il text) returns table (cagri_id uuid, n int) language sql stable security definer set search_path to '' as $$
  select g.cagri_id, count(*)::int from public.kan_gonullu g join public.kan_cagrilari c on c.id = g.cagri_id where c.il = p_il group by g.cagri_id $$;

-- 7) Anketler (yönetim açar, herkes bir kez oy verir)
create table public.anketler (
  id uuid primary key default gen_random_uuid(),
  il text not null check (public.il_gecerli(il)),
  soru text not null, secenekler jsonb not null, aktif boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.anketler enable row level security;
create policy "anket okunur" on public.anketler for select using (aktif or public.is_admin());
create policy "anket yonetici" on public.anketler for all to authenticated using (public.is_admin()) with check (public.is_admin());
create table public.anket_oylari (
  anket_id uuid references public.anketler(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade default auth.uid(),
  secim int not null check (secim between 0 and 9),
  primary key (anket_id, user_id)
);
alter table public.anket_oylari enable row level security;
create policy "oy kendi" on public.anket_oylari for select to authenticated using (user_id = (select auth.uid()));
create policy "oy ver" on public.anket_oylari for insert to authenticated with check (user_id = (select auth.uid()) and public.account_ok());
create or replace function public.anket_sonuc(p_il text) returns table (anket_id uuid, secim int, n int) language sql stable security definer set search_path to '' as $$
  select o.anket_id, o.secim, count(*)::int from public.anket_oylari o join public.anketler a on a.id = o.anket_id where a.il = p_il group by 1, 2 $$;

-- 8) Şikâyet türleri genişler
alter table public.reports drop constraint reports_target_type_check;
alter table public.reports add constraint reports_target_type_check check (target_type in ('post','comment','profile','business','product','message','story','ilan','etkinlik'));

create or replace function public.set_hidden(p_type text, p_id uuid, p_hidden boolean) returns void language plpgsql security definer set search_path to '' as $$
begin
  if p_type = 'post' then update public.posts set hidden = p_hidden where id = p_id;
  elsif p_type = 'story' then update public.stories set hidden = p_hidden where id = p_id;
  elsif p_type = 'comment' then update public.comments set hidden = p_hidden where id = p_id;
  elsif p_type = 'product' then update public.products set hidden = p_hidden where id = p_id;
  elsif p_type = 'ilan' then update public.ilanlar set hidden = p_hidden where id = p_id;
  elsif p_type = 'etkinlik' then update public.etkinlikler set hidden = p_hidden where id = p_id;
  elsif p_type = 'business' then update public.businesses set hidden = p_hidden where id = p_id and not is_demo; end if;
end $$;
revoke all on function public.set_hidden(text,uuid,boolean) from public, anon, authenticated;
create or replace function public.after_report() returns trigger language plpgsql security definer set search_path to '' as $$
begin
  if new.target_type in ('post','story','comment','product','ilan','etkinlik') and (new.reason = 'cocuk' or
     (select count(*) from public.reports r where r.target_type = new.target_type and r.target_id = new.target_id and r.status = 'acik') >= 3) then
    perform public.set_hidden(new.target_type, new.target_id, true);
  end if;
  return new;
end $$;
