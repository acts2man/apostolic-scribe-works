-- Profile pictures still pointed at the old Lovable Cloud project
-- (bhcshmgugozscdkxaqep), the rollback database. The files were copied to this
-- project's avatars bucket during the move; only the two links were never changed.
-- Removing Lovable Cloud would have broken both pictures.
UPDATE public.profiles
   SET avatar_url = replace(avatar_url, 'bhcshmgugozscdkxaqep.supabase.co', 'bxsoxypoztuahqffutge.supabase.co')
 WHERE avatar_url LIKE '%bhcshmgugozscdkxaqep.supabase.co%';
