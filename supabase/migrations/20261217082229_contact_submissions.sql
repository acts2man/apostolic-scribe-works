-- Contact form submissions are saved before any email is sent, so a message is never lost
-- to a provider failure, and a retry of the same submission (same request_id) never makes
-- a second row or a second email. Written only by the send-contact-email function (service
-- role). Admins can read; nobody else can read or write.

CREATE TABLE IF NOT EXISTS public.contact_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL UNIQUE,
  source text NOT NULL CHECK (char_length(source) BETWEEN 1 AND 60),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  email text NOT NULL CHECK (char_length(email) BETWEEN 3 AND 254),
  phone text CHECK (phone IS NULL OR char_length(phone) <= 40),
  subject text CHECK (subject IS NULL OR char_length(subject) <= 200),
  message text NOT NULL CHECK (char_length(message) BETWEEN 1 AND 5000),
  ip_hash text,
  owner_status text NOT NULL DEFAULT 'pending' CHECK (owner_status IN ('pending', 'sent', 'failed')),
  owner_email_id text,
  owner_error text,
  owner_sent_at timestamptz,
  confirm_status text NOT NULL DEFAULT 'pending' CHECK (confirm_status IN ('pending', 'sent', 'failed', 'skipped')),
  confirm_email_id text,
  confirm_error text,
  confirm_sent_at timestamptz,
  attempts integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS contact_submissions_created ON public.contact_submissions (created_at DESC);
CREATE INDEX IF NOT EXISTS contact_submissions_undelivered ON public.contact_submissions (created_at)
  WHERE owner_status <> 'sent';

DROP TRIGGER IF EXISTS update_contact_submissions_updated_at ON public.contact_submissions;
CREATE TRIGGER update_contact_submissions_updated_at
  BEFORE UPDATE ON public.contact_submissions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.contact_submissions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.contact_submissions FROM anon, authenticated;
GRANT SELECT ON public.contact_submissions TO authenticated;

DROP POLICY IF EXISTS "Admins can read contact submissions" ON public.contact_submissions;
CREATE POLICY "Admins can read contact submissions" ON public.contact_submissions
  FOR SELECT TO authenticated
  USING (public.has_role((SELECT auth.uid()), 'admin'));
