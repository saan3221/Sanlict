import { useEffect } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  RotateCcw,
  Server,
  X,
  XCircle,
} from 'lucide-react'

function ProviderRow({ provider }) {
  const configured = !!provider.configured
  return (
    <li className="flex items-start justify-between gap-3 rounded-md border border-ide-border bg-ide-bg px-3 py-2.5">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          {configured ? (
            <CheckCircle2 size={15} className="shrink-0 text-emerald-400" />
          ) : (
            <XCircle size={15} className="shrink-0 text-neutral-600" />
          )}
          <span className="truncate text-sm font-medium text-neutral-100">
            {provider.label || provider.name}
          </span>
          {typeof provider.priority === 'number' && (
            <span className="rounded bg-ide-elevated px-1.5 py-0.5 text-[10px] text-neutral-400">
              priority {provider.priority}
            </span>
          )}
        </div>
        {provider.endpoint && (
          <p className="mt-1 truncate pl-[23px] text-xs text-neutral-500">
            {provider.endpoint}
          </p>
        )}
        {Array.isArray(provider.models) && provider.models.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1 pl-[23px]">
            {provider.models.map((model) => (
              <span
                key={model}
                className="rounded bg-ide-elevated px-1.5 py-0.5 text-[10px] text-neutral-400"
              >
                {model}
              </span>
            ))}
          </div>
        )}
      </div>
      <span
        className={[
          'shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium',
          configured
            ? 'bg-emerald-500/15 text-emerald-300'
            : 'bg-neutral-700/40 text-neutral-400',
        ].join(' ')}
      >
        {configured ? 'configured' : 'not configured'}
      </span>
    </li>
  )
}

export default function SettingsModal({
  open,
  onClose,
  health,
  healthLoading,
  healthError,
  apiBase,
  onRefreshHealth,
  onReset,
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const providers = health?.providers || []

  const handleReset = () => {
    if (
      window.confirm(
        'Reset the project to the starter template? This clears your saved work in this browser.',
      )
    ) {
      onReset()
      onClose()
    }
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4"
      onMouseDown={onClose}
    >
      <div
        className="max-h-[85vh] w-full max-w-lg animate-fade-in overflow-hidden rounded-xl border border-ide-border bg-ide-panel shadow-2xl"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-ide-border px-5 py-3.5">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-neutral-100">
            <Server size={16} className="text-ide-accent" />
            Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-neutral-400 transition-colors hover:bg-ide-elevated hover:text-white"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        <div className="max-h-[calc(85vh-3.25rem)] space-y-5 overflow-y-auto px-5 py-4">
          <section>
            <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-neutral-500">
              Backend
            </h3>
            <div className="rounded-md border border-ide-border bg-ide-bg px-3 py-2.5">
              <p className="text-xs text-neutral-500">API base URL</p>
              <p className="break-all font-mono text-sm text-neutral-200">
                {apiBase}
              </p>
              <p className="mt-1 text-[11px] text-neutral-600">
                Set via <span className="font-mono">VITE_API_URL</span> at build
                time.
              </p>
            </div>
          </section>

          <section>
            <div className="mb-1.5 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                AI Providers
              </h3>
              <button
                type="button"
                onClick={onRefreshHealth}
                disabled={healthLoading}
                className="flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-neutral-400 transition-colors hover:bg-ide-elevated hover:text-neutral-200 disabled:opacity-50"
              >
                <RefreshCw
                  size={13}
                  className={healthLoading ? 'animate-spin' : ''}
                />
                Refresh
              </button>
            </div>

            {healthLoading && (
              <div className="flex items-center gap-2 rounded-md border border-ide-border bg-ide-bg px-3 py-3 text-sm text-neutral-400">
                <Loader2 size={15} className="animate-spin" />
                Checking backend health…
              </div>
            )}

            {!healthLoading && healthError && (
              <div className="flex items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-3 text-sm text-amber-200">
                <AlertTriangle size={15} className="mt-0.5 shrink-0" />
                <div>
                  <p className="font-medium">Backend unreachable</p>
                  <p className="text-xs text-amber-200/80">{healthError}</p>
                </div>
              </div>
            )}

            {!healthLoading && !healthError && (
              <>
                {health?.status && (
                  <p className="mb-2 text-xs text-neutral-500">
                    Status:{' '}
                    <span className="font-medium text-emerald-300">
                      {health.status}
                    </span>
                  </p>
                )}
                {providers.length === 0 ? (
                  <p className="rounded-md border border-ide-border bg-ide-bg px-3 py-3 text-sm text-neutral-500">
                    No providers reported.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {providers.map((p) => (
                      <ProviderRow key={p.name || p.label} provider={p} />
                    ))}
                  </ul>
                )}
              </>
            )}
          </section>

          <section>
            <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-neutral-500">
              Danger zone
            </h3>
            <button
              type="button"
              onClick={handleReset}
              className="flex w-full items-center justify-center gap-2 rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2.5 text-sm font-medium text-red-300 transition-colors hover:bg-red-500/20"
            >
              <RotateCcw size={15} />
              Reset project to starter template
            </button>
          </section>
        </div>
      </div>
    </div>
  )
}
