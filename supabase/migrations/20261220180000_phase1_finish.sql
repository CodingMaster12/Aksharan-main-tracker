-- Repeating events and repeating daily to-dos.
alter table public.events add column repeat text not null default 'none' check (repeat in ('none','daily','weekly','monthly'));
alter table public.todos add column repeats boolean not null default false;
alter table public.todos add column done_on date;

-- Weekly cloud backups (a full snapshot of every section, kept for 8 weeks).
create table public.backups (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  taken_at timestamptz not null default now(),
  data jsonb not null
);
alter table public.backups enable row level security;
revoke all on public.backups from anon, authenticated;
grant select on public.backups to authenticated;
create policy "owner select" on public.backups for select to authenticated using ((select auth.uid()) = user_id);
create index backups_user_taken_idx on public.backups (user_id, taken_at desc);

create function private.take_backups() returns void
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
    'vault',        coalesce((select jsonb_agg(t) from public.vault t where t.user_id = u.id), '[]')
  )
  from auth.users u;
  delete from public.backups where taken_at < now() - interval '8 weeks';
  delete from public.passkey_challenges where expires_at < now();
end $$;
revoke all on function private.take_backups() from public, anon, authenticated;

create extension if not exists pg_cron;
select cron.schedule('weekly-backup', '0 11 * * 0', 'select private.take_backups()');  -- Sundays 6 AM Toronto
