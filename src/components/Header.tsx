import { Menu } from 'lucide-react';
import ItaLogo from './ItaLogo';
import ModelSelector from './ModelSelector';
import ThemeToggle from './ThemeToggle';
import UserMenu from './UserMenu';

interface HeaderProps {
  userName: string;
  userAvatar: string | null;
  selectedModel: string;
  onModelChange: (modelId: string) => void;
  focusMode: boolean;
  onToggleFocus: () => void;
  onOpenSidebar: () => void;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
  onOpenSubscription: () => void;
  showMenuButton: boolean;
}

export default function Header({
  userName,
  userAvatar,
  selectedModel,
  onModelChange,
  focusMode,
  onToggleFocus,
  onOpenSidebar,
  onOpenProfile,
  onOpenSettings,
  onOpenSubscription,
  showMenuButton,
}: HeaderProps) {
  return (
    <header className="themed relative z-30 flex h-16 flex-shrink-0 items-center justify-between gap-2 border-b border-subtle/20 bg-sidebar/50 px-3 backdrop-blur-xl sm:px-5">
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        {showMenuButton && (
          <button
            type="button"
            onClick={onOpenSidebar}
            aria-label="Open chat history"
            className="themed flex h-10 w-10 items-center justify-center rounded-xl border border-subtle/25 bg-surface/60 text-secondary transition-colors hover:bg-surface-hover/80 hover:text-primary lg:hidden"
          >
            <Menu className="h-5 w-5" strokeWidth={1.75} />
          </button>
        )}

        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg text-accent">
            <ItaLogo className="h-7 w-7" />
          </span>
          <span className="text-[17px] font-bold tracking-tight text-primary">ITA</span>
        </div>

        <div className="hidden sm:block">
          <ModelSelector selectedModel={selectedModel} onModelChange={onModelChange} />
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2.5">
        <button
          type="button"
          onClick={onToggleFocus}
          aria-pressed={focusMode}
          aria-label="Focus mode"
          className="themed flex items-center gap-2 rounded-xl px-1.5 py-1.5 transition-colors hover:bg-surface-hover/70"
        >
          <span className="hidden text-sm text-muted sm:inline">Focus</span>
          <span
            className={`relative h-6 w-11 rounded-full transition-colors duration-200 ${
              focusMode
                ? 'bg-accent shadow-[0_0_16px_rgb(var(--glow)/0.45)]'
                : 'border border-subtle/30 bg-subtle/10'
            }`}
          >
            <span
              className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                focusMode ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </span>
        </button>

        <ThemeToggle />

        <UserMenu
          name={userName}
          avatarUrl={userAvatar}
          onProfile={onOpenProfile}
          onSettings={onOpenSettings}
          onSubscription={onOpenSubscription}
        />
      </div>
    </header>
  );
}
