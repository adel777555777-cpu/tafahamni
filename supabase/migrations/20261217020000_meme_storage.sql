-- =====================================================================
-- ميمها: مكان رفع صور اللاعبين (عام للقراءة، والرفع بأسماء عشوائية فقط)
-- الصور تنحذف تلقائياً بعد يومين (من دالة check-links)
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('memes', 'memes', true, 10485760, array['image/gif','image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "tfh memes upload" on storage.objects;
create policy "tfh memes upload" on storage.objects for insert to anon, authenticated
with check (
  bucket_id = 'memes'
  and name ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}/[0-9]{8,30}\.(gif|webp|jpg|png)$'
);
