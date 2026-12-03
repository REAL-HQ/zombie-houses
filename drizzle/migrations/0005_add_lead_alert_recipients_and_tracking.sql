CREATE TABLE public.notification_recipients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  label text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid,
  CONSTRAINT notification_recipients_email_lowercase CHECK (email = lower(email)),
  CONSTRAINT notification_recipients_email_format CHECK (email ~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$')
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.notification_recipients TO authenticated;
GRANT ALL ON public.notification_recipients TO service_role;
REVOKE ALL ON public.notification_recipients FROM anon;

ALTER TABLE public.notification_recipients ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view notification recipients"
ON public.notification_recipients FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can add notification recipients"
ON public.notification_recipients FOR INSERT TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update notification recipients"
ON public.notification_recipients FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can remove notification recipients"
ON public.notification_recipients FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

INSERT INTO public.notification_recipients (email, label)
VALUES ('dolmarcross@gmail.com', 'Dolmar Cross');

ALTER TABLE public.seller_leads
  ADD COLUMN alert_new_sent_at timestamptz,
  ADD COLUMN alert_complete_sent_at timestamptz,
  ADD COLUMN alert_last_error text;

COMMENT ON COLUMN public.seller_leads.alert_new_sent_at IS 'Set only by the server after the new-lead alert is accepted for delivery.';
COMMENT ON COLUMN public.seller_leads.alert_complete_sent_at IS 'Set only by the server after the completed-lead alert is accepted for delivery.';
COMMENT ON COLUMN public.seller_leads.alert_last_error IS 'Latest lead-alert delivery error; never exposed publicly.';