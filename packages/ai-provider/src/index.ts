/**
 * Единый маленький интерфейс AI-провайдера.
 * AI получает только факты от движка и объясняет их; реализации (Claude, OpenAI, локальная модель)
 * появятся, когда понадобится первый AI-слой отчёта.
 */
export interface AiMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface AiCompletionRequest {
  messages: AiMessage[];
  maxTokens?: number;
}

export interface AiProvider {
  readonly name: string;
  complete(request: AiCompletionRequest): Promise<string>;
}
