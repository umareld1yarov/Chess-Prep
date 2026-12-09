-- Попытки в тренировке: какую позицию решали, верно ли и по каким темам.
-- Из них — итог дня, серия дней подряд и «Тренировка работает» (точность по темам было → стало).
-- day — местная дата игрока: «сегодня» у игрока в Ташкенте наступает раньше, чем по UTC.
create table public.training_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  position_id text not null check (length(position_id) <= 100),
  correct boolean not null,
  themes text[] not null default '{}' check (cardinality(themes) <= 16),
  day date not null,
  daily boolean not null default false,
  created_at timestamptz not null default now()
);

create index training_attempts_user_day on public.training_attempts (user_id, day);

alter table public.training_attempts enable row level security;

create policy "Свои попытки: чтение" on public.training_attempts
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Свои попытки: создание" on public.training_attempts
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Свои попытки: удаление" on public.training_attempts
  for delete to authenticated using ((select auth.uid()) = user_id);
