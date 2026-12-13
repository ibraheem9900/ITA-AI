import { useEffect, useRef, useState } from 'react';
import { FileText, MessageSquare, MoreHorizontal, Trash2 } from 'lucide-react';
import type { Conversation } from '../types/chat';

interface ChatHistoryItemProps {
  conversation: Conversation;
  isActive: boolean;
  onSelect: (id: string) => void;
  onDelete?: (id: string) => void;
}

export default function ChatHistoryItem({ conversation, isActive, onSelect, onDelete }: ChatHistoryItemProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const Icon = /^(code|research|data|search)\b/i.test(conversation.title) ? FileText : MessageSquare;

  useEffect(() => {
    if (!menuOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  const showActions = isActive || menuOpen;

  return (
    <div ref={containerRef} className="group relative">
      <button
        type="button"
        onClick={() => onSelect(conversation.id)}
        aria-current={isActive ? 'page' : undefined}
        className={`themed relative flex w-full items-center gap-2.5 rounded-xl py-2.5 pl-4 pr-9 text-left text-sm transition-colors ${
          isActive
            ? 'bg-active text-primary'
            : 'text-secondary hover:bg-surface-hover/70 hover:text-primary'
        }`}
      >
        {/* 3px accent bar on the active item */}
        <span
          className={`absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-full bg-accent transition-opacity ${
            isActive ? 'opacity-100' : 'opacity-0'
          }`}
        />
        <Icon
          className={`h-[18px] w-[18px] flex-shrink-0 ${isActive ? 'text-accent' : 'text-muted'}`}
          strokeWidth={1.75}
        />
        <span className="truncate">{conversation.title}</span>
      </button>

      {onDelete && (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            setMenuOpen((open) => !open);
          }}
          aria-label={`More options for ${conversation.title}`}
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          className={`themed absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted transition-all hover:bg-surface-hover hover:text-primary focus-visible:opacity-100 ${
            showActions ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
          }`}
        >
          <MoreHorizontal className="h-[18px] w-[18px]" strokeWidth={1.75} />
        </button>
      )}

      {menuOpen && onDelete && (
        <div
          role="menu"
          className="themed absolute right-1 top-full z-30 mt-1 w-40 animate-scale-in rounded-xl border border-subtle/25 bg-surface/95 p-1 shadow-soft backdrop-blur-xl"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setMenuOpen(false);
              onDelete(conversation.id);
            }}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-red-500 transition-colors hover:bg-red-500/10"
          >
            <Trash2 className="h-4 w-4" strokeWidth={1.75} />
            Delete
          </button>
        </div>
      )}
    </div>
  );
}
