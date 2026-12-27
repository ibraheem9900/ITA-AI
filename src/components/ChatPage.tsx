import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Minimize2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
  DEFAULT_MODEL_ID,
  MODEL_VERSIONS,
  type Conversation,
  type Message,
  type AIAgent,
  type UserSettings,
  type ChatModeId,
} from '../types/chat';
import ConversationSidebar from './ConversationSidebar';
import AgentsPanel from './AgentsPanel';
import ChatMessage from './ChatMessage';
import ChatInput from './ChatInput';
import LoadingMessage from './LoadingMessage';
import Header from './Header';
import HeroOrb from './HeroOrb';
import SuggestionChips from './SuggestionChips';
import SettingsDialog from './SettingsDialog';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../theme/useTheme';
import {
  AIError,
  streamAIResponse,
  generateSmartTitle,
  getQuickActionPrompt,
  clearConversationMemory,
} from '../lib/clientAI';
import { useToast } from './ToastProvider';

export default function ChatPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toggleTheme } = useTheme();
  const { showToast } = useToast();

  // ─── Core state ─────────────────────────────────────────────────────────────
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [streaming, setStreaming] = useState(false);

  // ─── Settings state ────────────────────────────────────────────────────────
  const [selectedModel, setSelectedModel] = useState(DEFAULT_MODEL_ID);
  const [focusMode, setFocusMode] = useState(false);
  const [userName, setUserName] = useState('');
  const [personality, setPersonality] = useState('general');

  // ─── Agent + mode state ────────────────────────────────────────────────────
  const [activeAgent, setActiveAgent] = useState<AIAgent | null>(null);

  // ─── Panel state ───────────────────────────────────────────────────────────
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [agentsPanelOpen, setAgentsPanelOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  // ─── Data state ────────────────────────────────────────────────────────────
  const [agents, setAgents] = useState<AIAgent[]>([]);
  const [userSettings, setUserSettings] = useState<UserSettings | null>(null);

  // ─── Refs ──────────────────────────────────────────────────────────────────
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const modeRef = useRef<ChatModeId | null>(null);

  // ─── Initial load ──────────────────────────────────────────────────────────
  useEffect(() => {
    setUserName(localStorage.getItem('userName') ?? '');
    setPersonality(localStorage.getItem('aiPersonality') ?? 'general');
  }, []);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 1024);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  // ─── Data fetching ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (!user) return;
    loadConversations();
    loadAgents();
    loadUserSettings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const loadConversations = async () => {
    const { data, error } = await supabase
      .from('conversations')
      .select('*')
      .order('updated_at', { ascending: false });

    if (error) {
      showToast('Could not load your chats. Please refresh the page.', 'error');
      return;
    }
    if (data) setConversations(data);
  };

  const loadMessages = async (conversationId: string) => {
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });

    if (error) {
      showToast('Could not load this conversation. Please try again.', 'error');
      return;
    }
    if (data) setMessages(data);
  };

  const loadAgents = async () => {
    const { data, error } = await supabase
      .from('ai_agents')
      .select('*')
      .order('created_at', { ascending: true });

    if (error) {
      showToast('Could not load the agents.', 'error');
      return;
    }
    if (data) setAgents(data);
  };

  const loadUserSettings = async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from('user_settings')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (error?.code === 'PGRST116') {
      await createUserSettings();
      return;
    }

    if (error) {
      showToast('Could not load your settings.', 'error');
      return;
    }

    if (data) {
      setUserSettings(data);
      setSelectedModel(
        MODEL_VERSIONS.some((model) => model.id === data.selected_model) ? data.selected_model : DEFAULT_MODEL_ID,
      );
      setFocusMode(data.focus_mode);
    }
  };

  const createUserSettings = async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from('user_settings')
      .insert({
        user_id: user.id,
        selected_model: selectedModel,
        focus_mode: focusMode,
      })
      .select()
      .single();

    if (error) {
      showToast('Could not save your settings.', 'error');
      return;
    }

    if (data) setUserSettings(data);
  };

  const updateUserSettings = async (updates: Partial<UserSettings>) => {
    if (!user || !userSettings) return;

    const { error } = await supabase.from('user_settings').update(updates).eq('user_id', user.id);

    if (error) {
      showToast('Could not save your settings. Please try again.', 'error');
      return;
    }

    setUserSettings({ ...userSettings, ...updates });
  };

  // ─── Display helpers ───────────────────────────────────────────────────────
  const getDisplayName = () => {
    if (userName) return userName;
    if (user?.email) {
      const base = user.email.split('@')[0];
      return base.charAt(0).toUpperCase() + base.slice(1);
    }
    return 'User';
  };

  const getUserAvatar = (): string | null => {
    const url = user?.user_metadata?.avatar_url;
    return typeof url === 'string' && url.length > 0 ? url : null;
  };

  // ─── Conversation management ───────────────────────────────────────────────
  const createConversation = async (firstMessage: string, mode: ChatModeId | null): Promise<string> => {
    const title = await generateSmartTitle(firstMessage);

    const { data, error } = await supabase
      .from('conversations')
      .insert({
        user_id: user!.id,
        title,
        mode,
        agent_id: activeAgent?.id ?? null,
      })
      .select()
      .single();

    if (error || !data) {
      throw new Error(error?.message ?? 'Failed to create conversation');
    }
    setConversations((previous) => [data, ...previous]);
    setCurrentConversationId(data.id);
    return data.id;
  };

  const deleteConversation = async (id: string) => {
    if (!confirm('Are you sure you want to delete this conversation?')) return;

    const { error: messagesError } = await supabase.from('messages').delete().eq('conversation_id', id);
    if (messagesError) {
      showToast('Could not delete the messages. Please try again.', 'error');
      return;
    }

    const { error: conversationError } = await supabase.from('conversations').delete().eq('id', id);
    if (conversationError) {
      showToast('Could not delete the conversation. Please try again.', 'error');
      return;
    }

    clearConversationMemory(id);
    setConversations((previous) => previous.filter((conversation) => conversation.id !== id));

    if (currentConversationId === id) {
      setCurrentConversationId(null);
      setMessages([]);
    }
  };

  const startNewChat = useCallback(() => {
    setCurrentConversationId(null);
    setMessages([]);
  }, []);

  const openConversation = (id: string) => {
    setCurrentConversationId(id);
    setMessages([]);
    loadMessages(id);

    const conversation = conversations.find((item) => item.id === id);
    const agent = conversation?.agent_id ? agents.find((item) => item.id === conversation.agent_id) : null;
    setActiveAgent(agent ?? null);
  };

  // ─── Message handling ──────────────────────────────────────────────────────
  const insertMessage = async (row: {
    conversation_id: string;
    role: 'user' | 'assistant';
    content: string;
    sources?: Message['sources'];
  }): Promise<boolean> => {
    const { error } = await supabase.from('messages').insert(row);

    if (error) {
      console.error('Failed to save message:', error.message);
      showToast('This message was not saved. It may be missing after a refresh.', 'error');
      return false;
    }
    return true;
  };

  const touchConversation = async (conversationId: string) => {
    const { error } = await supabase
      .from('conversations')
      .update({ updated_at: new Date().toISOString() })
      .eq('id', conversationId);

    if (error) {
      console.error('Failed to update conversation:', error.message);
      showToast('Could not update the chat time.', 'error');
    }
  };

  const handleStop = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const handleSendMessage = async (content: string, mode: ChatModeId | null = modeRef.current) => {
    if (loading) return;

    modeRef.current = mode;
    setLoading(true);

    const controller = new AbortController();
    abortRef.current = controller;

    let conversationId = currentConversationId;
    const answer: { id: string | null } = { id: null };
    let streamed = '';

    try {
      if (!conversationId) conversationId = await createConversation(content, mode);
      const activeConversationId = conversationId;

      // Show the user message at once.
      setMessages((previous) => [
        ...previous,
        {
          id: crypto.randomUUID(),
          conversation_id: activeConversationId,
          role: 'user',
          content,
          created_at: new Date().toISOString(),
        },
      ]);

      // Save it before we wait for the AI reply.
      const saved = await insertMessage({ conversation_id: activeConversationId, role: 'user', content });
      if (!saved) return;

      setStreaming(true);

      const result = await streamAIResponse(
        {
          query: content,
          personality,
          chatMode: mode,
          agentId: activeAgent?.id ?? null,
          model: selectedModel,
          conversationId: activeConversationId,
        },
        {
          onDelta: (text) => {
            streamed += text;

            if (!answer.id) {
              const id = crypto.randomUUID();
              answer.id = id;
              setMessages((previous) => [
                ...previous,
                {
                  id,
                  conversation_id: activeConversationId,
                  role: 'assistant',
                  content: text,
                  created_at: new Date().toISOString(),
                },
              ]);
              return;
            }

            const id = answer.id;
            setMessages((previous) =>
              previous.map((message) =>
                message.id === id ? { ...message, content: message.content + text } : message,
              ),
            );
          },
        },
        controller.signal,
      );

      const finalContent = result.response || streamed;

      if (answer.id) {
        const id = answer.id;
        setMessages((previous) =>
          previous.map((message) =>
            message.id === id ? { ...message, content: finalContent, sources: result.sources } : message,
          ),
        );
      } else {
        const id = crypto.randomUUID();
        answer.id = id;
        setMessages((previous) => [
          ...previous,
          {
            id,
            conversation_id: activeConversationId,
            role: 'assistant',
            content: finalContent,
            sources: result.sources,
            created_at: new Date().toISOString(),
          },
        ]);
      }

      await insertMessage({
        conversation_id: activeConversationId,
        role: 'assistant',
        content: finalContent,
        sources: result.sources,
      });
      await touchConversation(activeConversationId);
      await loadConversations();
    } catch (error) {
      // ── The user pressed stop ──
      if (controller.signal.aborted) {
        if (answer.id && streamed.trim() && conversationId) {
          const id = answer.id;
          const partial = streamed;
          const activeConversationId = conversationId;

          setMessages((previous) =>
            previous.map((message) => (message.id === id ? { ...message, content: partial } : message)),
          );
          await insertMessage({ conversation_id: activeConversationId, role: 'assistant', content: partial });
          await touchConversation(activeConversationId);
        }
        return;
      }

      const partial = error instanceof AIError ? error.partial : undefined;
      const message = error instanceof Error ? error.message : String(error);

      // A stream error after some text: keep what arrived.
      if (partial && answer.id && conversationId) {
        const id = answer.id;
        const activeConversationId = conversationId;

        setMessages((previous) =>
          previous.map((item) => (item.id === id ? { ...item, content: partial } : item)),
        );
        await insertMessage({ conversation_id: activeConversationId, role: 'assistant', content: partial });
        showToast(message, 'error');
        return;
      }

      if (answer.id) {
        const id = answer.id;
        setMessages((previous) => previous.filter((item) => item.id !== id));
      }

      const errorMessage = error instanceof AIError ? error.message : `Something went wrong: ${message}`;

      console.error('Error sending message:', message);
      showToast(errorMessage, 'error');

      // Only show the error bubble when a real conversation id exists.
      if (conversationId) {
        const activeConversationId = conversationId;
        setMessages((previous) => [
          ...previous,
          {
            id: crypto.randomUUID(),
            conversation_id: activeConversationId,
            role: 'assistant',
            content: errorMessage,
            created_at: new Date().toISOString(),
          },
        ]);
      }
    } finally {
      abortRef.current = null;
      setStreaming(false);
      setLoading(false);
    }
  };

  const handleAction = useCallback(
    (action: string) => {
      const lastAiMessage = [...messages].reverse().find((message) => message.role === 'assistant');
      if (lastAiMessage) {
        const prompt = getQuickActionPrompt(action, lastAiMessage.content);
        handleSendMessage(prompt, modeRef.current);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [messages],
  );

  // ─── Settings handlers ─────────────────────────────────────────────────────
  const handleModelChange = async (modelId: string) => {
    setSelectedModel(modelId);
    localStorage.setItem('selectedModel', modelId);
    await updateUserSettings({ selected_model: modelId });
  };

  const toggleFocusMode = async () => {
    const nextValue = !focusMode;
    setFocusMode(nextValue);
    localStorage.setItem('focusMode', String(nextValue));
    await updateUserSettings({ focus_mode: nextValue });
  };

  // ─── Agent handlers ────────────────────────────────────────────────────────
  const handleAgentSelect = async (agent: AIAgent) => {
    setAgentsPanelOpen(false);
    setActiveAgent(agent);

    if (!currentConversationId) return;

    const { error } = await supabase
      .from('conversations')
      .update({ agent_id: agent.id })
      .eq('id', currentConversationId);

    if (error) {
      showToast('Could not save the agent to this chat.', 'error');
      return;
    }

    setConversations((previous) =>
      previous.map((conversation) =>
        conversation.id === currentConversationId ? { ...conversation, agent_id: agent.id } : conversation,
      ),
    );
  };

  const handleClearAgent = async () => {
    setActiveAgent(null);

    if (!currentConversationId) return;

    const { error } = await supabase
      .from('conversations')
      .update({ agent_id: null })
      .eq('id', currentConversationId);

    if (error) {
      showToast('Could not remove the agent from this chat.', 'error');
      return;
    }

    setConversations((previous) =>
      previous.map((conversation) =>
        conversation.id === currentConversationId ? { ...conversation, agent_id: null } : conversation,
      ),
    );
  };

  // ─── Keyboard shortcuts ────────────────────────────────────────────────────
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'n') {
        event.preventDefault();
        startNewChat();
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'd') {
        event.preventDefault();
        toggleTheme();
      }
      if (event.key === 'Escape') {
        setSidebarOpen(false);
        setAgentsPanelOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [startNewChat, toggleTheme]);

  const hideChrome = focusMode && isMobile;

  return (
    <div
      className={`relative flex h-[100dvh] w-full overflow-hidden overflow-x-hidden bg-app text-primary ${
        focusMode ? 'focus-mode-active' : ''
      }`}
    >
      {/* Background: dotted grid, radial glow and (light mode) wave lines */}
      <div className="pointer-events-none absolute inset-0 holo-dots" />
      <div className="pointer-events-none absolute inset-0 hero-glow" />
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full text-accent opacity-[0.14] dark:opacity-0"
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M-40 640 C 240 470, 520 780, 840 560 S 1280 380, 1500 520"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.1"
        />
        <path
          d="M-60 730 C 300 560, 580 850, 920 640 S 1320 470, 1520 610"
          fill="none"
          stroke="currentColor"
          strokeWidth="0.8"
          opacity="0.6"
        />
      </svg>

      {/* Left sidebar */}
      {!hideChrome && (
        <ConversationSidebar
          conversations={conversations}
          currentConversationId={currentConversationId}
          onSelectConversation={openConversation}
          onNewChat={startNewChat}
          onDeleteConversation={deleteConversation}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          onOpenAgents={() => setAgentsPanelOpen(true)}
        />
      )}

      {/* Main area */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        {!hideChrome && (
          <Header
            userName={getDisplayName()}
            userAvatar={getUserAvatar()}
            selectedModel={selectedModel}
            onModelChange={handleModelChange}
            focusMode={focusMode}
            onToggleFocus={toggleFocusMode}
            onOpenSidebar={() => setSidebarOpen(true)}
            onOpenProfile={() => navigate('/account')}
            onOpenSettings={() => setSettingsOpen(true)}
            onOpenSubscription={() => navigate('/account')}
            showMenuButton={isMobile}
          />
        )}

        {hideChrome && (
          <button
            type="button"
            onClick={toggleFocusMode}
            aria-label="Exit focus mode"
            className="themed fixed right-3 top-3 z-40 flex h-10 w-10 items-center justify-center rounded-full border border-subtle/25 bg-surface/90 text-secondary shadow-soft backdrop-blur-xl transition-colors hover:text-primary"
          >
            <Minimize2 className="h-4 w-4" strokeWidth={1.75} />
          </button>
        )}

        {messages.length === 0 && !loading ? (
          <div className="themed-scroll min-h-0 flex-1">
            <div className="flex min-h-full w-full flex-col items-center justify-center px-4 py-6 sm:py-10">
              <HeroOrb className="mb-6 sm:mb-8" />

              <h1 className="w-full text-center text-3xl font-bold leading-tight tracking-tight text-primary sm:text-4xl md:text-[44px] lg:text-5xl">
                Hi there,{' '}
                <span className="bg-[linear-gradient(95deg,#4F7BFF_0%,#5B7CFF_45%,#7C6CFF_100%)] bg-clip-text text-transparent">
                  {getDisplayName()}
                </span>
              </h1>

              <p className="mt-3 w-full text-center text-base text-secondary sm:text-lg">
                How can I assist you today?
              </p>

              <div className="mt-7 flex w-full justify-center sm:mt-9">
                <SuggestionChips onSelect={handleSendMessage} disabled={loading} />
              </div>
            </div>
          </div>
        ) : (
          <div ref={chatContainerRef} className="themed-scroll min-h-0 flex-1">
            <div className="flex flex-col gap-1 py-4">
              {messages.map((message) => (
                <ChatMessage key={message.id} message={message} onAction={handleAction} />
              ))}
              {loading && !streaming && <LoadingMessage />}
              <div ref={messagesEndRef} className="h-4" />
            </div>
          </div>
        )}

        <ChatInput
          onSend={handleSendMessage}
          onStop={handleStop}
          streaming={streaming}
          disabled={loading && !streaming}
          activeAgent={activeAgent}
          onClearAgent={handleClearAgent}
        />
      </div>

      {/* Agents drawer (kept from the previous design) */}
      <AgentsPanel
        agents={agents}
        onAgentSelect={handleAgentSelect}
        isOpen={agentsPanelOpen}
        onClose={() => setAgentsPanelOpen(false)}
      />

      <SettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}
