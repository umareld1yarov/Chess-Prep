import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/.next/**',
      '**/coverage/**',
      '**/next-env.d.ts',
      'apps/web/public/stockfish/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strict,
  {
    rules: {
      // Один файл — одна ответственность.
      'max-lines': ['error', { max: 200, skipBlankLines: true, skipComments: true }],
      '@typescript-eslint/consistent-type-imports': 'error',
      // Пакеты импортируют друг друга только через публичный index.ts.
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@chess-prep/*/*'],
              message: 'Импортируйте пакет только через его index.ts.',
            },
            { group: ['**/packages/*/src/**'], message: 'Используйте @chess-prep/<пакет>.' },
          ],
        },
      ],
    },
  },
  {
    // Движок — чистые функции: без сети, БД и AI.
    files: ['packages/engine/src/**/*.ts'],
    rules: {
      'no-restricted-globals': ['error', 'fetch', 'XMLHttpRequest', 'WebSocket'],
    },
  },
  {
    files: ['**/*.test.ts'],
    rules: { 'max-lines': 'off', '@typescript-eslint/no-non-null-assertion': 'off' },
  },
  {
    // Типы схемы генерирует Supabase: длина файла растёт с числом таблиц.
    files: ['packages/db/src/database.types.ts'],
    rules: { 'max-lines': 'off' },
  },
  prettier,
);
