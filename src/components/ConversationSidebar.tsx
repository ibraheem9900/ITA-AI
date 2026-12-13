import { useMemo, useState } from 'react';
import { Plus, Search, Sparkles, X } from 'lucide-react';
import type { Conversation, ConversationGroup } from '../types/chat';
import ChatHistoryItem from './ChatHistoryItem';

interface ConversationSidebarProps {
  conversations: Conversation[];
  currentConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onNewChat: () => void;
  onDeleteConversation?: (id: string) => void;
  isOpen: boolean;
  onClose: () => void;
  onOpenAgents?: () => void;
}

// ─── Time grouping: Today / Yesterday / Previous 7 days / Older ───────────────

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function groupConversationsByTime(conversations: Conversation[]): ConversationGroup[] {
  const today = startOfDay(new Date());
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const sevenDaysAgo = new Date(today);
  sevenDaysAgo.setDate(today.getDate() - 7);

  const groups: ConversationGroup[] = [
    { label: 'Today', conversations: [] },
    { label: 'Yesterday', conversations: [] },
    { label: 'Previous 7 days', conversations: [] },
    { label: 'Older', conversations: [] },
  ];

  conversations.forEach((conversation) => {
    const date = new Date(conversation.updated_at || conversation.created_at);
    if (date >= today) groups[0].conversations.push(conversation);
    else if (date >= yesterday) groups[1].conversations.push(conversation);
    else if (date >= sevenDaysAgo) groups[2].conversations.push(conversation);
    else groups[3].conversations.push(conversation);
  });

  return groups.filter((group) => group.conversations.length > 0);
}

// ─── Main component ──────────────────────────────────────────────────────────

export default function ConversationSidebar({
  conversations,
  currentConversationId,
  onSelectConversation,
  onNewChat,
  onDeleteConversation,
  isOpen,
  onClose,
  onOpenAgents,
}: ConversationSidebarProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return conversations;
    return conversations.filter((conversation) => conversation.title.toLowerCase().includes(term));
  }, [conversations, query]);

  const groups = useMemo(() => groupConversationsByTime(filtered), [filtered]);

  const handleNewChat = () => {
    onNewChat();
    onClose();
  };

  const handleSelect = (id: string) => {
    onSelectConversation(id);
    onClose();
  };

  const content = (
    <div className="themed flex h-full flex-col bg-sidebar/85 backdrop-blur-xl">
      <div className="flex-shrink-0 space-y-3 p-3">
        {/* New Chat with gradient outline */}
        <div className="rounded-xl bg-[linear-gradient(100deg,rgb(var(--accent)),rgb(var(--accent-2)))] p-px">
          <button
            type="button"
            onClick={handleNewChat}
            className="new-chat-btn flex w-full items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium active:scale-[0.99]"
          >
            <Plus className="h-[18px] w-[18px]" strokeWidth={2} />
            New Chat
          </button>
        </div>

        {/* Search */}
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted"
            strokeWidth={1.75}
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search"
            aria-label="Search chats"
            className="themed h-11 w-full rounded-xl border border-subtle/25 bg-surface/60 pl-10 pr-3 text-sm text-primary placeholder:text-muted transition-colors focus:border-accent/50 focus:outline-none"
          />
        </div>
      </div>

      {/* History */}
      <div className="themed-scroll flex-1 px-2 pb-3">
        {groups.length === 0 ? (
          <p className="px-2 py-8 text-center text-sm text-muted">
            {conversations.length === 0 ? 'No conversations yet' : 'No chats match your search'}
          </p>
        ) : (
          <div className="space-y-4">
            {groups.map((group) => (
              <div key={group.label}>
                <p className="px-3 pb-1.5 pt-1 text-[11px] font-medium uppercase tracking-wide text-muted">
                  {group.label}
                </p>
                <div className="space-y-0.5">
                  {group.conversations.map((conversation) => (
                    <ChatHistoryItem
                      key={conversation.id}
                      conversation={conversation}
                      isActive={currentConversationId === conversation.id}
                      onSelect={handleSelect}
                      onDelete={onDeleteConversation}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {onOpenAgents && (
        <div className="flex-shrink-0 border-t border-subtle/20 p-3">
          <button
            type="button"
            onClick={onOpenAgents}
            className="themed flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-secondary transition-colors hover:bg-surface-hover/70 hover:text-primary"
          >
            <Sparkles className="h-[18px] w-[18px] text-accent" strokeWidth={1.75} />
            Agents
          </button>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="sidebar-panel hidden h-full w-72 flex-shrink-0 border-r border-subtle/20 lg:block">
        {content}
      </aside>

      {/* Mobile drawer */}
      {isOpen && (
        <div className="lg:hidden">
          <div
            className="fixed inset-0 z-40 animate-fade-in bg-slate-950/50 backdrop-blur-sm"
            onClick={onClose}
          />
          <div className="fixed inset-y-0 left-0 z-50 w-72 animate-slide-in-left shadow-soft">
            {content}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close chat history"
              className="themed absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-hover hover:text-primary"
            >
              <X className="h-5 w-5" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
