// ─── Client AI bridge ─────────────────────────────────────────────────────────
// Every Groq and SerpAPI call now goes through the `ai-search` Supabase edge
// function. No API key is stored in the browser or in the build bundle.
// The answer arrives as a stream (server-sent events), so the text appears word
// by word and the caller can stop it with an AbortController.

import { supabase } from './supabase';
import type { ChatModeId, SearchSource } from '../types/chat';

const AI_FUNCTION = 'ai-search';
const TITLE_TIMEOUT_MS = 20_000;
const MAX_MEMORY_MESSAGES = 10; // Keep last 10 messages for context

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

// ─── Errors ───────────────────────────────────────────────────────────────────

export type AIErrorCode =
  | 'unauthorized'
  | 'rate_limited'
  | 'usage_check_failed'
  | 'config'
  | 'timeout'
  | 'network'
  | 'server';

export class AIError extends Error {
  code: AIErrorCode;
  status?: number;
  partial?: string;

  constructor(message: string, code: AIErrorCode, status?: number, partial?: string) {
    super(message);
    this.name = 'AIError';
    this.code = code;
    this.status = status;
    this.partial = partial;
  }
}

interface AIErrorPayload {
  error?: unknown;
  code?: unknown;
}

interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

interface StreamEvent {
  type?: unknown;
  text?: unknown;
  sources?: unknown;
  error?: unknown;
}

// ─── Conversation memory storage ──────────────────────────────────────────────
// The memory stays in the browser and is sent as `history` with each request.

interface ConversationMemory {
  conversationId: string;
  messages: ChatTurn[];
  lastUpdated: number;
}

const memoryStore = new Map<string, ConversationMemory>();

function getConversationMemory(conversationId: string): ConversationMemory {
  if (!memoryStore.has(conversationId)) {
    memoryStore.set(conversationId, {
      conversationId,
      messages: [],
      lastUpdated: Date.now(),
    });
  }
  return memoryStore.get(conversationId)!;
}

function addToMemory(conversationId: string, role: 'user' | 'assistant', content: string) {
  const memory = getConversationMemory(conversationId);
  memory.messages.push({ role, content });

  if (memory.messages.length > MAX_MEMORY_MESSAGES) {
    memory.messages = memory.messages.slice(-MAX_MEMORY_MESSAGES);
  }
  memory.lastUpdated = Date.now();
}

function getHistoryForRequest(conversationId: string): ChatTurn[] {
  const memory = getConversationMemory(conversationId);
  return memory.messages.slice(-MAX_MEMORY_MESSAGES);
}

// ─── Edge function errors ─────────────────────────────────────────────────────

async function toAIError(error: unknown): Promise<AIError> {
  const context = (error as { context?: Response }).context;
  const status = context?.status;

  let payload: AIErrorPayload | null = null;
  if (context && typeof context.json === 'function') {
    payload = await context.json().catch(() => null);
  }

  const message = typeof payload?.error === 'string' ? payload.error : null;
  const code = typeof payload?.code === 'string' ? payload.code : null;

  if (status === 401) {
    return new AIError(message ?? 'Your session has expired. Please sign in again.', 'unauthorized', status);
  }
  if (status === 403) {
    return new AIError(message ?? 'This site is not allowed to use the AI service.', 'config', status);
  }
  if (status === 429) {
    return new AIError(message ?? 'Daily limit reached. Please try again tomorrow.', 'rate_limited', status);
  }
  if (code === 'usage_check_failed' || status === 503) {
    return new AIError(message ?? 'The AI service is busy. Please try again in a moment.', 'usage_check_failed', status);
  }
  if (status === 500) {
    return new AIError(message ?? 'The AI service is not configured correctly. Please try again later.', 'config', status);
  }
  return new AIError(message ?? 'The AI service returned an error. Please try again.', 'server', status);
}

// ─── Title generation (small JSON call) ──────────────────────────────────────

async function invokeAI<T>(body: Record<string, unknown>, timeoutMs: number): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const { data, error } = await supabase.functions.invoke<T>(AI_FUNCTION, {
      body,
      signal: controller.signal,
    });

    if (error) throw await toAIError(error);
    if (!data) throw new AIError('The AI service returned an empty response.', 'server');

    return data;
  } catch (error) {
    if (error instanceof AIError) throw error;
    if (error instanceof Error && error.name === 'AbortError') {
      throw new AIError('The AI request timed out. Please try again.', 'timeout');
    }
    throw new AIError('Could not reach the AI service. Check your connection and try again.', 'network');
  } finally {
    clearTimeout(timeoutId);
  }
}

