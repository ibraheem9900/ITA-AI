import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { MODEL_VERSIONS, type ModelVersion } from '../types/chat';

interface ModelSelectorProps {
  selectedModel: string;
  onModelChange: (modelId: string) => void;
}

export default function ModelSelector({ selectedModel, onModelChange }: ModelSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const currentModel = MODEL_VERSIONS.find((model) => model.id === selectedModel) ?? MODEL_VERSIONS[0];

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

  const handleSelect = (model: ModelVersion) => {
    onModelChange(model.id);
    setIsOpen(false);
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label={`Model: ${currentModel.name}`}
        className="themed flex items-center gap-2 rounded-xl border border-subtle/25 bg-surface/60 px-3 py-2 text-sm text-primary transition-colors hover:bg-surface-hover/80"
      >
        <span className="relative flex h-2 w-2 items-center justify-center">
          <span className="absolute inline-flex h-2 w-2 rounded-full bg-emerald-400/60" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
        </span>
        <span className="font-medium">{currentModel.name}</span>
        <ChevronDown
          className={`h-4 w-4 text-muted transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
          strokeWidth={1.75}
        />
      </button>

      {isOpen && (
        <div
          role="menu"
          className="themed absolute left-0 top-full z-50 mt-2 w-64 animate-scale-in overflow-hidden rounded-2xl border border-subtle/25 bg-surface/95 p-1.5 shadow-soft backdrop-blur-xl"
        >
          {MODEL_VERSIONS.map((model) => {
            const isSelected = model.id === currentModel.id;
            return (
              <button
                key={model.id}
                type="button"
                role="menuitemradio"
                aria-checked={isSelected}
                onClick={() => handleSelect(model)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                  isSelected
                    ? 'bg-active text-primary'
                    : 'text-secondary hover:bg-surface-hover/80 hover:text-primary'
                }`}
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{model.name}</span>
                  <span className="mt-0.5 block truncate text-xs text-muted">{model.description}</span>
                </span>
                {isSelected && <Check className="h-4 w-4 flex-shrink-0 text-accent" strokeWidth={2} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
