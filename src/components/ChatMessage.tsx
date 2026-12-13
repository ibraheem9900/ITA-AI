import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Code,
  Copy,
  ExternalLink,
  FileText,
  Globe,
  Lightbulb,
  ListOrdered,
  Pencil,
  Search,
  Sparkles,
  User,
} from 'lucide-react';
import type { Message } from '../types/chat';
import { MESSAGE_ACTIONS } from '../types/chat';

interface ChatMessageProps {
  message: Message;
  onAction?: (action: string) => void;
}

const actionIconMap: Record<string, typeof Lightbulb> = {
  explain: Lightbulb,
  elaborate: Search,
  'rewrite-concise': Pencil,
  'rewrite-detailed': FileText,
  summarize: ListOrdered,
  'generate-code': Code,
};

function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard can be blocked */
    }
  };

  return (
    <div className="themed my-3 overflow-hidden rounded-xl border border-subtle/25 bg-surface/70">
      <div className="flex items-center justify-between border-b border-subtle/20 px-3 py-1.5">
        <span className="font-mono text-[11px] uppercase tracking-wide text-muted">{language}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] text-muted transition-colors hover:bg-surface-hover hover:text-primary"
        >
          {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="overflow-x-auto p-4">
        <code className="font-mono text-[13px] leading-relaxed text-primary">{code}</code>
      </pre>
    </div>
  );
}

export default function ChatMessage({ message, onAction }: ChatMessageProps) {
  const isUser = message.role === 'user';
  const [showSources, setShowSources] = useState(true);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard can be blocked */
    }
  };

  const relevantActions = MESSAGE_ACTIONS.filter((action) => {
    if (action.id === 'generate-code') {
      return message.content.includes('```') || message.content.includes('function');
    }
    if (action.id === 'summarize') return message.content.length > 200;
    return true;
  }).slice(0, 6);

  if (isUser) {
    return (
      <div className="mx-auto w-full max-w-3xl px-3 py-2 sm:px-5">
        <div className="flex justify-end">
          <div className="flex max-w-[85%] items-start gap-2.5">
            <div className="rounded-2xl rounded-br-md bg-[linear-gradient(135deg,rgb(var(--accent)),rgb(80_145_255))] px-4 py-2.5 text-[15px] leading-relaxed text-white shadow-[0_8px_24px_rgb(var(--glow)/0.28)]">
              <p className="whitespace-pre-wrap break-words">{message.content}</p>
            </div>
            <span className="mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-active text-accent">
              <User className="h-4 w-4" strokeWidth={1.75} />
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-3 py-2 sm:px-5">
      <div className="themed rounded-2xl rounded-tl-md border border-subtle/20 bg-surface/60 px-4 py-3.5 shadow-soft backdrop-blur-xl">
        <div className="mb-1.5 flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent/15 text-accent">
            <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
          </span>
          <span className="text-xs font-semibold uppercase tracking-wider text-accent">ITA AI</span>
          <button
            type="button"
            onClick={handleCopy}
            aria-label="Copy message"
            title="Copy message"
            className="ml-auto rounded-md p-1.5 text-muted transition-colors hover:bg-surface-hover hover:text-primary"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
          </button>
        </div>

        <div className="markdown-body">
          <ReactMarkdown
            components={{
              code({ className, children, ...props }) {
                const match = /language-(\w+)/.exec(className ?? '');
                const isInline = !match && !className;

                if (isInline) {
                  return (
                    <code className={className} {...props}>
                      {children}
                    </code>
                  );
                }

                return (
                  <CodeBlock language={match?.[1] ?? 'code'} code={String(children).replace(/\n$/, '')} />
                );
              },
              a({ href, children }) {
                return (
                  <a href={href} target="_blank" rel="noopener noreferrer">
                    {children}
                  </a>
                );
              },
              table({ children }) {
                return (
                  <div className="overflow-x-auto">
                    <table>{children}</table>
                  </div>
                );
              },
            }}
          >
            {message.content}
          </ReactMarkdown>
        </div>

        {onAction && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {relevantActions.map((action) => {
              const Icon = actionIconMap[action.icon] ?? Lightbulb;
              return (
                <button
                  key={action.id}
                  type="button"
                  onClick={() => onAction(action.action)}
                  className="themed flex items-center gap-1.5 rounded-full border border-subtle/25 px-2.5 py-1.5 text-xs text-secondary transition-colors hover:border-accent/40 hover:text-accent"
                >
                  <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                  {action.label}
                </button>
              );
            })}
          </div>
        )}

        {message.sources && message.sources.length > 0 && (
          <div className="mt-3">
            <button
              type="button"
              onClick={() => setShowSources((visible) => !visible)}
              aria-expanded={showSources}
              className="flex items-center gap-1.5 text-xs font-medium text-muted transition-colors hover:text-accent"
            >
              <Globe className="h-3.5 w-3.5" strokeWidth={1.75} />
              Sources ({message.sources.length})
              {showSources ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            </button>

            {showSources && (
              <div className="mt-2 space-y-1.5">
                {message.sources.map((source, index) => (
                  <a
                    key={`${source.link}-${index}`}
                    href={source.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="themed group flex items-start gap-2.5 rounded-xl border border-subtle/20 bg-surface/50 p-2.5 transition-colors hover:border-accent/40"
                  >
                    <span className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-md bg-accent/15 text-[10px] font-bold text-accent">
                      {index + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-medium text-accent">{source.title}</span>
                      <span className="mt-0.5 line-clamp-2 block text-xs text-muted">{source.snippet}</span>
                    </span>
                    <ExternalLink className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-muted group-hover:text-accent" />
                  </a>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
