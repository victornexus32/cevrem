create or replace function public.admin_one_cikar(p_id uuid, p_gun integer)
returns timestamptz language plpgsql security definer set search_path = '' as $$
declare t timestamptz;
begin
  if not public.is_admin() then raise exception 'Yetkin yok'; end if;
  if p_gun is null or p_gun <= 0 then t := null; else t := now() + make_interval(days => least(p_gun, 90)); end if;
  update public.businesses set one_until = t where id = p_id;
  return t;
end $$;
revoke all on function public.admin_one_cikar(uuid, integer) from public, anon;
grant execute on function public.admin_one_cikar(uuid, integer) to authenticated;

create or replace function public.admin_kan_yetkili(p_email text, p_kurum text, p_il text)
returns void language plpgsql security definer set search_path = '' as $$
declare u uuid;
begin
  if not public.is_admin() then raise exception 'Yetkin yok'; end if;
  if not public.il_gecerli(p_il) then raise exception 'Geçersiz il'; end if;
  select id into u from auth.users where lower(email) = lower(btrim(p_email));
  if u is null then raise exception 'KAYIT: Bu e-postayla kayıtlı kullanıcı yok.' using errcode='P0001'; end if;
  insert into public.kan_yetkili (user_id, kurum, il) values (u, btrim(p_kurum), p_il)
    on conflict (user_id) do update set kurum = excluded.kurum, il = excluded.il;
end $$;
revoke all on function public.admin_kan_yetkili(text, text, text) from public, anon;
grant execute on function public.admin_kan_yetkili(text, text, text) to authenticated;
