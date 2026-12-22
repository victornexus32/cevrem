-- 6) İçerik gizleme, şikâyet, yönetim
alter table public.posts add column hidden boolean not null default false;
alter table public.stories add column hidden boolean not null default false;
alter table public.comments add column hidden boolean not null default false;
alter table public.products add column hidden boolean not null default false;

create or replace function public.protect_hidden() returns trigger language plpgsql set search_path to '' as $$
begin
  if (select auth.role()) = 'authenticated' and current_user = 'authenticated' then
    if tg_op = 'INSERT' then new.hidden := false; else new.hidden := old.hidden; end if;
  end if; return new;
end $$;
create trigger posts_hidden before insert or update on public.posts for each row execute function public.protect_hidden();
create trigger stories_hidden before insert or update on public.stories for each row execute function public.protect_hidden();
create trigger comments_hidden before insert or update on public.comments for each row execute function public.protect_hidden();
create trigger products_hidden before insert or update on public.products for each row execute function public.protect_hidden();

alter table public.reports drop constraint reports_target_type_check;
alter table public.reports add constraint reports_target_type_check check (target_type in ('post','comment','profile','message','story','business','product')),
  add column detail text not null default '' check (char_length(detail) <= 1000),
  add column status text not null default 'acik' check (status in ('acik','kaldirildi','reddedildi')),
  add column resolved_at timestamptz, add column resolution text not null default '',
  add constraint reports_reason_check check (reason in ('hakaret','taciz','tehdit','cinsel','siddet','sahte','yasak_urun','fikri','ozel_hayat','cocuk','spam','diger')),
  add constraint reports_once unique (reporter_id, target_type, target_id);
create policy "reports own read" on public.reports for select to authenticated using (reporter_id = (select auth.uid()));

create or replace function public.set_hidden(p_type text, p_id uuid, p_hidden boolean) returns void language plpgsql security definer set search_path to '' as $$
begin
  if p_type = 'post' then update public.posts set hidden = p_hidden where id = p_id;
  elsif p_type = 'story' then update public.stories set hidden = p_hidden where id = p_id;
  elsif p_type = 'comment' then update public.comments set hidden = p_hidden where id = p_id;
  elsif p_type = 'product' then update public.products set hidden = p_hidden where id = p_id;
  elsif p_type = 'business' then update public.businesses set hidden = p_hidden where id = p_id and not is_demo; end if;
end $$;
revoke all on function public.set_hidden(text,uuid,boolean) from public, anon, authenticated;

create or replace function public.after_report() returns trigger language plpgsql security definer set search_path to '' as $$
begin
  -- çocuk güvenliği şikâyeti hemen, diğerleri 3 farklı kişiden sonra incelemeye kadar gizlenir (işletme/profil elle incelenir)
  if new.target_type in ('post','story','comment','product') and (new.reason = 'cocuk' or
     (select count(*) from public.reports r where r.target_type = new.target_type and r.target_id = new.target_id and r.status = 'acik') >= 3) then
    perform public.set_hidden(new.target_type, new.target_id, true);
  end if;
  return new;
end $$;
create trigger reports_after after insert on public.reports for each row execute function public.after_report();
create or replace function public.report_defaults() returns trigger language plpgsql set search_path to '' as $$
begin if (select auth.role()) = 'authenticated' then new.status := 'acik'; new.resolved_at := null; new.resolution := ''; new.created_at := now(); end if; return new; end $$;
create trigger reports_defaults before insert on public.reports for each row execute function public.report_defaults();

