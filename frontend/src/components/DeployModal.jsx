import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Rocket,
  X,
} from 'lucide-react'
import { deploy } from '../lib/api'

/**
 * Deploy flow. On open the user confirms; we build the files (via getFiles),
 * POST /api/deploy, and show the resulting URL or the backend error (including
 * a 501 "not configured" message).
 */
export default function DeployModal({ open, onClose, projectName, getFiles }) {
  const [status, setStatus] = useState('idle') // idle | deploying | success | error
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (open) {
      setStatus('idle')
      setResult(null)
      setError(null)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && status !== 'deploying' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose, status])

  if (!open) return null

  const runDeploy = async () => {
    setStatus('deploying')
    setError(null)
    setResult(null)
    try {
      const files = getFiles()
      const data = await deploy({
        projectName: projectName || 'ai-website',
        files,
      })
      setResult(data)
      setStatus('success')
    } catch (e) {
      setError(e?.message || 'Deploy failed.')
      setStatus('error')
    }
  }

  const close = () => {
    if (status !== 'deploying') onClose()
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4"
      onMouseDown={close}
    >
      <div
        className="w-full max-w-md animate-fade-in overflow-hidden rounded-xl border border-ide-border bg-ide-panel shadow-2xl"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-ide-border px-5 py-3.5">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-neutral-100">
            <Rocket size={16} className="text-ide-accent" />
            Deploy to Vercel
          </h2>
          <button
            type="button"
            onClick={close}
            disabled={status === 'deploying'}
            className="rounded-md p-1.5 text-neutral-400 transition-colors hover:bg-ide-elevated hover:text-white disabled:opacity-40"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        <div className="space-y-4 px-5 py-4">
          <div className="rounded-md border border-ide-border bg-ide-bg px-3 py-2.5">
            <p className="text-xs text-neutral-500">Project</p>
            <p className="truncate text-sm font-medium text-neutral-100">
              {projectName || 'ai-website'}
            </p>
            <p className="mt-1 text-[11px] text-neutral-600">
              Ships <span className="font-mono">index.html</span> (standalone),{' '}
              <span className="font-mono">style.css</span> and{' '}
              <span className="font-mono">script.js</span>.
            </p>
          </div>

          {status === 'success' && result && (
            <div className="space-y-3 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-3">
              <div className="flex items-center gap-2 text-sm font-medium text-emerald-300">
                <CheckCircle2 size={16} />
                Deployed successfully
              </div>
              {result.url && (
                <a
                  href={result.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 break-all text-sm text-emerald-200 underline decoration-emerald-500/40 underline-offset-2 hover:text-emerald-100"
                >
                  <ExternalLink size={14} className="shrink-0" />
                  {result.url}
                </a>
              )}
              {result.inspectorUrl && (
                <a
                  href={result.inspectorUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 break-all text-xs text-emerald-200/70 hover:text-emerald-100"
                >
                  <ExternalLink size={12} className="shrink-0" />
                  View deployment inspector
                </a>
              )}
            </div>
          )}

          {status === 'error' && error && (
            <div className="flex items-start gap-2 rounded-md border border-red-500/30 bg-red-500/10 px-3 py-3 text-sm text-red-200">
              <AlertTriangle size={16} className="mt-0.5 shrink-0" />
              <div>
                <p className="font-medium">Deploy failed</p>
                <p className="mt-0.5 whitespace-pre-wrap break-words text-xs text-red-200/85">
                  {error}
                </p>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={close}
              disabled={status === 'deploying'}
              className="rounded-md border border-ide-border bg-ide-elevated px-3 py-2 text-sm text-neutral-200 transition-colors hover:border-neutral-500 disabled:opacity-40"
            >
              {status === 'success' ? 'Done' : 'Cancel'}
            </button>
            {status !== 'success' && (
              <button
                type="button"
                onClick={runDeploy}
                disabled={status === 'deploying'}
                className="flex items-center gap-1.5 rounded-md bg-ide-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {status === 'deploying' ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    Deploying…
                  </>
                ) : (
                  <>
                    <Rocket size={15} />
                    {status === 'error' ? 'Retry deploy' : 'Deploy now'}
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
