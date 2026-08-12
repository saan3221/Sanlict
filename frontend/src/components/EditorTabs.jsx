import { Braces, FileCode2, Palette } from 'lucide-react'
import CodeEditor from './CodeEditor'

const TABS = [
  { key: 'html', label: 'index.html', short: 'HTML', icon: FileCode2, color: 'text-orange-400' },
  { key: 'css', label: 'style.css', short: 'CSS', icon: Palette, color: 'text-sky-400' },
  { key: 'js', label: 'script.js', short: 'JS', icon: Braces, color: 'text-yellow-400' },
]

/**
 * HTML / CSS / JS tab switcher plus the active CodeMirror editor.
 */
export default function EditorTabs({ active, onActiveChange, html, css, js, onChange }) {
  const values = { html, css, js }

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#282c34]">
      <div className="flex shrink-0 items-stretch border-b border-ide-border bg-ide-panel">
        {TABS.map((tab) => {
          const Icon = tab.icon
          const isActive = active === tab.key
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => onActiveChange(tab.key)}
              className={[
                'group flex items-center gap-2 border-r border-ide-border px-4 py-2.5 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-[#282c34] text-neutral-100'
                  : 'bg-ide-panel text-neutral-400 hover:bg-ide-elevated hover:text-neutral-200',
              ].join(' ')}
              aria-pressed={isActive}
            >
              <Icon
                size={15}
                className={isActive ? tab.color : 'text-neutral-500 group-hover:text-neutral-300'}
              />
              <span className="hidden sm:inline">{tab.label}</span>
              <span className="sm:hidden">{tab.short}</span>
            </button>
          )
        })}
      </div>

      <div className="min-h-0 flex-1 overflow-hidden">
        <CodeEditor
          language={active}
          value={values[active] ?? ''}
          onChange={(next) => onChange(active, next)}
        />
      </div>
    </div>
  )
}