create or replace function public.admin_reports() returns table (id uuid, target_type text, target_id uuid, reason text, detail text, created_at timestamptz, reporter text, content text, image_url text, owner_id uuid, owner_name text, is_hidden boolean, n bigint)
language plpgsql stable security definer set search_path to '' as $$
begin
  if not public.is_admin() then raise exception 'Yetkin yok'; end if;
  return query select r.id, r.target_type, r.target_id, r.reason, r.detail, r.created_at, rp.full_name,
    coalesce(p.text, s.text, c.text, m.text, pr.name, b.name, pf.full_name, '(silinmiş)'), coalesce(p.image_url, s.image_url, pr.image_url, b.logo_url, pf.avatar_url),
    o.id, o.full_name, coalesce(p.hidden, s.hidden, c.hidden, pr.hidden, b.hidden, pf.suspended, false),
    (select count(*) from public.reports r2 where r2.target_type = r.target_type and r2.target_id = r.target_id)
  from public.reports r left join public.profiles rp on rp.id = r.reporter_id
    left join public.posts p on r.target_type='post' and p.id=r.target_id
    left join public.stories s on r.target_type='story' and s.id=r.target_id
    left join public.comments c on r.target_type='comment' and c.id=r.target_id
    left join public.messages m on r.target_type='message' and m.id=r.target_id
    left join public.products pr on r.target_type='product' and pr.id=r.target_id
    left join public.businesses b on (r.target_type='business' and b.id=r.target_id) or (pr.id is not null and b.id=pr.business_id)
    left join public.profiles pf on r.target_type='profile' and pf.id=r.target_id
    left join public.profiles o on o.id = coalesce(p.author_id, s.author_id, c.author_id, m.sender_id, b.owner_id, pf.id)
  where r.status = 'acik' order by (r.reason in ('cocuk','tehdit')) desc, r.created_at limit 200;
end $$;

create or replace function public.admin_resolve(p_report uuid, p_remove boolean, p_suspend boolean, p_note text default '') returns void language plpgsql security definer set search_path to '' as $$
declare r public.reports; o uuid;
begin
  if not public.is_admin() then raise exception 'Yetkin yok'; end if;
  select * into r from public.reports where id = p_report; if not found then return; end if;
  if p_suspend then
    o := case r.target_type when 'post' then (select author_id from public.posts where id=r.target_id) when 'story' then (select author_id from public.stories where id=r.target_id)
      when 'comment' then (select author_id from public.comments where id=r.target_id) when 'message' then (select sender_id from public.messages where id=r.target_id)
      when 'business' then (select owner_id from public.businesses where id=r.target_id) when 'product' then (select b.owner_id from public.businesses b join public.products p on p.business_id=b.id where p.id=r.target_id)
      when 'profile' then r.target_id end;
    update public.profiles set suspended = true where id = o and not exists (select 1 from public.admins a where a.user_id = o);
    update public.businesses set status = 'askida', status_note = left(p_note,300) where owner_id = o and not exists (select 1 from public.admins a where a.user_id = o);
  end if;
  perform public.set_hidden(r.target_type, r.target_id, p_remove);
  update public.reports set status = case when p_remove or p_suspend then 'kaldirildi' else 'reddedildi' end, resolved_at = now(), resolution = left(coalesce(p_note,''),500)
    where target_type = r.target_type and target_id = r.target_id and status = 'acik';
end $$;

create or replace function public.admin_businesses() returns table (id uuid, name text, category text, status text, status_note text, created_at timestamptz, owner_name text, legal jsonb)
language plpgsql stable security definer set search_path to '' as $$
begin
  if not public.is_admin() then raise exception 'Yetkin yok'; end if;
  return query select b.id, b.name, b.category, b.status, b.status_note, b.created_at, p.full_name, to_jsonb(l)
  from public.businesses b left join public.profiles p on p.id = b.owner_id left join public.business_legal l on l.business_id = b.id
  where not b.is_demo order by (b.status = 'bekliyor') desc, b.created_at desc limit 300;
end $$;
create or replace function public.admin_set_business(p_id uuid, p_status text, p_note text default '') returns void language plpgsql security definer set search_path to '' as $$
begin
  if not public.is_admin() then raise exception 'Yetkin yok'; end if;
  if p_status = 'onayli' and not exists (select 1 from public.business_legal where business_id = p_id) then raise exception 'KAYIT: Yasal bilgileri girilmeden onaylanamaz.' using errcode='P0001'; end if;
  update public.businesses set status = p_status, status_note = left(coalesce(p_note,''),300) where id = p_id and not is_demo;
