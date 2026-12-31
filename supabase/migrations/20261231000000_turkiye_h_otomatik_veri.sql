create table if not exists public.eczaneler (
  id uuid primary key default gen_random_uuid(),
  il text not null check (public.il_gecerli(il)),
  ilce text, ad text not null, adres text, telefon text, lat double precision, lng double precision,
  osm text unique, guncel timestamptz default now()
);
alter table public.eczaneler enable row level security;
create policy "eczaneler okunur" on public.eczaneler for select using (true);
create index if not exists eczaneler_il on public.eczaneler (il, ad);
alter table public.gezi add column if not exists osm text unique;
alter table public.gezi add column if not exists lat double precision;
alter table public.gezi add column if not exists lng double precision;
alter table public.gezi add column if not exists tur text;
alter table public.gezi add column if not exists kaynak text;
alter table public.hatlar add column if not exists osm text unique;
alter table public.hatlar add column if not exists kaynak text;
create table if not exists public.veri_durum (il text not null, tur text not null, son timestamptz, adet integer, hata text, primary key (il, tur));
alter table public.veri_durum enable row level security;
create policy "veri_durum yonetici" on public.veri_durum for select using (public.is_admin());
create or replace function public.zamanli_cagir2(p_fn text, p_body jsonb) returns bigint language sql security definer set search_path = '' as $$
  select net.http_post(url := 'https://cwtexvsagifbbuiiyuou.supabase.co/functions/v1/' || p_fn,
    headers := jsonb_build_object('content-type', 'application/json', 'x-cron', (select v from public.private_settings where k = 'cron_secret')),
    body := p_body, timeout_milliseconds := 150000);
$$;
revoke all on function public.zamanli_cagir2(text, jsonb) from public, anon, authenticated;
