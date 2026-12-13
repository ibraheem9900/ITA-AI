import { Atom, Code2, Feather, Search, type LucideIcon } from 'lucide-react';

interface Suggestion {
  label: string;
  icon: LucideIcon;
}

const SUGGESTIONS: Suggestion[] = [
  { label: 'Explain quantum computing', icon: Atom },
  { label: 'Help me debug code', icon: Code2 },
  { label: 'Write a poem', icon: Feather },
  { label: 'Search latest AI news', icon: Search },
];

interface SuggestionChipsProps {
  onSelect: (prompt: string) => void;
  disabled?: boolean;
}

export default function SuggestionChips({ onSelect, disabled = false }: SuggestionChipsProps) {
  return (
    <div className="flex w-full max-w-4xl flex-wrap items-center justify-center gap-2.5 sm:gap-3">
      {SUGGESTIONS.map(({ label, icon: Icon }) => (
        <button
          key={label}
          type="button"
          disabled={disabled}
          onClick={() => onSelect(label)}
          className="themed group flex items-center gap-2 rounded-full border border-subtle/30 bg-surface/70 px-4 py-2.5 text-sm text-secondary backdrop-blur-xl transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/50 hover:text-primary hover:shadow-[0_10px_30px_rgb(var(--glow)/0.28)] disabled:pointer-events-none disabled:opacity-50 motion-reduce:hover:translate-y-0"
        >
          <Icon className="h-[18px] w-[18px] text-accent" strokeWidth={1.75} />
          <span className="whitespace-nowrap">{label}</span>
        </button>
      ))}
    </div>
  );
}
