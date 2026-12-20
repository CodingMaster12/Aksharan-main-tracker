-- J.A.R.V.I.S planner: one table per section, each row owned by the signed-in user.

create table public.todos (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null,
  position int not null default 0,
  text text not null default '',
  done boolean not null default false,
  scope text not null default 'daily' check (scope in ('daily','weekly','long')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table public.events (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null,
  position int not null default 0,
  date date not null,
  time text not null default '',
  title text not null default '',
  color text not null default '#3da2ff',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table public.habits (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null,
  position int not null default 0,
  name text not null default '',
  log date[] not null default '{}',
  goal int,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table public.folders (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null,
  position int not null default 0,
  name text not null default '',
  status text not null default 'Active' check (status in ('Active','Urgent','Ongoing','Paused','Done')),
  color text not null default '#3da2ff',
  notes text not null default '',
  items jsonb not null default '[]',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table public.projects (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null,
  position int not null default 0,
  name text not null default '',
  url text not null default '',
  category text not null default 'Other' check (category in ('Coding','Venture','Learning','Other')),
  description text not null default '',
  status text not null default 'Idea' check (status in ('Idea','Building','Live','Paused')),
  added_at date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table public.appointments (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null,
  position int not null default 0,
  title text not null default '',
  date date not null,
  time text not null default '',
  location text not null default '',
  kind text not null default 'Personal' check (kind in ('Medical','School','Work','Personal')),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- Vault: only the encrypted blob (AES-GCM, key derived in the browser) is stored.
create table public.vault (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  blob jsonb not null,
  updated_at timestamptz not null default now()
);

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;

do $$
declare t text;
begin
  foreach t in array array['todos','events','habits','folders','projects','appointments','vault'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "owner select" on public.%I for select to authenticated using ((select auth.uid()) = user_id)', t);
    execute format('create policy "owner insert" on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "owner update" on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "owner delete" on public.%I for delete to authenticated using ((select auth.uid()) = user_id)', t);
    execute format('create trigger touch before update on public.%I for each row execute function public.touch_updated_at()', t);
  end loop;
end $$;

-- Single-owner site: refuse any account after the first one.
create schema if not exists private;
create function private.only_one_owner() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from auth.users) then
    raise exception 'This planner already has an owner';
  end if;
  return new;
end $$;
revoke all on function private.only_one_owner() from public, anon, authenticated;
create trigger only_one_owner before insert on auth.users
  for each row execute function private.only_one_owner();
