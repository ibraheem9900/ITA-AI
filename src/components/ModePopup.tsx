import { useEffect, useRef, useState } from 'react';
import { Code2, FileText, PenLine, Search, type LucideIcon } from 'lucide-react';

export type { ChatModeId } from '../types/chat';
import type { ChatModeId } from '../types/chat';

export interface ChatMode {
  id: ChatModeId;
  label: string;
  icon: LucideIcon;
}

export const CHAT_MODES: ChatMode[] = [
  { id: 'code', label: 'Code', icon: Code2 },
  { id: 'research', label: 'Research', icon: Search },
  { id: 'writing', label: 'Writing', icon: PenLine },
  { id: 'data', label: 'Data & Docs', icon: FileText },
];

interface ModePopupProps {
  open: boolean;
  selected: ChatModeId | null;
  onSelect: (mode: ChatMode) => void;
  onClose: () => void;
}

export default function ModePopup({ open, selected, onSelect, onClose }: ModePopupProps) {
  const initialIndex = Math.max(
    0,
    CHAT_MODES.findIndex((mode) => mode.id === selected),
  );
  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    if (open) setActiveIndex(initialIndex);
  }, [open, initialIndex]);

  useEffect(() => {
    if (!open) return;
    itemRefs.current[activeIndex]?.focus();
  }, [open, activeIndex]);

  if (!open) return null;

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((index) => (index + 1) % CHAT_MODES.length);
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((index) => (index - 1 + CHAT_MODES.length) % CHAT_MODES.length);
    }
  };

  return (
    <div
      role="menu"
      aria-label="Chat mode"
      onKeyDown={handleKeyDown}
      className="themed relative w-60 animate-scale-in rounded-2xl border border-subtle/25 bg-surface/95 p-1.5 shadow-soft backdrop-blur-xl"
    >
      <span className="absolute -bottom-[6px] right-8 h-3 w-3 rotate-45 rounded-[2px] border-b border-r border-subtle/25 bg-surface" />

      {CHAT_MODES.map((mode, index) => {
        const Icon = mode.icon;
        const isSelected = mode.id === selected;
        return (
          <button
            key={mode.id}
            ref={(element) => {
              itemRefs.current[index] = element;
            }}
            type="button"
            role="menuitemradio"
            aria-checked={isSelected}
            onClick={() => onSelect(mode)}
            onMouseEnter={() => setActiveIndex(index)}
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
              isSelected
                ? 'bg-active text-primary'
                : 'text-secondary hover:bg-surface-hover/90 hover:text-primary'
            }`}
          >
            <Icon className="h-[18px] w-[18px] text-accent" strokeWidth={1.75} />
            {mode.label}
          </button>
        );
      })}
    </div>
  );
}
