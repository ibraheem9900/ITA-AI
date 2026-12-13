import { useEffect, useRef, useState } from 'react';
import { ChevronDown, CreditCard, Settings, User } from 'lucide-react';

interface UserMenuProps {
  name: string;
  avatarUrl: string | null;
  onProfile: () => void;
  onSettings: () => void;
  onSubscription: () => void;
}

export default function UserMenu({ name, avatarUrl, onProfile, onSettings, onSubscription }: UserMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const initial = (name || 'U').charAt(0).toUpperCase();

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const run = (action: () => void) => {
    setIsOpen(false);
    action();
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label="Open user menu"
        className="themed flex items-center gap-2 rounded-xl px-1.5 py-1.5 transition-colors hover:bg-surface-hover/70"
      >
        {avatarUrl ? (
          <img src={avatarUrl} alt="" className="h-9 w-9 rounded-full object-cover" />
        ) : (
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#2F5BFF] to-[#22D3EE] text-sm font-semibold text-white shadow-[0_0_18px_rgba(47,91,255,0.35)]">
            {initial}
          </span>
        )}
        <span className="hidden max-w-[110px] truncate text-sm font-medium text-primary sm:block">{name}</span>
        <ChevronDown
          className={`h-4 w-4 text-muted transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
          strokeWidth={1.75}
        />
      </button>

      {isOpen && (
        <div
          role="menu"
          className="themed absolute right-0 top-full z-50 mt-3 w-64 animate-scale-in rounded-2xl border border-subtle/25 bg-surface/95 p-1.5 shadow-soft backdrop-blur-xl"
        >
          {/* notch pointing at the avatar */}
          <span className="absolute -top-[6px] right-7 h-3 w-3 rotate-45 rounded-[2px] border-l border-t border-subtle/25 bg-surface" />

          <button
            type="button"
            role="menuitem"
            onClick={() => run(onProfile)}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-primary transition-colors hover:bg-surface-hover/90"
          >
            <User className="h-[18px] w-[18px] text-secondary" strokeWidth={1.75} />
            Profile
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => run(onSettings)}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-primary transition-colors hover:bg-surface-hover/90"
          >
            <Settings className="h-[18px] w-[18px] text-secondary" strokeWidth={1.75} />
            Settings
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => run(onSubscription)}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-primary transition-colors hover:bg-surface-hover/90"
          >
            <CreditCard className="h-[18px] w-[18px] text-secondary" strokeWidth={1.75} />
            Manage Subscription
          </button>
        </div>
      )}
    </div>
  );
}
