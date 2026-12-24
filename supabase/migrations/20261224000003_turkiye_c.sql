-- Vitrin ücretsiz: işletmenin görünmesi için ücretli plan gerekmez.
CREATE OR REPLACE FUNCTION public.business_has_vitrin(b businesses)
 RETURNS boolean LANGUAGE sql STABLE SET search_path TO ''
AS $function$
  select not b.hidden $function$;

-- İl bazında açık şikâyetler (yönetim)
CREATE OR REPLACE FUNCTION public.admin_reports_il(p_il text)
 RETURNS TABLE(id uuid, target_type text, target_id uuid, reason text, detail text, created_at timestamp with time zone, ozet text, sahip text, adet bigint)
 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO ''
AS $function$
begin
  if not public.is_admin() then raise exception 'Yetkin yok'; end if;
  return query select r.id, r.target_type, r.target_id, r.reason, r.detail, r.created_at,
    coalesce(p.text, s.text, c.text, i.baslik, e.baslik, b.name, pf.full_name, '(silinmiş)'),
    o.full_name, (select count(*) from public.reports r2 where r2.target_type = r.target_type and r2.target_id = r.target_id)
  from public.reports r
    left join public.posts p on r.target_type='post' and p.id=r.target_id
    left join public.stories s on r.target_type='story' and s.id=r.target_id
    left join public.comments c on r.target_type='comment' and c.id=r.target_id
    left join public.ilanlar i on r.target_type='ilan' and i.id=r.target_id
    left join public.etkinlikler e on r.target_type='etkinlik' and e.id=r.target_id
    left join public.businesses b on r.target_type='business' and b.id=r.target_id
    left join public.profiles pf on r.target_type='profile' and pf.id=r.target_id
    left join public.profiles o on o.id = coalesce(p.author_id, s.author_id, c.author_id, i.author_id, e.author_id, b.owner_id, pf.id)
  where r.status = 'acik' and (p_il is null or coalesce(p.il, s.il, i.il, e.il, b.il, o.il) = p_il)
  order by (r.reason in ('cocuk','tehdit')) desc, r.created_at limit 200;
end $function$;
