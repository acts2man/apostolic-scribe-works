
-- Create storage bucket for sermon audio recordings
INSERT INTO storage.buckets (id, name, public)
VALUES ('sermon-audio', 'sermon-audio', false);

-- Users can upload audio to their own folder
CREATE POLICY "Users can upload their own audio"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'sermon-audio' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Users can view their own audio
CREATE POLICY "Users can view their own audio"
ON storage.objects
FOR SELECT
TO authenticated
USING (bucket_id = 'sermon-audio' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Users can delete their own audio
CREATE POLICY "Users can delete their own audio"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'sermon-audio' AND auth.uid()::text = (storage.foldername(name))[1]);
