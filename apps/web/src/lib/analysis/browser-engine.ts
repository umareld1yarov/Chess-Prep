import { parseInfo, type EngineLine } from './uci-info';

/** Stockfish 19 lite (однопоточный WASM, GPL-3.0) из public/stockfish — работает у пользователя. */
const ENGINE_URL = '/stockfish/stockfish-19-lite-single.js';
/** Сколько лучших линий показываем. */
export const MULTI_PV = 2;
/** Глубина бесконечного анализа: дальше движок останавливается сам, чтобы не греть телефон. */
const MAX_DEPTH = 20;

interface Search {
  fen: string;
  onUpdate: (lines: EngineLine[]) => void;
  lines: Map<number, EngineLine>;
}

/**
 * Один Web Worker со Stockfish на всю страницу. Новая позиция прерывает старый анализ:
 * сначала `stop`, затем после `bestmove` запускается последняя запрошенная позиция.
 */
class BrowserEngine {
  private readonly worker: Worker;
  private ready = false;
  private outbox: string[] = [];
  private current: Search | null = null;
  private pending: Search | null = null;
  private stopping = false;

  constructor() {
    this.worker = new Worker(ENGINE_URL);
    this.worker.onmessage = (e: MessageEvent) => {
      if (typeof e.data === 'string') this.onLine(e.data);
    };
    this.worker.postMessage('uci');
  }

  /** Анализ позиции; линии приходят по мере углубления. Возвращает отмену. */
  analyze(fen: string, onUpdate: (lines: EngineLine[]) => void): () => void {
    const search: Search = { fen, onUpdate, lines: new Map() };
    if (this.current) {
      this.pending = search;
      this.stop();
    } else {
      this.start(search);
    }
    return () => {
      if (this.pending === search) this.pending = null;
      if (this.current === search) this.stop();
    };
  }

  private start(search: Search): void {
    this.current = search;
    this.send(`position fen ${search.fen}`);
    this.send(`go depth ${MAX_DEPTH}`);
  }

  private stop(): void {
    if (this.stopping) return;
    this.stopping = true;
    this.send('stop');
  }

  private send(command: string): void {
    if (this.ready) this.worker.postMessage(command);
    else this.outbox.push(command);
  }

  private onLine(line: string): void {
    if (line === 'uciok') {
      this.worker.postMessage(`setoption name MultiPV value ${MULTI_PV}`);
      this.ready = true;
      for (const command of this.outbox) this.worker.postMessage(command);
      this.outbox = [];
      return;
    }
    if (line.startsWith('bestmove')) {
      this.current = null;
      this.stopping = false;
      const next = this.pending;
      this.pending = null;
      if (next) this.start(next);
      return;
    }
    const search = this.current;
    if (!search || this.stopping) return;
    const info = parseInfo(line, search.fen);
    if (!info) return;
    search.lines.set(info.multipv, info);
    search.onUpdate([...search.lines.values()].sort((a, b) => a.multipv - b.multipv));
  }
}

let engine: BrowserEngine | null = null;

/** Общий движок страницы; создаётся при первом обращении (только в браузере). */
export function browserEngine(): BrowserEngine {
  engine ??= new BrowserEngine();
  return engine;
}
