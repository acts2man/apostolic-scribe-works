CREATE TABLE public.study_to_message_queue (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  study_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  consumed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.study_to_message_queue ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own queue entries"
  ON public.study_to_message_queue
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own queue entries"
  ON public.study_to_message_queue
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own queue entries"
  ON public.study_to_message_queue
  FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own queue entries"
  ON public.study_to_message_queue
  FOR DELETE
  USING (auth.uid() = user_id);

CREATE INDEX idx_study_to_message_queue_user_unconsumed
  ON public.study_to_message_queue (user_id, consumed, created_at DESC);