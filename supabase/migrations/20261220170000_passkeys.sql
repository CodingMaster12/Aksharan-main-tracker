-- Touch ID / passkey sign-in. Only the public half of each passkey is stored.
create table public.passkeys (
  id text primary key,                       -- credential id (base64url)
  user_id uuid not null references auth.users on delete cascade,
  public_key text not null,                  -- base64url COSE public key
  counter bigint not null default 0,
  transports text[] not null default '{}',
  label text not null default 'MacBook Touch ID',
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);
alter table public.passkeys enable row level security;
revoke all on public.passkeys from anon, authenticated;
grant select, delete on public.passkeys to authenticated;
create policy "owner select" on public.passkeys for select to authenticated using ((select auth.uid()) = user_id);
create policy "owner delete" on public.passkeys for delete to authenticated using ((select auth.uid()) = user_id);
create index passkeys_user_id_idx on public.passkeys (user_id);

-- One-time challenges, only touched by the passkey edge function (service role).
create table public.passkey_challenges (
  id uuid primary key default gen_random_uuid(),
  challenge text not null,
  kind text not null check (kind in ('register','login')),
  user_id uuid references auth.users on delete cascade,
  expires_at timestamptz not null default now() + interval '5 minutes'
);
alter table public.passkey_challenges enable row level security;
revoke all on public.passkey_challenges from anon, authenticated;
