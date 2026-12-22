-- Çevrem: mağaza ve mevzuat hazırlığı

-- 1) Platform bilgisi (uygulamanın sahibi). Boşken gerçek kayıt/sipariş kapalıdır.
create table public.platform_info (
  id int primary key default 1 check (id = 1),
  owner_name text not null default '', owner_kind text not null default 'esnaf' check (owner_kind in ('esnaf','sirket')),
  tax_no text not null default '', tax_office text not null default '', mersis text not null default '',
  address text not null default '', email text not null default '', phone text not null default '', kep text not null default '',
  show_demo boolean not null default true,
  terms_version text not null default '2026-12', kvkk_version text not null default '2026-12',
  updated_at timestamptz not null default now()
);
insert into public.platform_info default values;
alter table public.platform_info enable row level security;
create policy "platform readable" on public.platform_info for select using (true);

create table public.admins (user_id uuid primary key references public.profiles(id) on delete cascade);
alter table public.admins enable row level security;
create table public.testers (user_id uuid primary key references public.profiles(id) on delete cascade);
alter table public.testers enable row level security;
create table public.private_settings (k text primary key, v text not null);
alter table public.private_settings enable row level security;
revoke all on public.admins, public.testers, public.private_settings from anon, authenticated;
insert into public.private_settings values ('test_code', upper(substr(replace(gen_random_uuid()::text,'-',''),1,8)));

create table public.user_consents (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('terms','kvkk','adult')),
  version text not null, accepted_at timestamptz not null default now(),
  unique (user_id, kind, version)
);
alter table public.user_consents enable row level security;
create policy "own consents read" on public.user_consents for select to authenticated using (user_id = (select auth.uid()));

alter table public.profiles add column suspended boolean not null default false;

-- 2) Yardımcı fonksiyonlar
create or replace function public.platform_ready() returns boolean language sql stable security definer set search_path to '' as $$
  select owner_name <> '' and tax_no <> '' and address <> '' and email <> '' and phone <> '' from public.platform_info where id = 1 $$;

create or replace function public.is_admin() returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.admins where user_id = auth.uid()) $$;

create or replace function public.is_tester(u uuid) returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.testers where user_id = u) or exists (select 1 from public.admins where user_id = u) $$;

create or replace function public.account_ok() returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and not p.suspended)
    and (select count(*) from public.user_consents c, public.platform_info i where c.user_id = auth.uid()
      and ((c.kind='terms' and c.version=i.terms_version) or (c.kind='kvkk' and c.version=i.kvkk_version) or (c.kind='adult' and c.version='18'))) = 3 $$;

create or replace function public.commerce_open() returns boolean language sql stable security definer set search_path to '' as $$
  select public.platform_ready() or public.is_tester(auth.uid()) $$;

create or replace function public.blocked_with(u uuid) returns boolean language sql stable security definer set search_path to '' as $$
  select u is not null and auth.uid() is not null and exists (select 1 from public.blocks
    where (blocker_id = auth.uid() and blocked_id = u) or (blocker_id = u and blocked_id = auth.uid())) $$;

create or replace function public.my_status() returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('admin', public.is_admin(), 'tester', public.is_tester(auth.uid()), 'ok', public.account_ok(),
    'suspended', coalesce((select suspended from public.profiles where id = auth.uid()), false),
    'ready', public.platform_ready(), 'commerce', public.commerce_open()) $$;

create or replace function public.accept_legal(p_terms text, p_kvkk text, p_adult boolean) returns void language plpgsql security definer set search_path to '' as $$
declare i public.platform_info;
begin
  if auth.uid() is null then raise exception 'Giriş gerekli'; end if;
  select * into i from public.platform_info where id = 1;
  if p_adult is not true then raise exception 'KAYIT: Çevrem 18 yaş ve üzeri içindir.'; end if;
  if p_terms is distinct from i.terms_version or p_kvkk is distinct from i.kvkk_version then raise exception 'KAYIT: Metinler güncellendi, sayfayı yenileyip tekrar dene.'; end if;
  insert into public.user_consents (user_id, kind, version) values (auth.uid(),'terms',i.terms_version),(auth.uid(),'kvkk',i.kvkk_version),(auth.uid(),'adult','18') on conflict do nothing;