// ─── Smart fallback title (no API needed) ────────────────────────────────────
function generateFallbackTitle(message: string): string {
  const lower = message.toLowerCase().trim();

  if (/^(hi|hello|hey|yo|sup|hola|howdy|greetings)/i.test(lower)) {
    return 'General conversation';
  }

  if (/^(what|who|where|when|why|how)\s/i.test(lower)) {
    const topic = lower
      .replace(/^(what|who|where|when|why|how)\s+(is|are|was|were|do|does|did|can|could|would|should|will|shall|have|has|had)\s*/i, '')
      .replace(/\?+$/, '')
      .trim();
    if (topic.length > 3) {
      return topic.charAt(0).toUpperCase() + topic.slice(1, 45);
    }
  }

  if (/\b(code|function|bug|debug|error|implement|fix|write|create|build)\b/i.test(lower)) {
    const topic = lower.replace(/^(can you |please |help me |i need to |i want to )/i, '').trim();
    return 'Code: ' + topic.charAt(0).toUpperCase() + topic.slice(0, 35);
  }

  if (/\b(search|google|find|look up|research)\b/i.test(lower)) {
    const topic = lower.replace(/^(can you |please |search for |google |look up |find )/i, '').trim();
    return 'Research: ' + topic.charAt(0).toUpperCase() + topic.slice(0, 35);
  }

  if (/\b(i feel|feeling|sad|happy|stressed|anxious|worried|lonely|love|hate|angry)\b/i.test(lower)) {
    return 'Personal conversation';
  }

  const words = lower.split(' ').filter((word) => word.length > 1);
  if (words.length <= 4) {
    return message.charAt(0).toUpperCase() + message.slice(1, 45);
  }
  return words.slice(0, 5).map((word, index) => (index === 0 ? word.charAt(0).toUpperCase() + word.slice(1) : word)).join(' ');
}

// ─── Quick action prompts ─────────────────────────────────────────────────────
export function getQuickActionPrompt(action: string, selectedText?: string): string {
  const text = selectedText || '';

  switch (action) {
    case 'explain':
      return text ? `Explain this code in detail:\n\`\`\`\n${text}\n\`\`\`` : 'Explain how this works';
    case 'summarize':
      return text ? `Summarize this concisely:\n${text}` : 'Summarize the key points';
    case 'translate':
      return text ? `Translate this to English:\n${text}` : 'Translate this';
    case 'improve':
      return text ? `Improve this code and explain the changes:\n\`\`\`\n${text}\n\`\`\`` : 'How can this be improved?';
    case 'fix':
      return text ? `Find and fix bugs in this code:\n\`\`\`\n${text}\n\`\`\`` : 'Help me debug this';
    case 'convert':
      return text ? `Convert this to TypeScript:\n\`\`\`\n${text}\n\`\`\`` : 'Convert to TypeScript';
    case 'test':
      return text ? `Write unit tests for this:\n\`\`\`\n${text}\n\`\`\`` : 'Write tests for this';
    case 'optimize':
      return text ? `Optimize this code for better performance:\n\`\`\`\n${text}\n\`\`\`` : 'How can this be optimized?';
    case 'document':
      return text ? `Add comprehensive documentation:\n\`\`\`\n${text}\n\`\`\`` : 'Document this code';
    case 'explain-plain':
      return text ? `Explain this like I'm 5 years old:\n${text}` : 'Explain simply';
    case 'elaborate':
      return text ? `Elaborate on this in more detail:\n${text}` : 'Tell me more';
    case 'counter':
      return text ? `What are the counterarguments to:\n${text}` : 'What are the other perspectives?';
    case 'pros-cons':
      return text ? `Give me pros and cons of:\n${text}` : 'Give me pros and cons';
    case 'steps':
      return text ? `Break this down into clear steps:\n${text}` : 'Give me step-by-step instructions';
    default:
      return text || 'Help me with this';
  }
}

// ─── Streaming chat ───────────────────────────────────────────────────────────

export interface ChatStreamParams {
  query: string;
  personality: string;
  chatMode: ChatModeId | null;
  agentId: string | null;
  model: string;
  conversationId: string;
}

export interface ChatStreamHandlers {
  onDelta: (text: string) => void;
  onSources?: (sources: SearchSource[]) => void;
}

