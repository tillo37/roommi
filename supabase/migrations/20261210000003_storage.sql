-- Jip — Storage buckets and policies.
-- listing-media:     public read; landlords write under <their uid>/<listing id>/...
-- move-out-evidence: private; only the two lease parties, under <lease id>/<uploader uid>/...

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('listing-media', 'listing-media', true, 52428800, array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'video/mp4', 'video/webm']),
  ('move-out-evidence', 'move-out-evidence', false, 20971520, array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'application/pdf'])
on conflict (id) do nothing;

-- listing-media
create policy "listing-media: public read" on storage.objects
  for select to anon, authenticated using (bucket_id = 'listing-media');
create policy "listing-media: owner uploads to own folder" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'listing-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and public.is_landlord()
  );
create policy "listing-media: owner updates own" on storage.objects
  for update to authenticated
  using (bucket_id = 'listing-media' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'listing-media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "listing-media: owner deletes own" on storage.objects
  for delete to authenticated using (bucket_id = 'listing-media' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- move-out-evidence (evidence is append-only: no update/delete policies)
create policy "move-out-evidence: lease parties read" on storage.objects
  for select to authenticated using (
    bucket_id = 'move-out-evidence'
    and public.is_lease_party(((storage.foldername(name))[1])::uuid)
  );
create policy "move-out-evidence: lease party uploads own" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'move-out-evidence'
    and public.is_lease_party(((storage.foldername(name))[1])::uuid)
    and (storage.foldername(name))[2] = (select auth.uid())::text
  );
