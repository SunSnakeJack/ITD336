-- An approved key request whose window has started can no longer be cancelled; it must be returned.
-- A trigger covers every cancellation path (RPC, e-mail action links) without redefining them.
-- Limitation: the system cannot tell whether the key was actually picked up.
create or replace function public.block_started_key_request_cancellation()
returns trigger language plpgsql set search_path='' as $$
begin
  if old.status in ('APPROVED','IN_USE') and new.status='CANCELLED'
     and old.starts_at<=now() and old.ends_at>now() then
    raise exception 'KEY_REQUEST_NOT_CANCELLABLE' using errcode='55000';
  end if;
  return new;
end $$;

revoke all on function public.block_started_key_request_cancellation() from public,anon,authenticated;

create trigger key_requests_block_started_cancellation
before update of status on public.key_requests
for each row execute function public.block_started_key_request_cancellation();
