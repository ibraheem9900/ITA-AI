import type { AIAgent } from '../types/chat';
import {
  BarChart3,
  Brain,
  ChevronRight,
  Code,
  Crown,
  FileText,
  Lightbulb,
  Pen,
  Search,
  Sparkles,
  Users,
  X,
} from 'lucide-react';

interface AgentsPanelProps {
  agents: AIAgent[];
  onAgentSelect?: (agent: AIAgent) => void;
  isOpen: boolean;
  onClose: () => void;
}

const iconMap: Record<string, typeof Code> = {
  Code,
  Search,
  Pen,
  FileText,
  Users,
  BarChart3,
  Brain,
  Lightbulb,
};

function getAgentIcon(iconName: string) {
  return iconMap[iconName] ?? Code;
}

function StatusBadge({ status }: { status: AIAgent['status'] }) {
  const config = {
    active: { label: 'Active', className: 'agent-badge-active' },
    inactive: { label: 'Inactive', className: 'agent-badge-inactive' },
    coming_soon: { label: 'Coming Soon', className: 'agent-badge-coming-soon' },
  };

  const { label, className } = config[status];

  return <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${className}`}>{label}</span>;
}

function AgentCard({ agent, onSelect }: { agent: AIAgent; onSelect: () => void }) {
  const Icon = getAgentIcon(agent.icon);

  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={agent.status !== 'active'}
      className={`themed flex w-full items-center gap-3 rounded-xl p-3 text-left transition-colors ${
        agent.status === 'active'
          ? 'cursor-pointer hover:bg-surface-hover/70'
          : 'cursor-not-allowed opacity-60'
      }`}
    >
      <span
        className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl"
        style={{ background: `${agent.color}20`, border: `1px solid ${agent.color}40` }}
      >
        <Icon className="h-5 w-5" style={{ color: agent.color }} strokeWidth={1.75} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-primary">{agent.name}</span>
        <span className="mt-0.5 block truncate text-xs text-muted">{agent.description}</span>
      </span>
      {agent.status === 'active' ? (
        <ChevronRight className="h-4 w-4 flex-shrink-0 text-muted" strokeWidth={1.75} />
      ) : (
        <StatusBadge status={agent.status} />
      )}
    </button>
  );
}

export default function AgentsPanel({ agents, onAgentSelect, isOpen, onClose }: AgentsPanelProps) {
  if (!isOpen) return null;

  const activeAgents = agents.filter((agent) => agent.status === 'active');
  const otherAgents = agents.filter((agent) => agent.status !== 'active');

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 animate-fade-in bg-slate-950/50 backdrop-blur-sm" onClick={onClose} />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Specialized AI agents"
        className="themed absolute inset-y-0 right-0 flex w-80 max-w-[86vw] animate-slide-in-right flex-col border-l border-subtle/20 bg-sidebar/95 shadow-soft backdrop-blur-xl"
      >
        <div className="flex items-center justify-between border-b border-subtle/20 p-3">
          <span className="flex items-center gap-2 text-sm font-semibold text-primary">
            <Sparkles className="h-4 w-4 text-accent" strokeWidth={1.75} />
            Agents
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close agents"
            className="themed flex h-9 w-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-hover hover:text-primary"
          >
            <X className="h-5 w-5" strokeWidth={1.75} />
          </button>
        </div>

        <div className="border-b border-subtle/20 p-3">
          <button
            type="button"
            className="themed flex w-full items-center justify-center gap-2 rounded-xl border border-accent/30 bg-accent/10 px-4 py-2.5 text-sm font-medium text-accent transition-colors hover:bg-accent/20"
          >
            <Crown className="h-4 w-4" strokeWidth={1.75} />
            Manage Subscription
          </button>
        </div>

        <div className="themed-scroll flex-1 space-y-1 p-3">
          {agents.length === 0 && <p className="px-2 py-6 text-center text-sm text-muted">No agents yet</p>}

          {activeAgents.map((agent) => (
            <AgentCard key={agent.id} agent={agent} onSelect={() => onAgentSelect?.(agent)} />
          ))}

          {otherAgents.length > 0 && (
            <div className="mt-3 space-y-1 border-t border-subtle/20 pt-3">
              <p className="px-2 pb-1 text-[11px] font-medium uppercase tracking-wide text-muted">More Agents</p>
              {otherAgents.map((agent) => (
                <AgentCard key={agent.id} agent={agent} onSelect={() => onAgentSelect?.(agent)} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
