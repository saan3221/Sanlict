import { useCallback, useEffect, useRef, useState } from 'react'
import TopNav from './components/TopNav'
import EditorTabs from './components/EditorTabs'
import Preview from './components/Preview'
import ChatPanel from './components/ChatPanel'
import SettingsModal from './components/SettingsModal'
import DeployModal from './components/DeployModal'
import useProject from './hooks/useProject'
import useAI from './hooks/useAI'
import { API_BASE, getHealth, getUser, loginWithGitHub, logout } from './lib/api'
import { buildSrcDoc } from './lib/srcDoc'

export default function App() {
  const {
    project,
    setName,
    setHtml,
    setCss,
    setJs,
    applyCode,
    save,
    load,
    reset,
    hasSaved,
    savedAt,
    dirty,
  } = useProject()

  const [activeTab, setActiveTab] = useState('html')
  const [chatCollapsed, setChatCollapsed] = useState(false)
  const [speed, setSpeed] = useState('Fast')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [deployOpen, setDeployOpen] = useState(false)
  const [canLoad, setCanLoad] = useState(false)

  // ---- Auth ----
  const [auth, setAuth] = useState({
    authenticated: false,
    user: null,
    loading: true,
    offline: false,
  })

  const refreshAuth = useCallback(() => {
    getUser()
      .then((d) =>
        setAuth({
          authenticated: !!d.authenticated,
          user: d.user || null,
          loading: false,
          offline: false,
        }),
      )
      .catch(() =>
        setAuth({
          authenticated: false,
          user: null,
          loading: false,
          offline: true,
        }),
      )
  }, [])

  // ---- Health ----
  const [health, setHealth] = useState(null)
  const [healthLoading, setHealthLoading] = useState(true)
  const [healthError, setHealthError] = useState(null)

  const refreshHealth = useCallback(() => {
    setHealthLoading(true)
    setHealthError(null)
    getHealth()
      .then((d) => {
        setHealth(d)
        setHealthLoading(false)
      })
      .catch((e) => {
        setHealth(null)
        setHealthError(e?.message || 'Backend unreachable.')
        setHealthLoading(false)
      })
  }, [])

  useEffect(() => {
    refreshAuth()
    refreshHealth()
    setCanLoad(hasSaved())
  }, [refreshAuth, refreshHealth, hasSaved])

  const handleLogout = useCallback(() => {
    logout()
      .catch(() => {})
      .finally(refreshAuth)
  }, [refreshAuth])

  // ---- AI ----
  // Keep a ref so getContext always sends the latest editor state.
  const projectRef = useRef(project)
  useEffect(() => {
    projectRef.current = project
  }, [project])

  const getContext = useCallback(() => {
    const p = projectRef.current
    return { html: p.html, css: p.css, js: p.js }
  }, [])

  const handleCode = useCallback(
    (code) => {
      applyCode(code)
      const first = ['html', 'css', 'js'].find((k) => code && code[k] != null)
      if (first) setActiveTab(first)
    },
    [applyCode],
  )

  const ai = useAI({ getContext, onCode: handleCode })

  // ---- Editor change dispatch ----
  const handleEditorChange = useCallback(
    (tab, value) => {
      if (tab === 'html') setHtml(value)
      else if (tab === 'css') setCss(value)
      else if (tab === 'js') setJs(value)
    },
    [setHtml, setCss, setJs],
  )

  // ---- Save / Load ----
  const handleSave = useCallback(() => {
    save()
    setCanLoad(true)
  }, [save])

  const handleLoad = useCallback(() => {
    load()
  }, [load])

  const handleReset = useCallback(() => {
    reset()
    setCanLoad(false)
  }, [reset])

  // ---- Deploy files ----
  const getDeployFiles = useCallback(() => {
    const p = projectRef.current
    return {
      'index.html': buildSrcDoc({ html: p.html, css: p.css, js: p.js }),
      'style.css': p.css,
      'script.js': p.js,
    }
  }, [])

  return (
    <div className="flex h-screen min-h-0 flex-col overflow-hidden bg-ide-bg text-neutral-200">
      <TopNav
        name={project.name}
        onNameChange={setName}
        onSave={handleSave}
        onLoad={handleLoad}
        canLoad={canLoad}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenDeploy={() => setDeployOpen(true)}
        auth={auth}
        onLogin={loginWithGitHub}
        onLogout={handleLogout}
        savedAt={savedAt}
        dirty={dirty}
      />

      <div className="flex min-h-0 flex-1 flex-col">
        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          <div className="min-h-0 flex-1 border-b border-ide-border md:border-b-0 md:border-r">
            <EditorTabs
              active={activeTab}
              onActiveChange={setActiveTab}
              html={project.html}
              css={project.css}
              js={project.js}
              onChange={handleEditorChange}
            />
          </div>
          <div className="min-h-0 flex-1">
            <Preview html={project.html} css={project.css} js={project.js} />
          </div>
        </div>

        <ChatPanel
          messages={ai.messages}
          loading={ai.loading}
          error={ai.error}
          onSend={ai.send}
          speed={speed}
          onSpeedChange={setSpeed}
          collapsed={chatCollapsed}
          onToggle={() => setChatCollapsed((v) => !v)}
          onClear={ai.clear}
        />
      </div>

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        health={health}
        healthLoading={healthLoading}
        healthError={healthError}
        apiBase={API_BASE}
        onRefreshHealth={refreshHealth}
        onReset={handleReset}
      />

      <DeployModal
        open={deployOpen}
        onClose={() => setDeployOpen(false)}
        projectName={project.name}
        getFiles={getDeployFiles}
      />
    </div>
  )
}
