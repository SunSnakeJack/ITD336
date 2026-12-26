-- email-worker looks up the previous message it sent for the same request so the
-- next e-mail joins that thread. service_role had no SELECT on the outbox, so the
-- lookup always returned 403. Grant only the columns that query reads or filters on.
-- anon and authenticated get nothing.
grant select (entity_type, entity_id, recipient_email, status, provider_message_id, sent_at)
  on public.notification_outbox to service_role;
