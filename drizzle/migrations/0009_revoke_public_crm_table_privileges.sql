REVOKE ALL ON public.seller_lead_activities,public.seller_lead_tasks,public.crm_goals,public.admin_notification_reads FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT ON public.seller_lead_activities TO authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.seller_lead_tasks TO authenticated;
GRANT SELECT,INSERT,UPDATE ON public.crm_goals TO authenticated;
GRANT SELECT,INSERT,UPDATE ON public.admin_notification_reads TO authenticated;
GRANT ALL ON public.seller_lead_activities,public.seller_lead_tasks,public.crm_goals,public.admin_notification_reads TO service_role;