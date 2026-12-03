CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can select their own roles" ON public.user_roles
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  );
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

CREATE TABLE public.seller_leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'partial' CHECK (status IN ('partial', 'complete')),
  stage text NOT NULL DEFAULT 'new' CHECK (stage IN ('new', 'contacted', 'appointment', 'offer_made', 'follow_up', 'negotiating', 'under_contract', 'closed', 'dead')),
  last_step integer,
  completed_at timestamptz,
  address text NOT NULL,
  address_line1 text,
  city text,
  state text,
  postcode text,
  county text,
  lat double precision,
  lng double precision,
  address_provider text,
  address_place_id text,
  address_confirmed boolean,
  first_name text NOT NULL,
  last_name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  timeline text CHECK (timeline IN ('asap', '1_3_months', '3_6_months', '6_12_months')),
  is_owner boolean,
  has_agent boolean,
  property_type text,
  bedrooms numeric,
  bathrooms numeric,
  pool text,
  garage_spaces integer,
  carport_spaces integer,
  occupancy text,
  condition text,
  asking_price numeric,
  best_cash_price numeric,
  sell_reason text,
  sell_reason_other text,
  answers jsonb NOT NULL DEFAULT '{}'::jsonb,
  sms_opt_in boolean NOT NULL DEFAULT false,
  sms_consent_at timestamptz,
  sms_consent_text text,
  sms_consent_ip text,
  sms_consent_user_agent text,
  sms_consent_page_url text,
  submit_consent_text text,
  consent_version text,
  consent_ip text,
  consent_user_agent text,
  consent_page_url text,
  consent_at timestamptz,
  source text DEFAULT 'sell_funnel',
  landing_page text,
  referrer text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  utm_term text,
  utm_content text,
  gclid text,
  fbclid text,
  owner_notes text,
  assigned_to uuid,
  is_test boolean NOT NULL DEFAULT false,
  lead_token_hash text NOT NULL
);
REVOKE ALL ON public.seller_leads FROM anon;
GRANT ALL ON public.seller_leads TO service_role;
GRANT SELECT (
  id, created_at, updated_at, status, stage, last_step, completed_at,
  address, address_line1, city, state, postcode, county, lat, lng,
  address_provider, address_place_id, address_confirmed,
  first_name, last_name, email, phone, timeline, is_owner, has_agent,
  property_type, bedrooms, bathrooms, pool, garage_spaces, carport_spaces,
  occupancy, condition, asking_price, best_cash_price, sell_reason,
  sell_reason_other, answers, sms_opt_in, sms_consent_at, sms_consent_text,
  sms_consent_ip, sms_consent_user_agent, sms_consent_page_url,
  submit_consent_text, consent_version, consent_ip, consent_user_agent,
  consent_page_url, consent_at, source, landing_page, referrer,
  utm_source, utm_medium, utm_campaign, utm_term, utm_content, gclid,
  fbclid, owner_notes, assigned_to, is_test
) ON public.seller_leads TO authenticated;
GRANT UPDATE (stage, owner_notes, assigned_to) ON public.seller_leads TO authenticated;
GRANT DELETE ON public.seller_leads TO authenticated;
ALTER TABLE public.seller_leads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can select seller leads" ON public.seller_leads
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update seller leads" ON public.seller_leads
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete seller leads" ON public.seller_leads
  FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE INDEX seller_leads_created_at_desc_idx ON public.seller_leads (created_at DESC);
CREATE INDEX seller_leads_stage_idx ON public.seller_leads (stage);
CREATE INDEX seller_leads_status_idx ON public.seller_leads (status);
CREATE INDEX seller_leads_phone_idx ON public.seller_leads (phone);
CREATE INDEX seller_leads_email_idx ON public.seller_leads (email);

CREATE FUNCTION public.set_seller_leads_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;
CREATE TRIGGER set_seller_leads_updated_at
BEFORE UPDATE ON public.seller_leads
FOR EACH ROW EXECUTE FUNCTION public.set_seller_leads_updated_at();