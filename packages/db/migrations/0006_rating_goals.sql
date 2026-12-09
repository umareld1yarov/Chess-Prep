-- Цель по рейтингу: одна на пользователя («1300 → 1500 в рапиде на Chess.com»).
-- start_rating — рейтинг в момент постановки цели: от него считается пройденный путь.
create table public.rating_goals (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  platform text not null check (platform in ('lichess', 'chesscom')),
  time_class text not null
    check (time_class in ('bullet', 'blitz', 'rapid', 'classical', 'correspondence')),
  target integer not null check (target between 100 and 3500),
  start_rating integer not null check (start_rating between 100 and 3500),
  created_at timestamptz not null default now()
);

alter table public.rating_goals enable row level security;

create policy "Своя цель: чтение" on public.rating_goals
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Своя цель: создание" on public.rating_goals
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Своя цель: изменение" on public.rating_goals
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Своя цель: удаление" on public.rating_goals
  for delete to authenticated using ((select auth.uid()) = user_id);
