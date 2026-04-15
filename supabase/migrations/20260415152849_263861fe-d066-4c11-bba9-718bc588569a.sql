
CREATE TABLE public.workspace_sessions (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  session_type text NOT NULL DEFAULT 'voice_studio',
  workspace_key text NOT NULL DEFAULT 'voice_studio_main',
  title text NOT NULL DEFAULT 'Untitled Session',
  status text NOT NULL DEFAULT 'active',
  active_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  ui_state jsonb NOT NULL DEFAULT '{}'::jsonb,
  conversation_history jsonb NOT NULL DEFAULT '[]'::jsonb,
  generated_artifacts jsonb NOT NULL DEFAULT '[]'::jsonb,
  current_focus text NULL,
  last_active_at timestamp with time zone NOT NULL DEFAULT now(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  archived_at timestamp with time zone NULL
);

CREATE UNIQUE INDEX idx_workspace_sessions_active 
  ON public.workspace_sessions (user_id, workspace_key) 
  WHERE status = 'active';

CREATE INDEX idx_workspace_sessions_user_type 
  ON public.workspace_sessions (user_id, session_type, status);

ALTER TABLE public.workspace_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own sessions"
  ON public.workspace_sessions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own sessions"
  ON public.workspace_sessions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own sessions"
  ON public.workspace_sessions FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own sessions"
  ON public.workspace_sessions FOR DELETE
  USING (auth.uid() = user_id);

CREATE TRIGGER update_workspace_sessions_updated_at
  BEFORE UPDATE ON public.workspace_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