end $$;

create table public.support_requests (
  id uuid primary key default gen_random_uuid(), user_id uuid references public.profiles(id) on delete set null,
  topic text not null check (topic in ('destek','kvkk','icerik','fikri','isletme','diger')),
  email text not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 200), text text not null check (char_length(text) between 10 and 3000),
  status text not null default 'acik' check (status in ('acik','cevaplandi')), created_at timestamptz not null default now()
);
alter table public.support_requests enable row level security;
create policy "support admin read" on public.support_requests for select to authenticated using (public.is_admin() or user_id = (select auth.uid()));
create policy "support admin update" on public.support_requests for update to authenticated using (public.is_admin()) with check (public.is_admin());
create or replace function public.send_support(p_topic text, p_email text, p_text text) returns void language plpgsql security definer set search_path to '' as $$
begin
  if (select count(*) from public.support_requests where created_at > now() - interval '1 hour' and (email = btrim(p_email) or (auth.uid() is not null and user_id = auth.uid()))) >= 5
    or (select count(*) from public.support_requests where created_at > now() - interval '1 minute') >= 30 then raise exception 'MODERASYON: Çok fazla başvuru, biraz sonra tekrar dene.' using errcode='P0001'; end if;
  insert into public.support_requests (user_id, topic, email, text) values (auth.uid(), p_topic, btrim(p_email), btrim(p_text));
end $$;

create or replace function public.admin_platform(p jsonb) returns void language plpgsql security definer set search_path to '' as $$
begin
  if not public.is_admin() then raise exception 'Yetkin yok'; end if;
  update public.platform_info set owner_name = btrim(coalesce(p->>'owner_name','')), owner_kind = coalesce(p->>'owner_kind','esnaf'), tax_no = btrim(coalesce(p->>'tax_no','')), tax_office = btrim(coalesce(p->>'tax_office','')),
    mersis = btrim(coalesce(p->>'mersis','')), address = btrim(coalesce(p->>'address','')), email = btrim(coalesce(p->>'email','')), phone = btrim(coalesce(p->>'phone','')), kep = btrim(coalesce(p->>'kep','')),
    show_demo = coalesce((p->>'show_demo')::boolean, show_demo), updated_at = now() where id = 1;
end $$;

-- 7) Siparişler
alter table public.orders alter column customer_id drop not null, alter column business_id drop not null;
alter table public.orders drop constraint orders_customer_id_fkey, drop constraint orders_business_id_fkey;
alter table public.orders add constraint orders_customer_id_fkey foreign key (customer_id) references public.profiles(id) on delete set null,
  add constraint orders_business_id_fkey foreign key (business_id) references public.businesses(id) on delete set null,
  add column contact_phone text not null default '' check (char_length(contact_phone) <= 20),
  add column seller jsonb not null default '{}'::jsonb, add column contract_version text not null default '', add column contract_at timestamptz;
create index if not exists orders_business_idx on public.orders (business_id, created_at desc);
create index if not exists orders_customer_idx on public.orders (customer_id, created_at desc);