end $$;

-- 3) Kayıt: onaylar sunucuda zorunlu
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path to '' as $$
declare i public.platform_info; m jsonb := coalesce(new.raw_user_meta_data,'{}'::jsonb); test boolean;
begin
  select * into i from public.platform_info where id = 1;
  test := upper(btrim(coalesce(m->>'test_code',''))) = (select v from public.private_settings where k = 'test_code');
  if not public.platform_ready() and not test then raise exception 'KAYIT_KAPALI'; end if;
  if coalesce(m->>'adult','') <> 'true' or m->>'terms' is distinct from i.terms_version or m->>'kvkk' is distinct from i.kvkk_version then raise exception 'ONAY_EKSIK'; end if;
  insert into public.profiles (id, role, full_name, avatar_color) values (new.id,
    case when m->>'role' = 'business' then 'business' else 'customer' end,
    left(coalesce(nullif(btrim(m->>'full_name'),''), 'Kullanıcı'), 60),
    (array['#C2410C','#0F766E','#7C3AED','#BE185D','#1D4ED8','#A16207','#15803D'])[1 + floor(random()*7)::int]);
  insert into public.user_consents (user_id, kind, version) values (new.id,'terms',i.terms_version),(new.id,'kvkk',i.kvkk_version),(new.id,'adult','18');
  if test then insert into public.testers values (new.id); end if;
  return new;
end $$;

-- 4) Metin denetimi: kelime bazlı ("klasik", "götür" gibi masum kelimeler takılmaz)
create or replace function public.tr_lower(t text) returns text language sql immutable set search_path to '' as $$
  select lower(translate(coalesce(t,''), 'İIŞĞÜÖÇ', 'iışğüöç')) $$;

create or replace function public.is_abusive(t text) returns boolean language sql immutable set search_path to '' as $$
  select public.tr_lower(t) ~ '\m(salak|aptal|gerizekal[ıi]|geri zekal[ıi]|mal herif|beyinsiz|[şs]erefsiz|haysiyetsiz|namussuz|orospu|pezevenk|kahpe|yav[şs]ak|amk|amına|amina|aq|sik(eyim|erim|tir|tim|ik|iş|ti|iyim)?|piç|ibne|pu[şs]t|göt(ün|lek|üne|veren)?|[şs]i[şs]ko|hayvan herif|öldürürüm|seni öldür|gebertirim|seni bulurum|kafana sıkar|evini yakar|canını yakar|pişman ederim)(ler|lar|sin|sın|siniz|sınız|im|ım|un|ün|in|ın|e|i|u|ü)?\M' $$;

create or replace function public.is_bad_text(t text) returns boolean language sql immutable set search_path to '' as $$
  select public.is_abusive(t)
    or public.tr_lower(t) ~ '\m(numaran[ıi] ver|numara ver|adresin ne|adresini ver|nere?de oturuyorsun|evin nerede|yaln[ıi]z m[ıi]s[ıi]n|dm at|dmden yaz|özelden yaz|sevgilin var m[ıi]|bulu[şs]al[ıi]m m[ıi])\M'
    or public.tr_lower(t) ~ '(\d[\s\-\.]?){10,}' $$;

create or replace function public.moderate_text() returns trigger language plpgsql set search_path to '' as $$
declare biz boolean := false;
begin
  if tg_table_name in ('posts','stories') then biz := (to_jsonb(new)->>'business_id') is not null and coalesce(to_jsonb(new)->>'kind','business') = 'business'; end if;
  if (biz and public.is_abusive(new.text)) or (not biz and public.is_bad_text(new.text)) then
    raise exception 'MODERASYON: Hakaret, tehdit, taciz veya kişisel bilgi isteyen içeriklere izin verilmiyor.' using errcode='P0001';
  end if;
  return new;
end $$;

