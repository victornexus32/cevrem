create or replace function public.protect_profile_role() returns trigger language plpgsql set search_path = public as $$
begin
  if new.role <> old.role and not (old.role = 'customer' and new.role = 'business') then
    raise exception 'Hesap türü değiştirilemez';
  end if;
  return new;
end $$;