create or replace function public.prepare_order() returns trigger language plpgsql security definer set search_path to '' as $$
declare b public.businesses; it jsonb; pr public.products; q int; sub numeric := 0; clean jsonb := '[]'::jsonb;
begin
  if not public.commerce_open() then raise exception 'KAYIT: Sipariş henüz açılmadı.' using errcode='P0001'; end if;
  select * into b from public.businesses where id = new.business_id;
  if not found or b.hidden or b.status <> 'onayli' then raise exception 'KAYIT: Bu işletme şu an sipariş alamıyor.' using errcode='P0001'; end if;
  if b.is_demo then raise exception 'KAYIT: Bu bir örnek işletme, sipariş verilemez.' using errcode='P0001'; end if;
  if b.owner_id = auth.uid() then raise exception 'KAYIT: Kendi işletmenden sipariş veremezsin.' using errcode='P0001'; end if;
  if not public.business_has_vitrin(b) or b.showcase_only or b.category = 'Eczane' then raise exception 'KAYIT: Bu işletme online sipariş almıyor.' using errcode='P0001'; end if;
  if new.pay = 'kart' then raise exception 'KAYIT: Uygulama içi kart ödemesi henüz yok.' using errcode='P0001'; end if;
  if new.mode = 'adres' and not b.delivers then raise exception 'KAYIT: Bu işletme adrese teslimat yapmıyor.' using errcode='P0001'; end if;
  if new.mode = 'gelal' and not b.pickup then raise exception 'KAYIT: Bu işletmede gel-al yok.' using errcode='P0001'; end if;
  if new.mode = 'adres' and char_length(btrim(coalesce(new.address,''))) < 10 then raise exception 'KAYIT: Teslimat adresini tam yaz.' using errcode='P0001'; end if;
  if coalesce(new.contract_version,'') = '' then raise exception 'KAYIT: Ön bilgilendirme ve sözleşme onayı gerekli.' using errcode='P0001'; end if;
  if jsonb_array_length(coalesce(new.items,'[]'::jsonb)) > 60 then raise exception 'KAYIT: Sepette çok fazla ürün var.' using errcode='P0001'; end if;
  for it in select * from jsonb_array_elements(coalesce(new.items,'[]'::jsonb)) loop
    select * into pr from public.products where id = (it->>'product_id')::uuid and business_id = b.id and active and not hidden;
    if not found then raise exception 'KAYIT: Sepetindeki bir ürün artık satışta değil. Sepeti yenile.' using errcode='P0001'; end if;
    if (it ? 'price') and (it->>'price')::numeric <> pr.price then raise exception 'KAYIT: "%" ürününün fiyatı değişti. Sepeti yenile.', pr.name using errcode='P0001'; end if;
    q := greatest(1, least(99, coalesce((it->>'qty')::int, 1)));
    sub := sub + pr.price * q;
    clean := clean || jsonb_build_object('product_id', pr.id, 'name', pr.name, 'price', pr.price, 'qty', q);
  end loop;
  if jsonb_array_length(clean) = 0 then raise exception 'KAYIT: Sepet boş' using errcode='P0001'; end if;
  if sub < b.min_basket then raise exception 'KAYIT: Minimum sepet tutarı ₺%', b.min_basket using errcode='P0001'; end if;
  new.items := clean; new.subtotal := sub; new.delivery_fee := case when new.mode = 'adres' then b.delivery_fee else 0 end; new.total := sub + new.delivery_fee;
  if new.mode <> 'adres' then new.address := ''; end if;
  new.status := 'yeni'; new.payment_status := 'kapida'; new.customer_id := auth.uid(); new.contract_at := now(); new.created_at := now();
  new.seller := coalesce(public.seller_info(b.id), '{}'::jsonb) || jsonb_build_object('name', b.name);
  return new;
end $$;

create or replace function public.protect_order_fields() returns trigger language plpgsql set search_path to '' as $$
begin
  if (select auth.role()) = 'authenticated' and current_user = 'authenticated' then
    if new.status <> old.status and not ((old.status='yeni' and new.status in ('hazir','iptal')) or (old.status='hazir' and new.status in ('yolda','iptal')) or (old.status='yolda' and new.status in ('tamam','iptal'))) then
      raise exception 'KAYIT: Bu sipariş artık değiştirilemez.' using errcode='P0001'; end if;
    declare st text := new.status; begin new := old; new.status := st; new.updated_at := now(); end;
  end if;
  return new;
end $$;

create or replace function public.cancel_order(p_id uuid) returns void language plpgsql security definer set search_path to '' as $$
begin
  update public.orders set status = 'iptal' where id = p_id and customer_id = auth.uid() and status = 'yeni';
  if not found then raise exception 'KAYIT: İşletme siparişi hazırlamaya başladığı için iptal edilemiyor. İşletmeye mesaj at.' using errcode='P0001'; end if;
end $$;

