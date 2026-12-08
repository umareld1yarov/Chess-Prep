-- Оценки Stockfish (наш воркер) хранятся внутри партии. Повторная выгрузка партий с площадки
-- приходит без них и не должна их затирать — даже если воркер пишет оценки в ту же секунду:
-- проверка в триггере идёт под блокировкой строки, без гонки «прочитал → записал».
create function public.games_keep_evals() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.data->'evals' is null and old.data->'evals' is not null then
    new.data := new.data || jsonb_build_object('evals', old.data->'evals');
  end if;
  return new;
end;
$$;

create trigger games_keep_evals
before update on public.games
for each row execute function public.games_keep_evals();
