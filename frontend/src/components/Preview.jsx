import { useMemo, useState } from 'react'
import { Monitor, RefreshCw } from 'lucide-react'
import { buildSrcDoc } from '../lib/srcDoc'
import useDebounce from '../hooks/useDebounce'

/**
 * Sandboxed live preview. Recomputes the combined document ~300ms after the
 * last edit. The iframe uses sandbox="allow-scripts" only — no
 * allow-same-origin — so user scripts cannot reach the parent document.
 */
export default function Preview({ html, css, js }) {
  const dHtml = useDebounce(html, 300)
  const dCss = useDebounce(css, 300)
  const dJs = useDebounce(js, 300)
  const [reloadKey, setReloadKey] = useState(0)

  const srcDoc = useMemo(
    () => buildSrcDoc({ html: dHtml, css: dCss, js: dJs }),
    [dHtml, dCss, dJs],
  )

  return (
    <div className="flex h-full min-h-0 flex-col bg-ide-panel">
      <div className="flex shrink-0 items-center justify-between border-b border-ide-border px-4 py-2.5">
        <div className="flex items-center gap-2 text-sm font-medium text-neutral-300">
          <Monitor size={15} className="text-emerald-400" />
          <span>Preview</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden items-center gap-1.5 text-xs text-neutral-500 sm:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            live
          </span>
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            title="Reload preview"
            className="rounded-md p-1.5 text-neutral-400 transition-colors hover:bg-ide-elevated hover:text-neutral-100"
          >
            <RefreshCw size={15} />
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 bg-white">
        <iframe
          key={reloadKey}
          title="Live preview"
          sandbox="allow-scripts"
          srcDoc={srcDoc}
          className="h-full w-full border-0 bg-white"
        />
      </div>
    </div>
  )
}
