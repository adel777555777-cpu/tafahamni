-- =====================================================================
-- الجدولة التلقائية (تشغّله مرة وحدة في SQL Editor بعد ما ترفع الدوال)
-- قبل تشغيله، عدّل السطرين تحت: رابط مشروعك + كلمة سر الجدولة
-- (نفس قيمة CRON_SECRET اللي حطيتها في أسرار الدوال).
-- =====================================================================
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

-- احذف القيم القديمة لو تعيد التشغيل
delete from vault.secrets where name in ('tfh_project_url', 'tfh_cron_secret');
select vault.create_secret('https://YOUR-PROJECT-REF.supabase.co', 'tfh_project_url');
select vault.create_secret('PASTE-YOUR-CRON-SECRET-HERE',         'tfh_cron_secret');

create or replace function public.invoke_edge(fn text)
returns bigint language plpgsql security definer set search_path = public, extensions as $$
declare u text; s text; rid bigint;
begin
  select decrypted_secret into u from vault.decrypted_secrets where name = 'tfh_project_url';
  select decrypted_secret into s from vault.decrypted_secrets where name = 'tfh_cron_secret';
  if u is null or s is null then raise exception 'vault secrets missing'; end if;
  select net.http_post(
    url := rtrim(u, '/') || '/functions/v1/' || fn,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', s),
    body := '{}'::jsonb,
    timeout_milliseconds := 5000) into rid;  -- الدالة تكمل شغلها في الخلفية
  return rid;
end $$;
revoke execute on function public.invoke_edge(text) from public, anon, authenticated;

-- كل دالة توقف بنفسها إذا خلصت حصة اليوم، فالتشغيل المتكرر آمن
select cron.unschedule(jobname) from cron.job where jobname like 'tfh-%';
select cron.schedule('tfh-harvest-games', '*/15 * * * *',     $$select public.invoke_edge('harvest-games')$$);
select cron.schedule('tfh-harvest-clips', '5,25,45 * * * *',  $$select public.invoke_edge('harvest-clips')$$);
select cron.schedule('tfh-check-links',   '40 */6 * * *',     $$select public.invoke_edge('check-links')$$);
select cron.schedule('tfh-prune',         '0 4 * * *',
  $$delete from public.job_log where at < now() - interval '30 days';
    delete from public.api_usage where day < current_date - 90;
    delete from net._http_response where created < now() - interval '2 days'$$);
