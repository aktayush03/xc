create type app_role as enum ('student','faculty','institution_admin','super_admin');
create table institutions(id uuid primary key default gen_random_uuid(), name text not null);
create table profiles(id uuid primary key references auth.users on delete cascade,
  institution_id uuid references institutions, role app_role not null default 'student',
  full_name text not null check (char_length(full_name) between 1 and 80));
create table support_requests(id uuid primary key default gen_random_uuid(),
  student_id uuid not null default auth.uid() references profiles on delete cascade,
  mentor_id uuid not null references profiles, message text not null check (char_length(message) between 1 and 2000),
  consented_at timestamptz not null default now(), created_at timestamptz not null default now());
create table projects(id uuid primary key default gen_random_uuid(), institution_id uuid not null references institutions,
  faculty_id uuid references profiles, title text not null check (char_length(title) between 1 and 120));
create table project_members(project_id uuid references projects on delete cascade,
  user_id uuid references profiles on delete cascade, primary key(project_id,user_id));
create table tasks(id uuid primary key default gen_random_uuid(), project_id uuid not null references projects on delete cascade,
  assignee_id uuid not null, title text not null check (char_length(title) between 1 and 160), due date, done boolean not null default false,
  foreign key(project_id,assignee_id) references project_members);
create table evidence(id uuid primary key default gen_random_uuid(), task_id uuid not null references tasks on delete cascade,
  author_id uuid not null default auth.uid() references profiles, note text not null check (char_length(note) between 1 and 1000),
  created_at timestamptz not null default now());
create table disputes(id uuid primary key default gen_random_uuid(), evidence_id uuid not null references evidence on delete cascade,
  raised_by uuid not null default auth.uid() references profiles, reason text not null check (char_length(reason) between 1 and 1000));
create table audit_logs(id bigint generated always as identity primary key, actor_id uuid, action text not null, at timestamptz not null default now());
create index on support_requests(student_id); create index on support_requests(mentor_id);
create index on project_members(user_id); create index on tasks(project_id); create index on evidence(task_id);

create function new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into profiles(id,full_name) values(new.id, left(coalesce(nullif(new.raw_user_meta_data->>'full_name',''),'Unnamed'),80)); return new; end $$;
create trigger on_signup after insert on auth.users for each row execute function new_user();

create function my_inst() returns uuid language sql stable security definer set search_path=public as
$$ select institution_id from profiles where id=auth.uid() $$;
create function can_see(p uuid) returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from project_members where project_id=p and user_id=auth.uid())
   or exists(select 1 from projects j join profiles u on u.id=auth.uid() where j.id=p and j.institution_id=u.institution_id
     and (j.faculty_id=u.id or u.role='institution_admin')) $$;
create function is_member(p uuid) returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from project_members where project_id=p and user_id=auth.uid()) $$;
create function is_faculty(u uuid) returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from profiles where id=u and role='faculty' and institution_id=my_inst()) $$;

create function create_project(p_title text, p_faculty uuid) returns uuid language plpgsql security definer set search_path=public as $$
declare pid uuid; begin
  if my_inst() is null or not is_faculty(p_faculty) then raise exception 'not allowed'; end if;
  insert into projects(institution_id,faculty_id,title) values(my_inst(),p_faculty,p_title) returning id into pid;
  insert into project_members values(pid,auth.uid()); return pid; end $$;
create function invite_member(p uuid, p_email text) returns void language plpgsql security definer set search_path=public as $$
begin if not is_member(p) then raise exception 'not allowed'; end if;
  insert into project_members select p, u.id from auth.users u join profiles f on f.id=u.id
  where lower(u.email)=lower(p_email) and f.institution_id=my_inst() on conflict do nothing; end $$;
-- the only way a mentor reads requests, so every read is logged
create function mentor_inbox() returns table(student text, message text, created_at timestamptz)
language plpgsql security definer set search_path=public as $$
begin if not is_faculty(auth.uid()) then return; end if;
  insert into audit_logs(actor_id,action) values(auth.uid(),'read_support_inbox');
  return query select p.full_name, s.message, s.created_at from support_requests s join profiles p on p.id=s.student_id
    where s.mentor_id=auth.uid() and p.institution_id=my_inst() order by s.created_at desc; end $$;

alter table institutions enable row level security; alter table profiles enable row level security;
alter table support_requests enable row level security; alter table projects enable row level security;
alter table project_members enable row level security; alter table tasks enable row level security;
alter table evidence enable row level security; alter table disputes enable row level security;
alter table audit_logs enable row level security;
create policy a on institutions for select using (id=my_inst());
create policy a on profiles for select using (id=auth.uid() or institution_id=my_inst());
create policy r on support_requests for select using (student_id=auth.uid());
create policy w on support_requests for insert with check (student_id=auth.uid() and is_faculty(mentor_id));
create policy d on support_requests for delete using (student_id=auth.uid());
create policy a on projects for select using (can_see(id));
create policy a on project_members for select using (can_see(project_id));
create policy r on tasks for select using (can_see(project_id));
create policy w on tasks for insert with check (is_member(project_id));
create policy u on tasks for update using (is_member(project_id)) with check (is_member(project_id));
create policy r on evidence for select using (exists(select 1 from tasks t where t.id=task_id));
create policy w on evidence for insert with check (author_id=auth.uid() and exists(select 1 from tasks t where t.id=task_id and is_member(t.project_id)));
create policy r on disputes for select using (exists(select 1 from evidence e where e.id=evidence_id));
create policy w on disputes for insert with check (raised_by=auth.uid() and exists(select 1 from evidence e join tasks t on t.id=e.task_id where e.id=evidence_id and is_member(t.project_id)));
grant usage on schema public to authenticated;
grant select,insert,update,delete on all tables in schema public to authenticated;
