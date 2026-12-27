import { useEffect, useRef, useState } from 'react';
import { Loader2, Mic, MicOff, Paperclip, Plus, Send, Square, X } from 'lucide-react';
import ModePopup, { CHAT_MODES, type ChatMode, type ChatModeId } from './ModePopup';

export interface ActiveAgentChip {
  id: string;
  name: string;
  color: string;
}

interface ChatInputProps {
  onSend: (message: string, mode: ChatModeId | null) => void;
  onStop: () => void;
  streaming: boolean;
  disabled?: boolean;
  activeAgent?: ActiveAgentChip | null;
  onClearAgent?: () => void;
}

// ─── Speech recognition (minimal local types, no `any`) ───────────────────────

interface SpeechResultLike {
  isFinal: boolean;
  0: { transcript: string };
}

interface SpeechEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechResultLike>;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onresult: ((event: SpeechEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function getSpeechRecognition(): SpeechRecognitionConstructor | null {
  const scope = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition ?? null;
}

export default function ChatInput({
  onSend,
  onStop,
  streaming,
  disabled = false,
  activeAgent = null,
  onClearAgent,
}: ChatInputProps) {
  const [message, setMessage] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [mode, setMode] = useState<ChatModeId | null>(null);
  const [modeOpen, setModeOpen] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const modeWrapperRef = useRef<HTMLDivElement>(null);

  const activeMode = CHAT_MODES.find((item) => item.id === mode) ?? null;

  // Auto-resize the textarea
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = 'auto';
    textarea.style.height = `${Math.min(textarea.scrollHeight, 150)}px`;
  }, [message]);

  // Close the mode popup on outside click
  useEffect(() => {
    if (!modeOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (modeWrapperRef.current && !modeWrapperRef.current.contains(event.target as Node)) {
        setModeOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [modeOpen]);

  // Stop speech recognition when unmounting
  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const handleSubmit = () => {
    const trimmed = message.trim();
    if (!trimmed || disabled || streaming) return;
    onSend(trimmed, mode);
    setMessage('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSubmit();
    }
  };

  const toggleVoiceRecording = () => {
    const SpeechRecognition = getSpeechRecognition();
    if (!SpeechRecognition) {
      alert('Voice input is not supported in your browser. Please try Chrome.');
      return;
    }

    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onstart = () => setIsRecording(true);

    recognition.onresult = (event) => {
      let finalTranscript = '';
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        if (result.isFinal) finalTranscript += result[0].transcript;
      }
      if (finalTranscript) {
        setMessage((previous) => (previous ? `${previous} ${finalTranscript}` : finalTranscript));
      }
    };

    recognition.onerror = (event) => {
      console.error('Speech recognition error:', event.error);
      setIsRecording(false);
    };

    recognition.onend = () => setIsRecording(false);

    recognitionRef.current = recognition;
    recognition.start();
  };

  const handleFileAttach = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    input.accept = 'image/*,.pdf,.doc,.docx,.txt,.csv,.json';
    input.onchange = (event) => {
      const files = (event.target as HTMLInputElement).files;
      if (!files?.length) return;
      const fileNames = Array.from(files)
        .map((file) => file.name)
        .join(', ');
      setMessage((previous) => (previous ? `${previous}\n\nAttached: ${fileNames}` : `Attached: ${fileNames}`));
    };
    input.click();
  };

  const handleModeSelect = (selected: ChatMode) => {
    setMode(selected.id);
    setModeOpen(false);
    textareaRef.current?.focus();
  };

  const canSend = message.trim().length > 0 && !disabled;

  return (
    <div className="chat-input-container relative z-20 px-3 pb-3 pt-2 sm:px-6 sm:pb-6">
      <div className="relative mx-auto w-full max-w-[900px]">
        {/* Mode popup — anchored above the Mode button */}
        {modeOpen && (
          <div ref={modeWrapperRef} className="absolute bottom-full right-[84px] z-40 mb-3 sm:right-[92px]">
            <ModePopup
              open={modeOpen}
              selected={mode}
              onSelect={handleModeSelect}
              onClose={() => {
                setModeOpen(false);
                textareaRef.current?.focus();
              }}
            />
          </div>
        )}

        {/* Active agent chip */}
        {activeAgent && (
          <div className="mb-2 flex px-1">
            <span className="themed inline-flex items-center gap-1.5 rounded-full border border-subtle/25 bg-surface/70 py-1 pl-2.5 pr-1 text-xs text-secondary backdrop-blur-xl">
              <span
                className="h-1.5 w-1.5 flex-shrink-0 rounded-full"
                style={{ background: activeAgent.color }}
              />
              <span className="max-w-[220px] truncate font-medium text-primary">{activeAgent.name}</span>
              <button
                type="button"
                onClick={onClearAgent}
                aria-label={`Remove ${activeAgent.name}`}
                title="Remove agent"
                className="flex h-5 w-5 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-hover hover:text-primary"
              >
                <X className="h-3 w-3" strokeWidth={2} />
              </button>
            </span>
          </div>
        )}

        {/* Animated gradient border shell */}
        <div className="input-glow relative rounded-[28px] p-[1.5px]">
          <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[28px]">
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="input-sweep h-[520px] w-[520px] flex-shrink-0 animate-sweep-spin rounded-full motion-reduce:animate-none" />
            </div>
          </div>

          <div className="themed relative rounded-[27px] bg-surface/85 backdrop-blur-xl">
            <div className="flex items-end gap-1 px-2 py-2.5 sm:gap-1.5 sm:px-3">
              <button
                type="button"
                onClick={handleFileAttach}
                disabled={disabled}
                aria-label="Attach a file"
                title="Attach a file"
                className="themed flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-hover/80 hover:text-accent disabled:opacity-40"
              >
                <Paperclip className="h-5 w-5" strokeWidth={1.75} />
              </button>

              <span className="mb-2.5 hidden h-6 w-px flex-shrink-0 bg-subtle/30 sm:block" />

              <textarea
                ref={textareaRef}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask anything…"
                disabled={disabled}
                rows={1}
                aria-label="Message"
                className="max-h-[150px] min-h-[44px] flex-1 resize-none bg-transparent py-2.5 text-[15px] leading-6 text-primary placeholder:text-muted focus:outline-none disabled:opacity-50"
              />

              <div ref={modeWrapperRef} className="mb-0.5 flex flex-shrink-0 items-center">
                <div className="themed flex items-center rounded-full border border-subtle/30 bg-surface/50 transition-colors hover:bg-surface-hover/60">
                  <button
                    type="button"
                    onClick={() => setModeOpen((open) => !open)}
                    aria-haspopup="menu"
                    aria-expanded={modeOpen}
                    aria-label={activeMode ? `Chat mode: ${activeMode.label}` : 'Choose a chat mode'}
                    className="flex items-center gap-1.5 rounded-full py-2 pl-2.5 pr-2.5 text-[13px] font-medium text-secondary transition-colors hover:text-primary"
                  >
                    {activeMode ? (
                      <>
                        <activeMode.icon className="h-4 w-4 text-accent" strokeWidth={1.75} />
                        {activeMode.label}
                      </>
                    ) : (
                      <>
                        <Plus className="h-4 w-4" strokeWidth={2} />
                        Mode
                      </>
                    )}
                  </button>
                  {activeMode && (
                    <button
                      type="button"
                      onClick={() => setMode(null)}
                      aria-label="Remove chat mode"
                      className="mr-1 flex h-6 w-6 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-hover hover:text-primary"
                    >
                      <X className="h-3.5 w-3.5" strokeWidth={2} />
                    </button>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={toggleVoiceRecording}
                disabled={disabled}
                aria-label={isRecording ? 'Stop voice input' : 'Start voice input'}
                title={isRecording ? 'Stop recording' : 'Voice input'}
                className={`themed mb-0.5 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full border transition-colors disabled:opacity-40 ${
                  isRecording
                    ? 'animate-voice-pulse border-red-500/50 bg-red-500/10 text-red-500'
                    : 'border-subtle/30 text-muted hover:bg-surface-hover/70 hover:text-accent'
                }`}
              >
                {isRecording ? (
                  <MicOff className="h-[18px] w-[18px]" strokeWidth={1.75} />
                ) : (
                  <Mic className="h-[18px] w-[18px]" strokeWidth={1.75} />
                )}
              </button>

              {streaming ? (
                <button
                  type="button"
                  onClick={onStop}
                  aria-label="Stop the answer"
                  title="Stop"
                  className="themed mb-0.5 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full border border-subtle/30 bg-surface text-primary transition-colors hover:bg-surface-hover active:scale-95"
                >
                  <Square className="h-3.5 w-3.5 fill-current" strokeWidth={2} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={!canSend}
                  aria-label="Send message"
                  className={`mb-0.5 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full transition-all duration-200 ${
                    canSend
                      ? 'bg-[linear-gradient(135deg,rgb(var(--accent)),rgb(80_145_255))] text-white shadow-[0_6px_20px_rgb(var(--glow)/0.5)] hover:brightness-110 active:scale-95'
                      : 'cursor-not-allowed bg-accent/45 text-white/85'
                  }`}
                >
                  {disabled ? (
                    <Loader2 className="h-[18px] w-[18px] animate-spin" strokeWidth={2} />
                  ) : (
                    <Send className="h-[18px] w-[18px]" strokeWidth={2} />
                  )}
                </button>
              )}
            </div>
          </div>
        </div>

        {isRecording && (
          <div className="mt-2 flex items-center justify-center gap-2 text-xs text-red-500">
            <span className="h-2 w-2 animate-voice-pulse rounded-full bg-red-500" />
            Recording… click the mic to stop
          </div>
        )}
      </div>
    </div>
  );
}
