import { Sparkles } from 'lucide-react';

const loadingTexts = [
  'Searching the web…',
  'Analyzing results…',
  'Thinking about your question…',
  'Gathering information…',
  'Finding the best answer…',
];

export default function LoadingMessage() {
  const randomText = loadingTexts[Math.floor(Math.random() * loadingTexts.length)];

  return (
    <div className="mx-auto w-full max-w-3xl px-3 py-2 sm:px-5">
      <div className="themed rounded-2xl rounded-tl-md border border-subtle/20 bg-surface/60 px-4 py-3.5 shadow-soft backdrop-blur-xl">
        <div className="mb-2 flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent/15 text-accent">
            <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
          </span>
          <span className="text-xs font-semibold uppercase tracking-wider text-accent">ITA AI</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="flex gap-1.5">
            <span className="h-2 w-2 animate-bounce rounded-full bg-accent" style={{ animationDelay: '0ms' }} />
            <span
              className="h-2 w-2 animate-bounce rounded-full bg-accent-2"
              style={{ animationDelay: '150ms' }}
            />
            <span
              className="h-2 w-2 animate-bounce rounded-full bg-accent"
              style={{ animationDelay: '300ms' }}
            />
          </span>
          <span className="text-xs text-muted">{randomText}</span>
        </div>
      </div>
    </div>
  );
}