async function getAccessToken(): Promise<string> {
  const { data, error } = await supabase.auth.getSession();

  if (error) {
    throw new AIError('Could not read your session. Please sign in again.', 'unauthorized');
  }

  const token = data.session?.access_token;
  if (!token) {
    throw new AIError('Please sign in to use ITA AI.', 'unauthorized');
  }
  return token;
}

function parseSources(value: unknown): SearchSource[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((source): source is SearchSource =>
      !!source &&
      typeof source === 'object' &&
      typeof (source as SearchSource).link === 'string'
    )
    .map((source) => ({
      title: String(source.title ?? ''),
      link: source.link,
      snippet: String(source.snippet ?? ''),
    }));
}

/**
 * Sends one message to the edge function and calls `onDelta` for each token.
 * Throws `AIError` on a bad status or a stream error. When the caller aborts the
 * signal, the stream stops and the error is the original AbortError.
 */
export async function streamAIResponse(
  params: ChatStreamParams,
  handlers: ChatStreamHandlers,
  signal: AbortSignal,
): Promise<{ response: string; sources: SearchSource[] }> {
  const token = await getAccessToken();
  const history = getHistoryForRequest(params.conversationId);

  let response: Response;
  try {
    response = await fetch(`${SUPABASE_URL}/functions/v1/${AI_FUNCTION}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        query: params.query,
        personality: params.personality,
        chatMode: params.chatMode,
        agentId: params.agentId,
        model: params.model,
        history,
      }),
      signal,
    });
  } catch (error) {
    if (signal.aborted) throw error;
    throw new AIError('Could not reach the AI service. Check your connection and try again.', 'network');
  }

  if (!response.ok) {
    throw await toAIError({ context: response });
  }

  if (!response.body) {
    throw new AIError('The AI service returned no answer. Please try again.', 'server');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let answer = '';
  let sources: SearchSource[] = [];
  let streamError: string | null = null;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const events = buffer.split('\n\n');
      buffer = events.pop() ?? '';

      for (const event of events) {
        for (const line of event.split('\n')) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('data:')) continue;

          const raw = trimmed.slice(5).trim();
          if (!raw || raw === '[DONE]') continue;

          let parsed: StreamEvent;
          try {
            parsed = JSON.parse(raw) as StreamEvent;
          } catch {
            continue;
          }

          if (parsed.type === 'delta' && typeof parsed.text === 'string') {
            answer += parsed.text;
            handlers.onDelta(parsed.text);
          } else if (parsed.type === 'sources') {
            sources = parseSources(parsed.sources);
            handlers.onSources?.(sources);
          } else if (parsed.type === 'error') {
            streamError = typeof parsed.error === 'string' ? parsed.error : 'The AI stopped. Please try again.';
          }
        }
      }
    }
  } catch (error) {
    if (signal.aborted) throw error;
    throw new AIError(
      'The connection stopped. Please try again.',
      'network',
      undefined,
      answer || undefined,
    );
  } finally {
    reader.cancel().catch(() => undefined);
  }

  if (streamError) {
    throw new AIError(streamError, 'server', undefined, answer || undefined);
  }

  if (!answer.trim()) {
    throw new AIError('The AI service returned an empty answer. Please try again.', 'server');
  }

  addToMemory(params.conversationId, 'user', params.query);
  addToMemory(params.conversationId, 'assistant', answer);

  return { response: answer, sources };
}

// ─── Generate smart conversation title ────────────────────────────────────────
export async function generateSmartTitle(firstMessage: string): Promise<string> {
  const fallbackTitle = generateFallbackTitle(firstMessage);

  try {
    const data = await invokeAI<{ title?: string }>(
      { mode: 'title', query: firstMessage },
      TITLE_TIMEOUT_MS
    );

    const cleanTitle = typeof data.title === 'string' ? data.title.replace(/["'.]/g, '').trim() : '';
    if (cleanTitle.length > 3) {
      return cleanTitle.length > 50 ? `${cleanTitle.slice(0, 47)}...` : cleanTitle;
    }
  } catch (error) {
    console.warn(
      'Title generation failed, using fallback:',
      error instanceof Error ? error.message : String(error)
    );
  }

  return fallbackTitle;
}

// ─── Clear memory for a conversation ──────────────────────────────────────────
export function clearConversationMemory(conversationId: string) {
  memoryStore.delete(conversationId);
}

// ─── Get conversation summary ─────────────────────────────────────────────────
export function getConversationSummary(conversationId: string): string[] {
  const memory = getConversationMemory(conversationId);
  return memory.messages.map((message) => message.content);
}