create table public.order_requests (
  id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id) on delete cascade,
  kind text not null check (kind in ('cayma','iade','sikayet')), text text not null default '' check (char_length(text) <= 1000),
  reply text not null default '' check (char_length(reply) <= 1000), status text not null default 'acik' check (status in ('acik','cevaplandi')), created_at timestamptz not null default now()
);
alter table public.order_requests enable row level security;
create policy "order request read" on public.order_requests for select to authenticated using (public.is_admin() or exists (select 1 from public.orders o left join public.businesses b on b.id=o.business_id where o.id = order_id and (o.customer_id = (select auth.uid()) or b.owner_id = (select auth.uid()))));
create policy "order request insert" on public.order_requests for insert to authenticated with check (status = 'acik' and reply = '' and exists (select 1 from public.orders o where o.id = order_id and o.customer_id = (select auth.uid())));
create or replace function public.reply_order_request(p_id uuid, p_reply text) returns void language plpgsql security definer set search_path to '' as $$
begin
  update public.order_requests r set reply = btrim(p_reply), status = 'cevaplandi' where r.id = p_id and exists (select 1 from public.orders o join public.businesses b on b.id=o.business_id where o.id=r.order_id and b.owner_id=auth.uid());
end $$;

-- 8) Erişim kuralları
drop policy "businesses readable" on public.businesses;
create policy "businesses readable" on public.businesses for select using ((status = 'onayli' and not hidden) or owner_id = (select auth.uid()) or (select public.is_admin()));
drop policy "products readable" on public.products;
create policy "products readable" on public.products for select using ((not hidden and exists (select 1 from public.businesses b where b.id = business_id and b.status='onayli' and not b.hidden)) or exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = (select auth.uid())) or (select public.is_admin()));
drop policy "posts readable" on public.posts;
create policy "posts readable" on public.posts for select using ((author_id = (select auth.uid())) or (select public.is_admin()) or (not hidden and not public.blocked_with(author_id)));
drop policy "stories readable" on public.stories;
create policy "stories readable" on public.stories for select using ((author_id = (select auth.uid())) or (select public.is_admin()) or (not hidden and expires_at > now() and not public.blocked_with(author_id)));
drop policy "comments readable" on public.comments;
create policy "comments readable" on public.comments for select using ((author_id = (select auth.uid())) or (select public.is_admin()) or (not hidden and not public.blocked_with(author_id)));
drop policy "follows readable" on public.follows;
create policy "follows readable" on public.follows for select to authenticated using (follower_id = (select auth.uid()) or followee_id = (select auth.uid()));
create or replace function public.follow_counts(p uuid) returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('followers',(select count(*) from public.follows where followee_id=p),'following',(select count(*) from public.follows where follower_id=p)) $$;

create policy "ok posts" on public.posts as restrictive for insert to authenticated with check ((select public.account_ok()));
create policy "ok stories" on public.stories as restrictive for insert to authenticated with check ((select public.account_ok()));
create policy "ok comments" on public.comments as restrictive for insert to authenticated with check ((select public.account_ok()));
create policy "ok messages" on public.messages as restrictive for insert to authenticated with check ((select public.account_ok()));
create policy "ok orders" on public.orders as restrictive for insert to authenticated with check ((select public.account_ok()));
create policy "ok businesses" on public.businesses as restrictive for insert to authenticated with check ((select public.account_ok()));
create policy "ok products" on public.products as restrictive for insert to authenticated with check ((select public.account_ok()));

create or replace function public.check_message_allowed() returns trigger language plpgsql security definer set search_path to '' as $$
declare c public.conversations; other uuid;
begin
  select * into c from public.conversations where id = new.conversation_id;
  other := case when c.user_a = new.sender_id then c.user_b else c.user_a end;
  if public.blocked_with(other) then raise exception 'ENGELLI: Bu kişiyle mesajlaşamazsın.' using errcode='P0001'; end if;
  return new;
