-- Chess Prep: аккаунты пользователей на площадках и общий кеш партий.
-- Применяется к проекту Supabase «Chess Prep» (eu-central-1).

-- Аккаунты пользователя на Lichess / Chess.com («это я»). Один аккаунт на площадку.
create table public.player_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  platform text not null check (platform in ('lichess', 'chesscom')),
  username text not null check (username ~ '^[A-Za-z0-9_-]{2,30}$'),
  created_at timestamptz not null default now(),
  unique (user_id, platform)
);

alter table public.player_accounts enable row level security;

create policy "Свои аккаунты: чтение" on public.player_accounts
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Свои аккаунты: добавление" on public.player_accounts
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Свои аккаунты: изменение" on public.player_accounts
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Свои аккаунты: удаление" on public.player_accounts
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Общий кеш партий для всех пользователей: партии соперника качаются один раз.
-- Пишет и читает только сервер (секретный ключ): политик нет, RLS закрывает доступ остальным.
create table public.games (
  platform text not null check (platform in ('lichess', 'chesscom')),
  id text not null,
  played_at timestamptz not null,
  -- Ники в нижнем регистре: так ищем партии игрока.
  white text not null,
  black text not null,
  -- Партия в едином формате Game из пакета engine.
  data jsonb not null,
  created_at timestamptz not null default now(),
  primary key (platform, id)
);

create index games_white_idx on public.games (platform, white, played_at desc);
create index games_black_idx on public.games (platform, black, played_at desc);

alter table public.games enable row level security;

-- Когда и до какой партии скачан игрок: следующий раз докачиваем только новое.
create table public.game_fetches (
  platform text not null check (platform in ('lichess', 'chesscom')),
  username text not null,
  fetched_at timestamptz not null,
  newest_played_at timestamptz,
  primary key (platform, username)
);

alter table public.game_fetches enable row level security;