create or replace function public.is_banned_product(t text) returns boolean language sql immutable set search_path to '' as $$
  select public.tr_lower(t) ~ '\m(sigara|tütün|puro|nargile|vape|e-sigara|elektronik sigara|iqos|rakı|bira|viski|votka|şarap|cin tonik|tekila|likör|alkollü|ilaç|antibiyotik|reçeteli|ruhsatsız|silah|tabanca|mermi|bahis|kumar|uyuşturucu|esrar|kenevir|viagra|taklit|replika)(lar|ler|sı|si|ları|leri|ı|i)?\M' $$;

create or replace function public.check_product() returns trigger language plpgsql security definer set search_path to '' as $$
begin
  if exists (select 1 from public.businesses where id = new.business_id and category = 'Eczane' and not is_demo) then
    raise exception 'MODERASYON: Eczaneler uygulamada ürün listeleyemez. İlaç satışı ve tanıtımı mevzuata aykırıdır.' using errcode='P0001'; end if;
  if public.is_banned_product(new.name || ' ' || coalesce(new.description,'') || ' ' || new.section) then
    raise exception 'MODERASYON: Alkol, tütün, ilaç, silah, bahis ve taklit ürünler listelenemez.' using errcode='P0001'; end if;
  if public.is_abusive(new.name || ' ' || coalesce(new.description,'')) then raise exception 'MODERASYON: Uygunsuz ifade var.' using errcode='P0001'; end if;
  return new;
end $$;
create trigger products_check before insert or update of name, description, section on public.products for each row execute function public.check_product();

create or replace function public.check_profile_text() returns trigger language plpgsql set search_path to '' as $$
begin
  if public.is_abusive(new.full_name || ' ' || coalesce(new.bio,'')) then raise exception 'MODERASYON: Ad veya tanıtımda uygunsuz ifade var.' using errcode='P0001'; end if;
  if (select auth.role()) = 'authenticated' and tg_op = 'UPDATE' then new.suspended := old.suspended; new.full_name := left(new.full_name,60); new.bio := left(new.bio,200); end if;
  return new;
end $$;
create trigger profiles_text before insert or update on public.profiles for each row execute function public.check_profile_text();

-- hız sınırı
create or replace function public.rate_limit() returns trigger language plpgsql security definer set search_path to '' as $$
declare n int; col text := case when tg_table_name='messages' then 'sender_id' when tg_table_name='orders' then 'customer_id' when tg_table_name='reports' then 'reporter_id' else 'author_id' end;
begin
  if auth.uid() is null then return new; end if;
  execute format('select count(*) from public.%I where %I = $1 and created_at > now() - interval ''10 minutes''', tg_table_name, col) into n using auth.uid();
  if n >= tg_argv[0]::int then raise exception 'MODERASYON: Çok hızlı gidiyorsun, birkaç dakika sonra tekrar dene.' using errcode='P0001'; end if;
  return new;
end $$;
create trigger posts_rate before insert on public.posts for each row execute function public.rate_limit('10');
create trigger stories_rate before insert on public.stories for each row execute function public.rate_limit('10');
create trigger comments_rate before insert on public.comments for each row execute function public.rate_limit('30');
create trigger messages_rate before insert on public.messages for each row execute function public.rate_limit('80');
create trigger orders_rate before insert on public.orders for each row execute function public.rate_limit('8');
create trigger reports_rate before insert on public.reports for each row execute function public.rate_limit('20');

-- 5) İşletme doğrulama ve satıcı bilgileri
alter table public.businesses add column status text not null default 'bekliyor' check (status in ('bekliyor','onayli','red','askida')),
  add column status_note text not null default '', add column hidden boolean not null default false;
update public.businesses set status = 'onayli' where is_demo;
create unique index businesses_name_unique on public.businesses (public.tr_lower(btrim(name))) where not is_demo;

