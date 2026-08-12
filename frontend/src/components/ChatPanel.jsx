import { useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  ChevronDown,
  Loader2,
  MessageSquare,
  Send,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react'

const SPEEDS = ['Fast', 'Balanced', 'Quality']

function SpeedSelector({ value, onChange, disabled }) {
  return (
    <div className="flex items-center gap-0.5 rounded-md border border-ide-border bg-ide-bg p-0.5">
      {SPEEDS.map((s) => (
        <button
          key={s}
          type="button"
          disabled={disabled}
          onClick={() => onChange(s)}
          className={[
            'rounded px-2 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50',
            value === s
              ? 'bg-ide-accent text-white'
              : 'text-neutral-400 hover:text-neutral-200',
          ].join(' ')}
          title={
            s === 'Fast'
              ? 'Fastest, cheapest model'
              : s === 'Quality'
                ? 'Best quality (premium model)'
                : 'Balanced speed and quality'
          }
        >
          {s}
        </button>
      ))}
    </div>
  )
}

const CHANGE_LABEL = { html: 'HTML', css: 'CSS', js: 'JS' }

function MessageBubble({ message }) {
  if (message.role === 'user') {
    return (
      <div className="flex justify-end gap-2">
        <div className="max-w-[85%] rounded-lg rounded-tr-sm bg-ide-accent px-3 py-2 text-sm text-white">
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        </div>
        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ide-elevated text-neutral-300">
          <User size={13} />
        </span>
      </div>
    )
  }

  if (message.role === 'error') {
    return (
      <div className="flex gap-2">
        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-red-500/15 text-red-400">
          <AlertTriangle size={13} />
        </span>
        <div className="max-w-[85%] rounded-lg rounded-tl-sm border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        </div>
      </div>
    )
  }

  // assistant
  return (
    <div className="flex gap-2">
      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ide-accent/20 text-ide-accent">
        <Sparkles size={13} />
      </span>
      <div className="max-w-[85%] space-y-2">
        <div className="rounded-lg rounded-tl-sm border border-ide-border bg-ide-elevated px-3 py-2 text-sm text-neutral-200">
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 pl-0.5 text-[11px] text-neutral-500">
          {message.changed?.length > 0 && (
            <span className="flex flex-wrap gap-1">
              {message.changed.map((k) => (
                <span
                  key={k}
                  className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-medium text-emerald-300"
                >
                  updated {CHANGE_LABEL[k]}
                </span>
              ))}
            </span>
          )}
          {(message.provider || message.model) && (
            <span className="truncate">
              {[message.provider, message.model].filter(Boolean).join(' · ')}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

export default function ChatPanel({
  messages,
  loading,
  error,
  onSend,
  speed,
  onSpeedChange,
  collapsed,
  onToggle,
  onClear,
}) {
  const [input, setInput] = useState('')
  const scrollRef = useRef(null)
  const endRef = useRef(null)

  useEffect(() => {
    if (!collapsed) endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading, collapsed])

  const submit = (e) => {
    e.preventDefault()
    const text = input.trim()
    if (!text || loading) return
    onSend(text, speed)
    setInput('')
  }

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      submit(e)
    }
  }

  return (
    <section
      className={[
        'flex shrink-0 flex-col border-t border-ide-border bg-ide-panel transition-[height] duration-200',
        collapsed ? 'h-11' : 'h-72',
      ].join(' ')}
    >
      <div className="flex shrink-0 items-center justify-between px-4 py-2.5">
        <button
          type="button"
          onClick={onToggle}
          className="flex items-center gap-2 text-sm font-medium text-neutral-200 transition-colors hover:text-white"
          aria-expanded={!collapsed}
        >
          <MessageSquare size={15} className="text-ide-accent" />
          <span>AI Assistant</span>
          {messages.length > 0 && (
            <span className="rounded-full bg-ide-elevated px-1.5 py-0.5 text-[11px] text-neutral-400">
              {messages.length}
            </span>
          )}
          <ChevronDown
            size={16}
            className={[
              'text-neutral-500 transition-transform',
              collapsed ? '' : 'rotate-180',
            ].join(' ')}
          />
        </button>

        <div className="flex items-center gap-2">
          <SpeedSelector value={speed} onChange={onSpeedChange} disabled={loading} />
          {messages.length > 0 && (
            <button
              type="button"
              onClick={onClear}
              title="Clear conversation"
              className="rounded-md p-1.5 text-neutral-500 transition-colors hover:bg-ide-elevated hover:text-neutral-200"
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
      </div>

      {!collapsed && (
        <>
          <div
            ref={scrollRef}
            className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-2"
          >
            {messages.length === 0 && !loading && (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-sm text-neutral-500">
                <Sparkles size={22} className="text-ide-accent/70" />
                <p className="max-w-sm">
                  Describe what you want to build or change. The AI writes the
                  code straight into your editors.
                </p>
              </div>
            )}

            {messages.map((m) => (
              <MessageBubble key={m.id} message={m} />
            ))}

            {loading && (
              <div className="flex gap-2">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ide-accent/20 text-ide-accent">
                  <Sparkles size={13} />
                </span>
                <div className="flex items-center gap-2 rounded-lg rounded-tl-sm border border-ide-border bg-ide-elevated px-3 py-2 text-sm text-neutral-400">
                  <Loader2 size={14} className="animate-spin" />
                  Thinking…
                </div>
              </div>
            )}

            <div ref={endRef} />
          </div>

          <form
            onSubmit={submit}
            className="flex shrink-0 items-end gap-2 border-t border-ide-border px-4 py-3"
          >
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              rows={1}
              placeholder={
                loading
                  ? 'Generating…'
                  : 'Ask the AI to build or change something…  (Enter to send)'
              }
              disabled={loading}
              className="max-h-28 min-h-[2.4rem] flex-1 resize-none rounded-md border border-ide-border bg-ide-bg px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-600 outline-none transition-colors focus:border-ide-accent disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="flex h-[2.4rem] items-center gap-1.5 rounded-md bg-ide-accent px-4 text-sm font-medium text-white transition-colors hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {loading ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <Send size={15} />
              )}
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>

          {error && !loading && (
            <div className="shrink-0 border-t border-red-500/20 bg-red-500/5 px-4 py-1.5 text-xs text-red-300">
              {error}
            </div>
          )}
        </>
      )}
    </section>
  )
}
