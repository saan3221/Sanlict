import { useEffect, useRef, useState } from 'react'
import {
  Check,
  FolderOpen,
  Github,
  LogOut,
  Rocket,
  Save,
  Settings,
  Sparkles,
  WifiOff,
} from 'lucide-react'

function timeAgo(ts) {
  if (!ts) return null
  const secs = Math.round((Date.now() - ts) / 1000)
  if (secs < 5) return 'just now'
  if (secs < 60) return `${secs}s ago`
  const mins = Math.round(secs / 60)
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.round(mins / 60)
  return `${hrs}h ago`
}

function AuthStatus({ auth, onLogin, onLogout }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    const onClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [open])

  if (auth.loading) {
    return (
      <div className="h-8 w-8 animate-pulse rounded-full bg-ide-elevated" aria-hidden />
    )
  }

  if (auth.offline) {
    return (
      <span
        title="Backend unreachable"
        className="flex items-center gap-1.5 rounded-md border border-ide-border px-2.5 py-1.5 text-xs text-amber-400"
      >
        <WifiOff size={14} />
        <span className="hidden md:inline">offline</span>
      </span>
    )
  }

  if (!auth.authenticated || !auth.user) {
    return (
      <button
        type="button"
        onClick={onLogin}
        className="flex items-center gap-2 rounded-md border border-ide-border bg-ide-elevated px-3 py-1.5 text-sm font-medium text-neutral-200 transition-colors hover:border-neutral-500 hover:bg-[#20242e]"
      >
        <Github size={16} />
        <span className="hidden sm:inline">Sign in</span>
      </button>
    )
  }

  const { user } = auth
  const initials = (user.name || user.login || '?').slice(0, 1).toUpperCase()

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-full border border-ide-border p-0.5 pr-2.5 transition-colors hover:border-neutral-500"
        title={`Signed in as ${user.login}`}
      >
        {user.avatar_url ? (
          <img
            src={user.avatar_url}
            alt={user.login}
            className="h-7 w-7 rounded-full"
          />
        ) : (
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ide-accent text-xs font-semibold text-white">
            {initials}
          </span>
        )}
        <span className="hidden max-w-[8rem] truncate text-sm text-neutral-200 md:inline">
          {user.login}
        </span>
      </button>

      {open && (
        <div className="absolute right-0 top-full z-30 mt-2 w-56 animate-fade-in overflow-hidden rounded-lg border border-ide-border bg-ide-elevated shadow-2xl">
          <div className="border-b border-ide-border px-3 py-2.5">
            <p className="truncate text-sm font-medium text-neutral-100">
              {user.name || user.login}
            </p>
            <p className="truncate text-xs text-neutral-400">@{user.login}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setOpen(false)
              onLogout()
            }}
            className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm text-neutral-300 transition-colors hover:bg-ide-panel hover:text-white"
          >
            <LogOut size={15} />
            Sign out
          </button>
        </div>
      )}
    </div>
  )
}

export default function TopNav({
  name,
  onNameChange,
  onSave,
  onLoad,
  canLoad,
  onOpenSettings,
  onOpenDeploy,
  auth,
  onLogin,
  onLogout,
  savedAt,
  dirty,
}) {
  const [justSaved, setJustSaved] = useState(false)

  const handleSave = () => {
    onSave()
    setJustSaved(true)
    setTimeout(() => setJustSaved(false), 1400)
  }

  const savedLabel = dirty
    ? 'Unsaved changes'
    : savedAt
      ? `Saved ${timeAgo(savedAt)}`
      : 'Not saved yet'

  return (
    <header className="flex shrink-0 items-center gap-3 border-b border-ide-border bg-ide-panel px-4 py-2.5">
      <div className="flex items-center gap-2 text-ide-accent">
        <Sparkles size={20} />
        <span className="hidden text-sm font-semibold tracking-tight text-neutral-100 lg:inline">
          AI Website Builder
        </span>
      </div>

      <div className="mx-1 h-5 w-px bg-ide-border" />

      <div className="flex min-w-0 flex-1 items-center gap-2">
        <input
          value={name}
          onChange={(e) => onNameChange(e.target.value)}
          placeholder="Untitled Project"
          aria-label="Project name"
          className="w-full max-w-xs truncate rounded-md border border-transparent bg-transparent px-2 py-1 text-sm font-medium text-neutral-100 outline-none transition-colors hover:border-ide-border focus:border-ide-accent focus:bg-ide-bg"
        />
        <span className="hidden whitespace-nowrap text-xs text-neutral-500 xl:inline">
          {savedLabel}
        </span>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={handleSave}
          className="flex items-center gap-1.5 rounded-md border border-ide-border bg-ide-elevated px-3 py-1.5 text-sm text-neutral-200 transition-colors hover:border-neutral-500 hover:bg-[#20242e]"
          title="Save project to your browser"
        >
          {justSaved ? (
            <Check size={15} className="text-emerald-400" />
          ) : (
            <Save size={15} />
          )}
          <span className="hidden sm:inline">{justSaved ? 'Saved' : 'Save'}</span>
        </button>

        <button
          type="button"
          onClick={onLoad}
          disabled={!canLoad}
          className="flex items-center gap-1.5 rounded-md border border-ide-border bg-ide-elevated px-3 py-1.5 text-sm text-neutral-200 transition-colors hover:border-neutral-500 hover:bg-[#20242e] disabled:cursor-not-allowed disabled:opacity-40"
          title="Load the last saved project"
        >
          <FolderOpen size={15} />
          <span className="hidden sm:inline">Load</span>
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          className="rounded-md border border-ide-border bg-ide-elevated p-1.5 text-neutral-300 transition-colors hover:border-neutral-500 hover:bg-[#20242e] hover:text-white"
          title="Settings"
          aria-label="Settings"
        >
          <Settings size={16} />
        </button>

        <button
          type="button"
          onClick={onOpenDeploy}
          className="ml-1 flex items-center gap-1.5 rounded-md bg-ide-accent px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-indigo-500"
          title="Deploy to Vercel"
        >
          <Rocket size={15} />
          <span className="hidden sm:inline">Deploy</span>
        </button>

        <div className="mx-1 h-5 w-px bg-ide-border" />

        <AuthStatus auth={auth} onLogin={onLogin} onLogout={onLogout} />
      </div>
    </header>
  )
}
