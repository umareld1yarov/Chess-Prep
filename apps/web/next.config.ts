import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Внутренние пакеты монорепозитория публикуются исходниками на TypeScript.
  transpilePackages: ['@chess-prep/engine', '@chess-prep/game-sources', '@chess-prep/db'],
};

export default nextConfig;