end $$;
create or replace function public.open_conversation(other uuid) returns uuid language plpgsql security definer set search_path to '' as $$
declare me uuid := auth.uid(); a uuid; b uuid; cid uuid;
begin
  if me is null or not public.account_ok() then raise exception 'KAYIT: Hesabın mesajlaşmaya uygun değil.' using errcode='P0001'; end if;
  if other = me then raise exception 'KAYIT: Kendine mesaj atamazsın.' using errcode='P0001'; end if;
  if public.blocked_with(other) then raise exception 'ENGELLI: Bu kişiyle mesajlaşamazsın.' using errcode='P0001'; end if;
  a := least(me, other); b := greatest(me, other);
  insert into public.conversations (user_a, user_b) values (a, b) on conflict (user_a, user_b) do nothing;
  select id into cid from public.conversations where user_a = a and user_b = b; return cid;
end $$;
create or replace function public.after_block() returns trigger language plpgsql security definer set search_path to '' as $$
begin delete from public.follows where (follower_id=new.blocker_id and followee_id=new.blocked_id) or (follower_id=new.blocked_id and followee_id=new.blocker_id); return new; end $$;
create trigger blocks_after after insert on public.blocks for each row execute function public.after_block();
create or replace function public.my_blocks() returns table (id uuid, full_name text) language sql stable security definer set search_path to '' as $$
  select p.id, p.full_name from public.blocks b join public.profiles p on p.id=b.blocked_id where b.blocker_id=auth.uid() order by 2 $$;

-- 9) Keşif: sadece onaylı işletmeler; örnekler yalnızca yakında gerçek işletme yoksa
create or replace function public.nearby_businesses(p_lat double precision, p_lng double precision, p_radius_km double precision, p_category text default null, p_query text default null)
returns table(id uuid, name text, category text, tagline text, lat double precision, lng double precision, distance_km double precision, sponsored boolean, has_vitrin boolean, delivers boolean, pickup boolean, showcase_only boolean, campaign text, accent text, logo_url text, is_demo boolean, owner_id uuid)
language sql stable set search_path to '' as $$
  with pos as (
    select b.*, case when b.is_demo then p_lat + b.lat else b.lat end plat, case when b.is_demo then p_lng + b.lng else b.lng end plng
    from public.businesses b where b.lat is not null and b.lng is not null and b.status = 'onayli' and not b.hidden and not public.blocked_with(b.owner_id)
  ), d as (
    select pos.*, public.km_between(p_lat, p_lng, pos.plat, pos.plng) dist,
      (pos.plan = 'pro' or (pos.sponsor_until is not null and pos.sponsor_until > now())) spon,
      (pos.is_demo or pos.plan in ('vitrin','pro') or (pos.plan = 'trial' and pos.trial_ends_at > now())) vit from pos
  )
  select d.id, d.name, d.category, d.tagline, d.plat, d.plng, d.dist, d.spon, d.vit, d.delivers, d.pickup, d.showcase_only, d.campaign, d.accent, d.logo_url, d.is_demo, d.owner_id
  from d where (d.dist <= p_radius_km or (d.spon and d.dist <= d.sponsor_reach_km))
    and (not d.is_demo or ((select show_demo from public.platform_info where id=1) and not exists (select 1 from d x where not x.is_demo and x.dist <= greatest(p_radius_km, 10))))
    and (p_category is null or d.category = p_category)
    and (coalesce(p_query,'') = '' or public.tr_lower(concat_ws(' ', d.name, d.category, d.tagline)) like '%' || replace(replace(public.tr_lower(p_query),'%',''),'_','') || '%'
      or exists (select 1 from public.products p where p.business_id = d.id and p.active and not p.hidden and public.tr_lower(p.name) like '%' || replace(replace(public.tr_lower(p_query),'%',''),'_','') || '%'))
  order by d.spon desc, d.dist asc limit 200 $$;

