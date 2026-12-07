-- Общий кеш оценок позиций Stockfish для всех пользователей.
-- Ключ — первые четыре поля FEN (без счётчиков ходов): одна и та же позиция из разных партий
-- считается один раз. Оценка — с точки зрения белых.
create table public.position_evals (
  fen text primary key,
  depth smallint not null check (depth > 0),
  cp integer,
  mate integer,
  best text,
  evaluated_at timestamptz not null default now(),
  check ((cp is null) <> (mate is null))
);

-- Только сервер (секретный ключ): политик нет, RLS закрывает доступ всем остальным.
alter table public.position_evals enable row level security;

-- Очередь на разбор: партии без оценок, свежие первыми.
create index games_without_evals_idx on public.games (played_at desc)
  where data -> 'evals' is null;
