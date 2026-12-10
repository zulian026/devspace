begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(15);

insert into auth.users (id, email, raw_user_meta_data)
values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'devspace-a@example.test', '{"display_name":"  Developer A  "}'),
  ('bbbbbbbb-0000-4000-8000-000000000002', 'devspace-b@example.test', '{"display_name":"\u0001"}');

select is(
  (select display_name from public.profiles where id = 'aaaaaaaa-0000-4000-8000-000000000001'),
  'Developer A', 'Signup trigger trims valid metadata'
);
select is(
  (select display_name from public.profiles where id = 'bbbbbbbb-0000-4000-8000-000000000002'),
  'Developer', 'Invalid metadata gets the default display name'
);

set local role anon;
select throws_ok('select id from public.profiles', '42501', null, 'Anonymous read is denied');
select throws_ok(
  $$update public.profiles set display_name = 'Intruder'$$,
  '42501', null, 'Anonymous update is denied'
);
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}';
select results_eq(
  $$select display_name from public.profiles$$,
  $$values ('Developer A'::text)$$,
  'User A can see only their own profile'
);
update public.profiles set display_name = 'Renamed A'
where id = 'aaaaaaaa-0000-4000-8000-000000000001';

select is(
  (select display_name from public.profiles where id = 'aaaaaaaa-0000-4000-8000-000000000001'),
  'Renamed A', 'User A can rename their own profile'
);
select is_empty(
  $$select id from public.profiles where id = 'bbbbbbbb-0000-4000-8000-000000000002'$$,
  'User A cannot read User B'
);
select lives_ok(
  $statement$
    do $assert$
    begin
      update public.profiles set display_name = 'Intruder'
      where id = 'bbbbbbbb-0000-4000-8000-000000000002';
      if found then raise exception 'Cross-user update was applied'; end if;
    end;
    $assert$;
  $statement$,
  'User A cannot update User B'
);
select throws_ok(
  $$update public.profiles set id = 'aaaaaaaa-0000-4000-8000-000000000003'$$,
  '42501', null, 'User A cannot set the owner'
);
select throws_ok(
  $$update public.profiles set updated_at = now()$$,
  '42501', null, 'User A cannot set the managed timestamp'
);
select throws_ok(
  $$insert into public.profiles (id) values ('aaaaaaaa-0000-4000-8000-000000000003')$$,
  '42501', null, 'Authenticated client insert is denied'
);
select throws_ok(
  $$delete from public.profiles$$,
  '42501', null, 'Authenticated client delete is denied'
);
select throws_ok(
  $$update public.profiles set display_name = ''$$,
  '23514', null, 'The database rejects an invalid name'
);

set local request.jwt.claims = '{"sub":"bbbbbbbb-0000-4000-8000-000000000002","role":"authenticated"}';
select results_eq(
  $$select display_name from public.profiles$$,
  $$values ('Developer'::text)$$,
  'User B can see only their own unchanged profile'
);

reset role;
delete from auth.users where id = 'aaaaaaaa-0000-4000-8000-000000000001';
select is_empty(
  $$select id from public.profiles where id = 'aaaaaaaa-0000-4000-8000-000000000001'$$,
  'Deleting an Auth user cascades to the profile'
);

select * from finish();
rollback;