-- 10) Verilerimi indir + hesap silme hazırlığı
create or replace function public.my_data() returns jsonb language sql stable security definer set search_path to '' as $$
  select case when auth.uid() is null then null else jsonb_build_object('olusturma', now(),
    'hesap', (select jsonb_build_object('eposta', email, 'kayit', created_at, 'son_giris', last_sign_in_at) from auth.users where id = auth.uid()),
    'profil', (select to_jsonb(p) from public.profiles p where id = auth.uid()),
    'onaylar', (select jsonb_agg(to_jsonb(c)) from public.user_consents c where user_id = auth.uid()),
    'isletme', (select to_jsonb(b) from public.businesses b where owner_id = auth.uid()),
    'isletme_yasal', (select to_jsonb(l) from public.business_legal l join public.businesses b on b.id=l.business_id where b.owner_id = auth.uid()),
    'paylasimlar', (select jsonb_agg(to_jsonb(x)) from public.posts x where author_id = auth.uid()),
    'hikayeler', (select jsonb_agg(to_jsonb(x)) from public.stories x where author_id = auth.uid()),
    'yorumlar', (select jsonb_agg(to_jsonb(x)) from public.comments x where author_id = auth.uid()),
    'mesajlar', (select jsonb_agg(to_jsonb(x)) from public.messages x where sender_id = auth.uid()),
    'siparisler', (select jsonb_agg(to_jsonb(x)) from public.orders x where customer_id = auth.uid()),
    'takip', (select jsonb_agg(followee_id) from public.follows where follower_id = auth.uid()),
    'sikayetler', (select jsonb_agg(to_jsonb(x)) from public.reports x where reporter_id = auth.uid())) end $$;

create or replace function public.prepare_account_delete(p_user uuid) returns void language plpgsql security definer set search_path to '' as $$
begin
  update public.orders set status = 'iptal' where customer_id = p_user and status = 'yeni';
  update public.orders o set status = 'iptal' from public.businesses b where b.id = o.business_id and b.owner_id = p_user and o.status not in ('tamam','iptal');
  update public.orders set address = '', note = '', contact_phone = '' where customer_id = p_user;
  update public.support_requests set email = 'silindi@silindi.invalid', text = '(hesap silindi)' where user_id = p_user;
end $$;
revoke all on function public.prepare_account_delete(uuid) from public, anon, authenticated;
grant execute on function public.prepare_account_delete(uuid) to service_role;

-- 11) Fonksiyon yetkileri
do $$ declare f text; begin
  foreach f in array array['handle_new_user()','check_product()','rate_limit()','legal_changed()','protect_business_insert()','after_report()','after_block()','prepare_order()','check_message_allowed()'] loop
    execute 'revoke all on function public.'||f||' from public, anon, authenticated'; end loop;
  foreach f in array array['accept_legal(text,text,boolean)','my_data()','my_blocks()','cancel_order(uuid)','reply_order_request(uuid,text)','open_conversation(uuid)','admin_reports()','admin_resolve(uuid,boolean,boolean,text)','admin_businesses()','admin_set_business(uuid,text,text)','admin_platform(jsonb)','my_status()','is_tester(uuid)'] loop
    execute 'revoke all on function public.'||f||' from public, anon'; execute 'grant execute on function public.'||f||' to authenticated'; end loop;
end $$;
revoke all on function public.is_tester(uuid) from authenticated;

-- kayıt açık mı / davet kodu doğru mu (form önceden bilgi versin diye)
create or replace function public.signup_state(p_code text default '') returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('open', public.platform_ready(), 'code_ok', upper(btrim(coalesce(p_code,''))) = (select v from public.private_settings where k='test_code')) $$;

-- süresi dolan verilerin silinmesi (temizlik fonksiyonu her gün çağırır)
create or replace function public.purge_old() returns jsonb language plpgsql security definer set search_path to '' as $$
declare urls jsonb;
begin
  with d as (delete from public.stories where author_id is not null and expires_at < now() - interval '7 days' returning image_url) select coalesce(jsonb_agg(image_url) filter (where image_url is not null),'[]') into urls from d;
  delete from public.orders where created_at < now() - interval '3 years';
  delete from public.reports where status <> 'acik' and resolved_at < now() - interval '2 years';
  delete from public.support_requests where status = 'cevaplandi' and created_at < now() - interval '2 years';
  return urls;
end $$;
revoke all on function public.purge_old() from public, anon, authenticated; grant execute on function public.purge_old() to service_role;
