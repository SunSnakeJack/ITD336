-- Admin-created test accounts: tracked, expiring, and never ADMIN.
create table public.test_accounts (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  created_by uuid references public.profiles(id) on delete set null,
  weak_password boolean not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null check (expires_at > created_at)
);
alter table public.test_accounts enable row level security;
revoke all on public.test_accounts from public, anon, authenticated, service_role;

-- Also covers later role edits made from the user management screen.
create function public.enforce_test_account_roles() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_weak boolean;
  v_code text;
begin
  select weak_password into v_weak from public.test_accounts where user_id = new.user_id;
  if not found then return new; end if;
  select code into v_code from public.roles where id = new.role_id;
  if v_code in ('ADMIN', 'PRIORITY_USER') or (v_weak and v_code not in ('STUDENT', 'TEACHER')) then
    raise exception 'TEST_ACCOUNT_ROLE_FORBIDDEN' using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke all on function public.enforce_test_account_roles() from public, anon, authenticated;
create trigger enforce_test_account_roles before insert or update on public.user_roles
for each row execute function public.enforce_test_account_roles();

create function public.register_test_account(
  p_user_id uuid, p_actor uuid, p_role_codes text[], p_days integer, p_weak boolean)
returns timestamptz language plpgsql security definer set search_path = '' as $$
declare
  v_email text;
  v_roles text[];
  v_expires timestamptz;
begin
  if not exists (
    select 1 from public.user_roles ur
    join public.roles r on r.id = ur.role_id
    join public.profiles p on p.id = ur.user_id
    where ur.user_id = p_actor and r.code = 'ADMIN' and p.account_status = 'ACTIVE'
  ) then raise exception 'FORBIDDEN' using errcode = '42501'; end if;

  select lower(btrim(email)) into v_email from auth.users where id = p_user_id;
  if v_email is null or v_email !~ '^uitest[.][a-z0-9._-]+@northbkk[.]ac[.]th$' then
    raise exception 'INVALID_TEST_EMAIL' using errcode = '22023';
  end if;
  -- Same lock as add_admin_preassigned_user, so the two cannot claim one email at once.
  perform pg_advisory_xact_lock(336, hashtext(v_email));
  if exists (select 1 from public.preassigned_user_roles where email = v_email) then
    raise exception 'EMAIL_ALREADY_PREASSIGNED' using errcode = '23505';
  end if;

  select array_agg(distinct code) into v_roles from unnest(p_role_codes) as codes(code);
  if v_roles is null
     or (select count(*) from public.roles r where r.code = any(v_roles)) <> cardinality(v_roles)
     or p_days is null or p_days < 1 or p_days > (case when p_weak then 1 else 7 end)
     or p_weak is null then
    raise exception 'INVALID_TEST_ACCOUNT' using errcode = '22023';
  end if;

  v_expires := now() + make_interval(days => p_days);
  insert into public.test_accounts(user_id, created_by, weak_password, expires_at)
  values (p_user_id, p_actor, p_weak, v_expires);
  insert into public.user_roles(user_id, role_id, assigned_by)
  select p_user_id, r.id, p_actor from public.roles r where r.code = any(v_roles);
  perform public.write_audit(p_actor, 'TEST_ACCOUNT_CREATED', 'profile', p_user_id,
    jsonb_build_object('role_codes', v_roles, 'expires_at', v_expires, 'weak_password', p_weak));
  return v_expires;
end;
$$;
revoke all on function public.register_test_account(uuid, uuid, text[], integer, boolean) from public, anon, authenticated;
grant execute on function public.register_test_account(uuid, uuid, text[], integer, boolean) to service_role;

-- Runs every minute. An expired account that someone re-activates is disabled again.
create function public.expire_test_accounts() returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_ids uuid[];
begin
  select array_agg(t.user_id) into v_ids
  from public.test_accounts t join public.profiles p on p.id = t.user_id
  where t.expires_at <= now() and p.account_status = 'ACTIVE';
  if v_ids is null then return 0; end if;
  update auth.users set banned_until = greatest(banned_until, now() + interval '100 years')
  where id = any(v_ids);
  update public.profiles set account_status = 'INACTIVE', updated_at = now() where id = any(v_ids);
  perform public.write_audit(null, 'TEST_ACCOUNT_EXPIRED', 'profile', id) from unnest(v_ids) as ids(id);
  return cardinality(v_ids);
end;
$$;
revoke all on function public.expire_test_accounts() from public, anon, authenticated;

select cron.schedule('itd336-expire-test-accounts', '* * * * *', 'select public.expire_test_accounts()');