create table public.business_legal (
  business_id uuid primary key references public.businesses(id) on delete cascade,
  kind text not null check (kind in ('esnaf','sirket')),
  legal_name text not null check (char_length(btrim(legal_name)) between 3 and 150),
  tax_no text not null check (tax_no ~ '^\d{10}$'), tax_office text not null check (btrim(tax_office) <> ''),
  mersis text not null default '' check (mersis = '' or mersis ~ '^\d{16}$'),
  address text not null check (char_length(btrim(address)) >= 10), email text not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone text not null check (char_length(regexp_replace(phone,'\D','','g')) between 10 and 13), kep text not null default '',
  agreement_version text not null, agreement_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check (kind = 'esnaf' or mersis <> '')
);
alter table public.business_legal enable row level security;
create policy "legal owner read" on public.business_legal for select to authenticated using (public.is_admin() or exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = (select auth.uid())));
create policy "legal owner insert" on public.business_legal for insert to authenticated with check (exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = (select auth.uid())));
create policy "legal owner update" on public.business_legal for update to authenticated using (exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = (select auth.uid()))) with check (exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = (select auth.uid())));

create or replace function public.legal_changed() returns trigger language plpgsql security definer set search_path to '' as $$
begin
  new.updated_at := now();
  if tg_op = 'UPDATE' then new.agreement_at := old.agreement_at; end if;
  update public.businesses set status = 'bekliyor', status_note = '' where id = new.business_id and status <> 'askida';
  return new;
end $$;
create trigger business_legal_changed before insert or update on public.business_legal for each row execute function public.legal_changed();

create or replace function public.protect_business_insert() returns trigger language plpgsql security definer set search_path to '' as $$
begin
  if (select auth.role()) = 'authenticated' then
    if not public.commerce_open() then raise exception 'KAYIT: İşletme kaydı henüz açılmadı.' using errcode='P0001'; end if;
    new.plan := 'trial'; new.trial_ends_at := now() + interval '90 days'; new.sponsor_until := null; new.sponsor_reach_km := 15;
    new.is_demo := false; new.status := 'bekliyor'; new.status_note := ''; new.hidden := false;
    if new.category = 'Eczane' then new.showcase_only := true; new.delivers := false; new.pickup := false; end if;
    if public.is_abusive(concat_ws(' ', new.name, new.tagline, new.about)) or public.is_banned_product(concat_ws(' ', new.name, new.tagline)) then
      raise exception 'MODERASYON: İşletme adında uygunsuz ifade ya da yasaklı ürün var.' using errcode='P0001'; end if;
  end if;
  return new;
end $$;

create or replace function public.protect_business_billing() returns trigger language plpgsql set search_path to '' as $$
begin
  -- pg_trigger_depth: legal_changed gibi iç güncellemeler durum alanını değiştirebilir
  if (select auth.role()) = 'authenticated' and current_user = 'authenticated' then
    new.plan := old.plan; new.trial_ends_at := old.trial_ends_at; new.sponsor_until := old.sponsor_until; new.sponsor_reach_km := old.sponsor_reach_km;
    new.is_demo := old.is_demo; new.owner_id := old.owner_id; new.status := old.status; new.status_note := old.status_note; new.hidden := old.hidden;
    new.category := old.category;
    if old.category = 'Eczane' then new.showcase_only := true; new.delivers := false; new.pickup := false; end if;
  end if;
  if public.is_abusive(concat_ws(' ', new.name, new.tagline, new.about, new.campaign, new.checkin_reward)) or public.is_banned_product(concat_ws(' ', new.name, new.tagline, new.campaign, new.checkin_reward)) then
    raise exception 'MODERASYON: Vitrin metninde uygunsuz ifade ya da yasaklı ürün (alkol, tütün, ilaç, bahis…) var.' using errcode='P0001'; end if;
  return new;
end $$;

-- satıcı tanıtıcı bilgileri (6563 / ETAHS Yönetmeliği md. 6): onaylı işletme için herkese gösterilir
create or replace function public.seller_info(p_business uuid) returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('kind', l.kind, 'legal_name', l.legal_name, 'tax_no', l.tax_no, 'tax_office', l.tax_office, 'mersis', l.mersis,
    'address', l.address, 'email', l.email, 'phone', l.phone, 'kep', l.kep)
  from public.business_legal l join public.businesses b on b.id = l.business_id
  where b.id = p_business and ((b.status = 'onayli' and not b.hidden) or b.owner_id = auth.uid() or public.is_admin()) $$;

