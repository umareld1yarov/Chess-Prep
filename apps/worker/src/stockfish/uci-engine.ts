import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { createInterface } from 'node:readline';
import type { MoveEval } from '@chess-prep/engine';

/** Сколько полуходов главной линии храним. */
const MAX_PV = 10;

/** Оценка позиции с точки зрения белых, лучший ход и главная линия (UCI). */
export interface EngineEval extends MoveEval {
  pv?: string[];
}

/**
 * Движок, говорящий по UCI через stdin/stdout: WASM-сборка Stockfish под Node
 * или нативный бинарник — достаточно поменять команду запуска.
 */
export class UciEngine {
  private waiters: { match: (line: string) => boolean; resolve: (line: string) => void }[] = [];
  private lastScore: { cp?: number; mate?: number; pv?: string[] } = {};

  private constructor(private readonly proc: ChildProcessWithoutNullStreams) {
    createInterface({ input: proc.stdout }).on('line', (line) => this.onLine(line));
    proc.on('exit', () => {
      for (const w of this.waiters) w.resolve('');
      this.waiters = [];
    });
  }

  static async start(command: string, args: readonly string[], hashMb = 32): Promise<UciEngine> {
    const engine = new UciEngine(spawn(command, [...args], { stdio: 'pipe' }));
    engine.send('uci');
    await engine.waitFor((l) => l === 'uciok');
    engine.send(`setoption name Hash value ${hashMb}`);
    await engine.ready();
    return engine;
  }

  /** Оценка позиции на глубине `depth`. */
  async evaluate(fen: string, depth: number): Promise<EngineEval> {
    this.lastScore = {};
    this.send(`position fen ${fen}`);
    this.send(`go depth ${depth}`);
    const line = await this.waitFor((l) => l.startsWith('bestmove'));
    if (!line) throw new Error('Движок завершился во время анализа');
    const best = line.split(' ')[1];
    // UCI даёт оценку для стороны, которая ходит; храним всегда для белых.
    const sign = fen.split(' ')[1] === 'b' ? -1 : 1;
    const { cp, mate, pv } = this.lastScore;
    const score = mate !== undefined ? { mate: sign * mate } : { cp: sign * (cp ?? 0) };
    return {
      ...score,
      ...(best && best !== '(none)' && { best }),
      ...(pv && pv.length > 0 && { pv: pv.slice(0, MAX_PV) }),
    };
  }

  /** Новая партия: движок забывает хеш прошлой. */
  async newGame(): Promise<void> {
    this.send('ucinewgame');
    await this.ready();
  }

  quit(): void {
    this.send('quit');
  }

  private async ready(): Promise<void> {
    this.send('isready');
    await this.waitFor((l) => l === 'readyok');
  }

  private send(command: string): void {
    this.proc.stdin.write(`${command}\n`);
  }

  private waitFor(match: (line: string) => boolean): Promise<string> {
    return new Promise((resolve) => this.waiters.push({ match, resolve }));
  }

  private onLine(line: string): void {
    if (line.startsWith('info') && line.includes(' score ')) {
      const m = / score (cp|mate) (-?\d+)/.exec(line);
      // Строки с bound — промежуточные оценки «не меньше / не больше»; пропускаем.
      if (m && !/ (upper|lower)bound/.test(line)) {
        const pv = / pv (.+)$/.exec(line)?.[1]?.split(' ');
        const score = m[1] === 'mate' ? { mate: Number(m[2]) } : { cp: Number(m[2]) };
        this.lastScore = { ...score, ...(pv && { pv }) };
      }
    }
    const index = this.waiters.findIndex((w) => w.match(line));
    if (index === -1) return;
    const [waiter] = this.waiters.splice(index, 1);
    waiter?.resolve(line);
  }
}
