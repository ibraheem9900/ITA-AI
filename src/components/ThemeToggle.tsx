import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../theme/useTheme';

/** Quick light/dark switch for the header. Animates the icon swap. */
export default function ThemeToggle() {
  const { resolvedTheme, toggleTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      className="themed flex h-10 w-10 items-center justify-center rounded-xl border border-subtle/25 bg-surface/60 text-secondary transition-colors hover:bg-surface-hover/80 hover:text-primary"
    >
      <span
        className={`transition-transform duration-200 ease-out motion-reduce:transition-none ${
          isDark ? 'rotate-0' : 'rotate-180'
        }`}
      >
        {isDark ? (
          <Moon className="h-[18px] w-[18px]" strokeWidth={1.75} />
        ) : (
          <Sun className="h-[18px] w-[18px]" strokeWidth={1.75} />
        )}
      </span>
    </button>
  );
}
