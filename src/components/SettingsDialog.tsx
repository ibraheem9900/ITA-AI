import { useEffect } from 'react';
import { Check, Monitor, Moon, Sun, X } from 'lucide-react';
import { useTheme } from '../theme/useTheme';
import type { ThemeMode } from '../theme/theme-context';

interface SettingsDialogProps {
  open: boolean;
  onClose: () => void;
}

const THEME_OPTIONS: Array<{ value: ThemeMode; label: string; icon: typeof Sun }> = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
];

export default function SettingsDialog({ open, onClose }: SettingsDialogProps) {
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 animate-fade-in bg-slate-950/45 backdrop-blur-sm" onClick={onClose} />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        className="themed relative w-full max-w-md animate-scale-in rounded-3xl border border-subtle/25 bg-surface/95 p-5 shadow-soft backdrop-blur-2xl"
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 id="settings-title" className="text-lg font-semibold text-primary">
            Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="themed flex h-9 w-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-hover hover:text-primary"
          >
            <X className="h-5 w-5" strokeWidth={1.75} />
          </button>
        </div>

        <div className="rounded-2xl border border-subtle/20 bg-surface/60 p-4">
          <h3 className="text-sm font-semibold text-primary">Appearance</h3>
          <p className="mt-1 text-xs text-muted">Pick a theme, or follow your system setting.</p>

          <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl border border-subtle/20 bg-app/40 p-1">
            {THEME_OPTIONS.map(({ value, label, icon: Icon }) => {
              const isActive = theme === value;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => setTheme(value)}
                  aria-pressed={isActive}
                  className={`themed flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-accent text-white shadow-[0_6px_18px_rgb(var(--glow)/0.35)]'
                      : 'text-secondary hover:bg-surface-hover hover:text-primary'
                  }`}
                >
                  <Icon className="h-4 w-4" strokeWidth={1.75} />
                  {label}
                  {isActive && <Check className="h-3.5 w-3.5" strokeWidth={2.5} />}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
