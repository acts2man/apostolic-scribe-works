-- Create live_sessions table for session awareness
CREATE TABLE public.live_sessions (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  session_type text NOT NULL DEFAULT 'sermon_build',
  active boolean NOT NULL DEFAULT true,
  
  -- Active burden & direction
  active_burden text,
  active_scripture_refs text[] NOT NULL DEFAULT '{}',
  current_goal text,
  
  -- Established truths (accepted by user in this session)
  established_governing_truth text,
  established_main_tension text,
  established_doctrinal_center text,
  established_formation_goal text,
  
  -- Accepted vs rejected patterns
  accepted_patterns jsonb NOT NULL DEFAULT '[]',
  rejected_patterns jsonb NOT NULL DEFAULT '[]',
  
  -- Current direction tracking
  current_message_direction jsonb NOT NULL DEFAULT '{}',
  current_study_direction jsonb NOT NULL DEFAULT '{}',
  
  -- Session-specific corrections (highest priority in active session)
  correction_history jsonb NOT NULL DEFAULT '[]',
  
  -- Confidence model per domain
  session_confidence jsonb NOT NULL DEFAULT '{"burden": 0.0, "governing_truth": 0.0, "structure": 0.0, "direction": 0.0, "doctrinal_center": 0.0}',
  
  -- Drift detection
  drift_flags jsonb NOT NULL DEFAULT '[]',
  
  -- Checkpoint for resume support
  checkpoint jsonb,
  
  -- Linked artifacts
  sermon_id uuid,
  study_entry_id uuid,
  
  -- Turn counter
  turn_count integer NOT NULL DEFAULT 0,
  
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.live_sessions ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Users can view their own sessions"
  ON public.live_sessions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own sessions"
  ON public.live_sessions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own sessions"
  ON public.live_sessions FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own sessions"
  ON public.live_sessions FOR DELETE
  USING (auth.uid() = user_id);

-- Index for fast lookup of active sessions
CREATE INDEX idx_live_sessions_active ON public.live_sessions (user_id, active, updated_at DESC);

-- Auto-update timestamp
CREATE TRIGGER update_live_sessions_updated_at
  BEFORE UPDATE ON public.live_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();