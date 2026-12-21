-- Phase 2 planner upgrades: your own option types, deadlines, and full folder pages.

-- 1. Appointment types and project categories can now be anything you add.
alter table public.appointments drop constraint if exists appointments_kind_check;
alter table public.projects drop constraint if exists projects_category_check;
alter table public.appointments add constraint appointments_kind_len check (char_length(kind) between 1 and 40);
alter table public.projects add constraint projects_category_len check (char_length(category) between 1 and 40);

-- The extra options you add (e.g. a "Gym" appointment type), with their colour.
create table public.options (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null,
  position int not null default 0,
  list text not null check (list in ('appointment','project')),
  label text not null check (char_length(label) between 1 and 40),
  color text not null default '#3da2ff',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
alter table public.options enable row level security;
revoke all on public.options from anon;
grant select, insert, update, delete on public.options to authenticated;
create policy "owner select" on public.options for select to authenticated using ((select auth.uid()) = user_id);
create policy "owner insert" on public.options for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "owner update" on public.options for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "owner delete" on public.options for delete to authenticated using ((select auth.uid()) = user_id);
create trigger touch before update on public.options for each row execute function public.touch_updated_at();

-- 2. Deadlines: any to-do can have a due date (shown on the calendar).
alter table public.todos add column if not exists due date;
create index if not exists todos_user_due_idx on public.todos (user_id, due) where due is not null;

-- 3. Folder pages: a journal (dated entries) and saved links. Folder tasks keep
--    their due dates inside items (jsonb: {id,text,done,due}).
alter table public.folders add column if not exists journal jsonb not null default '[]';
alter table public.folders add column if not exists links jsonb not null default '[]';

-- 4. Weekly backups include the new options table.
create or replace function private.take_backups() returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.backups (user_id, data)
  select u.id, jsonb_build_object(
    'todos',        coalesce((select jsonb_agg(t) from public.todos t where t.user_id = u.id), '[]'),
    'events',       coalesce((select jsonb_agg(t) from public.events t where t.user_id = u.id), '[]'),
    'habits',       coalesce((select jsonb_agg(t) from public.habits t where t.user_id = u.id), '[]'),
    'folders',      coalesce((select jsonb_agg(t) from public.folders t where t.user_id = u.id), '[]'),
    'projects',     coalesce((select jsonb_agg(t) from public.projects t where t.user_id = u.id), '[]'),
    'appointments', coalesce((select jsonb_agg(t) from public.appointments t where t.user_id = u.id), '[]'),
    'options',      coalesce((select jsonb_agg(t) from public.options t where t.user_id = u.id), '[]'),
    'vault',        coalesce((select jsonb_agg(t) from public.vault t where t.user_id = u.id), '[]')
  )
  from auth.users u;
  delete from public.backups where taken_at < now() - interval '8 weeks';
  delete from public.passkey_challenges where expires_at < now();
end $$;
revoke all on function private.take_backups() from public, anon, authenticated;
