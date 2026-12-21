-- Your own images for the Home emblem and J.A.R.V.I.S (stored privately as small data URLs).
create table public.appearance (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  orb_image text check (orb_image is null or (orb_image like 'data:image/%' and length(orb_image) < 1500000)),
  jarvis_image text check (jarvis_image is null or (jarvis_image like 'data:image/%' and length(jarvis_image) < 1500000)),
  jarvis_eyes jsonb,
  updated_at timestamptz not null default now()
);
alter table public.appearance enable row level security;
revoke all on public.appearance from anon;
grant select, insert, update, delete on public.appearance to authenticated;
create policy "owner select" on public.appearance for select to authenticated using ((select auth.uid()) = user_id);
create policy "owner insert" on public.appearance for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "owner update" on public.appearance for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "owner delete" on public.appearance for delete to authenticated using ((select auth.uid()) = user_id);
create trigger touch before update on public.appearance for each row execute function public.touch_updated_at();
