-- Run against a local database after all migrations. Rolls back.
begin;
insert into auth.users(id,email) values
  ('00000000-0000-0000-0000-00000000a001','admin@northbkk.ac.th'),
  ('00000000-0000-0000-0000-00000000a002','uitest.weak@northbkk.ac.th'),
  ('00000000-0000-0000-0000-00000000a003','person@northbkk.ac.th');
insert into public.profiles(id) select id from auth.users where id::text like '00000000-0000-0000-0000-00000000a00%' on conflict do nothing;
insert into public.user_roles(user_id,role_id) select '00000000-0000-0000-0000-00000000a001', id from public.roles where code='ADMIN';
do $$
declare
  a uuid := '00000000-0000-0000-0000-00000000a001';
  w uuid := '00000000-0000-0000-0000-00000000a002';
  r uuid := '00000000-0000-0000-0000-00000000a003';
begin
  begin perform public.register_test_account(r, a, array['STUDENT'], 1, true); raise 'real email accepted';
  exception when others then if sqlerrm <> 'INVALID_TEST_EMAIL' then raise; end if; end;
  begin perform public.register_test_account(w, r, array['STUDENT'], 1, true); raise 'non admin accepted';
  exception when others then if sqlerrm <> 'FORBIDDEN' then raise; end if; end;
  begin perform public.register_test_account(w, a, array['STAFF'], 1, true); raise 'weak staff accepted';
  exception when others then if sqlerrm <> 'TEST_ACCOUNT_ROLE_FORBIDDEN' then raise; end if; end;
  begin perform public.register_test_account(w, a, array['STUDENT'], 7, true); raise 'weak long expiry accepted';
  exception when others then if sqlerrm <> 'INVALID_TEST_ACCOUNT' then raise; end if; end;
  perform public.register_test_account(w, a, array['STUDENT'], 1, true);
  begin insert into public.user_roles(user_id,role_id) select w, id from public.roles where code='ADMIN'; raise 'admin granted';
  exception when others then if sqlerrm <> 'TEST_ACCOUNT_ROLE_FORBIDDEN' then raise; end if; end;
  if public.expire_test_accounts() <> 0 then raise 'expired too early'; end if;
  update public.test_accounts set created_at = now() - interval '2 days', expires_at = now() - interval '1 day' where user_id = w;
  if public.expire_test_accounts() <> 1 then raise 'not expired'; end if;
  if (select account_status::text from public.profiles where id = w) <> 'INACTIVE'
     or (select banned_until from auth.users where id = w) is null then raise 'not disabled'; end if;
end $$;
rollback;
