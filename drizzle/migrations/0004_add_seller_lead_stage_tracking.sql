ALTER TABLE public.seller_leads
  ADD COLUMN stage_changed_at timestamptz NOT NULL DEFAULT now();

UPDATE public.seller_leads
SET stage_changed_at = updated_at
WHERE stage_changed_at IS NULL;

GRANT UPDATE (stage_changed_at) ON public.seller_leads TO authenticated;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'seller_leads'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.seller_leads;
  END IF;
END
$$;