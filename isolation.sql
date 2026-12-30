\set ON_ERROR_STOP on
create role authenticated; create schema auth;
create table auth.users(id uuid primary key, email text, raw_user_meta_data jsonb default '{}');
create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
grant usage on schema auth to authenticated;
\i supabase/migrations/001_init.sql
insert into institutions values('00000000-0000-0000-0000-0000000000aa','Test College');
insert into auth.users(id,email) select ('00000000-0000-0000-0000-00000000000'||n)::uuid, 'u'||n||'@test.in' from generate_series(1,3) n;
update profiles set institution_id='00000000-0000-0000-0000-0000000000aa';
update profiles set role='faculty' where id::text like '%3';
set role authenticated;
set test.uid='00000000-0000-0000-0000-000000000001';
insert into support_requests(mentor_id,message) values('00000000-0000-0000-0000-000000000003','private');
select create_project('P','00000000-0000-0000-0000-000000000003');
set test.uid='00000000-0000-0000-0000-000000000002';
do $$ begin
  assert (select count(*) from support_requests)=0, 'other student sees request';
  assert (select count(*) from mentor_inbox())=0, 'student reads inbox';
  assert (select count(*) from projects)=0, 'non-member sees project';
  update profiles set role='super_admin';
  assert (select count(*) from profiles where role='super_admin')=0, 'self promotion';
end $$;
set test.uid='00000000-0000-0000-0000-000000000003';
do $$ begin
  assert (select count(*) from mentor_inbox())=1, 'mentor cannot read';
  assert (select count(*) from projects)=1, 'faculty cannot see project';
end $$;
reset role;
do $$ begin assert (select count(*) from audit_logs)=1, 'read not logged'; end $$;
\echo ALL ISOLATION CHECKS PASSED
