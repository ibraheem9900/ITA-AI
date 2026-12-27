-- Add the chat mode and the active agent to each conversation.

ALTER TABLE conversations
  ADD COLUMN IF NOT EXISTS mode text,
  ADD COLUMN IF NOT EXISTS agent_id uuid REFERENCES ai_agents(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_conversations_agent_id ON conversations(agent_id);
