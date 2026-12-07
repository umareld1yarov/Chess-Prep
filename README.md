# Chess Prep

Подготовка к сопернику: ник на Lichess и/или Chess.com → отчёт по дебютному репертуару.
Принципы и план продукта — в [CLAUDE.md](CLAUDE.md).

## Запуск

Нужны Node.js ≥ 22 и pnpm.

```bash
pnpm install
cp .env.example apps/web/.env.local   # контакт для Chess.com и ключи Supabase
pnpm dev                              # http://localhost:3000
```

Supabase (проект «Chess Prep»): вход по ссылке на почту, сохранённые аккаунты пользователя
и общий кеш партий. Схема — в `packages/db/migrations`. Без `SUPABASE_SECRET_KEY` сайт работает,
но без кеша (партии каждый раз качаются с площадок).

Разбор партий Stockfish (ошибки, зевки, позиции для тренировки). Берёт из кеша партии без оценок,
быстро оценивает все позиции, критические моменты пересчитывает глубже; оценки позиций кешируются
по FEN для всех пользователей. Партии, уже разобранные на Lichess, приходят с готовыми оценками.

```bash
pnpm --filter @chess-prep/worker evaluate                         # вся очередь (по 20 партий)
pnpm --filter @chess-prep/worker evaluate lichess:<ник> --limit 50 --threads 4
pnpm --filter @chess-prep/worker evaluate --watch                 # фоновый режим
```

По умолчанию — WASM-сборка из npm-пакета `stockfish`; `STOCKFISH_PATH=<путь к stockfish>` —
нативный движок (в несколько раз быстрее). Stockfish распространяется под GPL-3.0. В браузере на доске анализа работает отдельная сборка
Stockfish 19 lite (однопоточная WASM): `apps/web/scripts/copy-stockfish.mjs` копирует её в
`apps/web/public/stockfish/` перед `dev`/`build`; под доской есть ссылка на исходники.

Проверка конвейера без веб-интерфейса:

```bash
pnpm --filter @chess-prep/worker analyze lichess:<ник> chesscom:<ник>
```

## Проверки

```bash
pnpm check    # lint + typecheck + test + format:check
```

## Структура

| Путь                    | Что внутри                                                                      |
| ----------------------- | ------------------------------------------------------------------------------- |
| `packages/engine`       | Чистый TypeScript: тип `Game`, анализ репертуара (по цвету × контролю), тесты   |
| `packages/game-sources` | Lichess (NDJSON-стрим) и Chess.com (помесячные архивы) → `Game`, Zod на границе |
| `packages/ai-provider`  | Интерфейс AI-провайдера (без реализаций)                                        |
| `packages/db`           | Supabase: миграции, аккаунты пользователя, общий кеш партий                     |
| `apps/web`              | Next.js: «Моя игра», «Тренировка», «Я против соперника», «Соперник», вход       |
| `apps/worker`           | Разбор партий Stockfish (`evaluate`) и CLI `analyze`                            |

## Данные

Названия дебютов — из базы [lichess-org/chess-openings](https://github.com/lichess-org/chess-openings)
(CC0). Индекс позиций `packages/engine/src/opening-book/book.json` пересобирается командой
`pnpm --filter @chess-prep/engine build:openings <папка с a.tsv … e.tsv>`.
