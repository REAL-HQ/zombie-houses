CREATE TABLE public.contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  name text NOT NULL,
  email text NOT NULL,
  phone text,
  message text NOT NULL,
  sms_opt_in boolean NOT NULL DEFAULT false,
  sms_consent_at timestamptz,
  sms_consent_text text,
  sms_consent_ip text,
  sms_consent_user_agent text,
  sms_consent_page_url text,
  consent_version text,
  consent_ip text,
  consent_user_agent text,
  consent_page_url text,
  consent_at timestamptz,
  source text NOT NULL DEFAULT 'contact_page',
  is_test boolean NOT NULL DEFAULT false,
  alert_sent_at timestamptz,
  alert_last_error text,
  CONSTRAINT contact_messages_name_length CHECK (char_length(name) BETWEEN 1 AND 120),
  CONSTRAINT contact_messages_email_length CHECK (char_length(email) BETWEEN 3 AND 254),
  CONSTRAINT contact_messages_message_length CHECK (char_length(message) BETWEEN 10 AND 4000),
  CONSTRAINT contact_messages_sms_requires_phone CHECK (NOT sms_opt_in OR phone IS NOT NULL)
);

REVOKE ALL ON public.contact_messages FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.contact_messages TO authenticated;
GRANT ALL ON public.contact_messages TO service_role;

ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can select contact messages"
ON public.contact_messages FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE INDEX contact_messages_created_at_desc_idx ON public.contact_messages (created_at DESC);
CREATE INDEX contact_messages_email_idx ON public.contact_messages (email);

COMMENT ON TABLE public.contact_messages IS 'Private contact-page submissions; public Data API writes are revoked and inserts use the server admin client.';
COMMENT ON COLUMN public.contact_messages.alert_sent_at IS 'Set only by the server when claiming contact-message alert delivery.';
COMMENT ON COLUMN public.contact_messages.alert_last_error IS 'Latest contact-alert delivery error; visible only to admins.';