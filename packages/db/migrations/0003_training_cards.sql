-- Прогресс тренировки: интервальное повторение позиций из собственных ошибок.
-- position_id — «платформа:партия:полуход» (см. engine/src/training/positions.ts).
create table public.training_cards (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  position_id text not null check (length(position_id) <= 100),
  reps integer not null default 0 check (reps >= 0),
  interval_days integer not null default 0 check (interval_days >= 0),
  due_at timestamptz not null,
  lapses integer not null default 0 check (lapses >= 0),
  reviewed_at timestamptz not null default now(),
  primary key (user_id, position_id)
);

alter table public.training_cards enable row level security;

create policy "Свои карточки: чтение" on public.training_cards
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Свои карточки: создание" on public.training_cards
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Свои карточки: изменение" on public.training_cards
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Свои карточки: удаление" on public.training_cards
  for delete to authenticated using ((select auth.uid()) = user_id);
