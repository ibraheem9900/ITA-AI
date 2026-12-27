// ─── Conversation & Message Types ─────────────────────────────────────────────

export interface Conversation {
  id: string;
  user_id: string;
  title: string;
  mode?: ChatModeId | null;
  agent_id?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: SearchSource[];
  created_at: string;
}

export interface SearchSource {
  title: string;
  link: string;
  snippet: string;
}

// ─── Chat mode ────────────────────────────────────────────────────────────────
// The behaviour and prompts of each mode live in
// `supabase/functions/ai-search/modes.ts`.

export type ChatModeId = 'code' | 'research' | 'writing' | 'data';

// ─── AI Agent Types ───────────────────────────────────────────────────────────

export interface AIAgent {
  id: string;
  name: string;
  description: string;
  icon: string; // Lucide icon name (e.g., 'Code', 'Search', 'Pen', 'FileText')
  color: string;
  system_prompt: string;
  status: 'active' | 'inactive' | 'coming_soon';
  created_at: string;
}

// ─── AI Tool Types ────────────────────────────────────────────────────────────

export interface AITool {
  id: string;
  name: string;
  description: string;
  icon: string; // Lucide icon name
  category: 'productivity' | 'creative' | 'analysis';
  is_enabled: boolean;
  created_at: string;
}

// ─── User Settings Types ──────────────────────────────────────────────────────

export interface UserSettings {
  id: string;
  user_id: string;
  selected_model: string;
  focus_mode: boolean;
  created_at: string;
  updated_at: string;
}

// ─── Conversation Grouping ────────────────────────────────────────────────────

export interface ConversationGroup {
  label: string;
  conversations: Conversation[];
}

// ─── Model Version Types ──────────────────────────────────────────────────────
// These are the two real Groq models the edge function accepts.

export interface ModelVersion {
  id: string;
  name: string;
  description: string;
  is_current?: boolean;
}

export const DEFAULT_MODEL_ID = 'openai/gpt-oss-20b';

export const MODEL_VERSIONS: ModelVersion[] = [
  {
    id: 'openai/gpt-oss-20b',
    name: 'Fast',
    description: 'GPT-OSS 20B · quick answers',
    is_current: true,
  },
  {
    id: 'openai/gpt-oss-120b',
    name: 'Pro',
    description: 'GPT-OSS 120B · deeper answers',
  },
];

// ─── Quick Action Types ───────────────────────────────────────────────────────

export interface QuickAction {
  id: string;
  label: string;
  icon: string; // Lucide icon name
  action: string;
}

export const MESSAGE_ACTIONS: QuickAction[] = [
  { id: 'explain', label: 'Explain', icon: 'Lightbulb', action: 'explain' },
  { id: 'elaborate', label: 'Elaborate', icon: 'Search', action: 'elaborate' },
  { id: 'rewrite-concise', label: 'Rewrite (Concise)', icon: 'Pencil', action: 'rewrite-concise' },
  { id: 'rewrite-detailed', label: 'Rewrite (Detailed)', icon: 'FileText', action: 'rewrite-detailed' },
  { id: 'summarize', label: 'Summarize', icon: 'ListOrdered', action: 'summarize' },
  { id: 'generate-code', label: 'Generate Code', icon: 'Code', action: 'generate-code' },
];
