-- 81 il için haber akışları (Haberler.com ve Sabah il sayfaları), deneme kaynağının kapatılması ve veri toplayıcı zamanlayıcısı.
-- Asıl ekleme canlıda uygulandı; il listesi src/data/iller.js'teki ASCII adlardan üretilir.
update public.haber_kaynaklari set aktif = false where ad = 'TEST-SİLİNECEK';
update public.haberler set gizli = true where kaynak_id in (select id from public.haber_kaynaklari where ad = 'TEST-SİLİNECEK');
select cron.schedule('veri-topla', '*/6 * * * *', $$select public.zamanli_cagir2('veri-topla', '{"adet":3}'::jsonb)$$);
