import { useMemo } from 'react'
import CodeMirror from '@uiw/react-codemirror'
import { html as htmlLang } from '@codemirror/lang-html'
import { css as cssLang } from '@codemirror/lang-css'
import { javascript as jsLang } from '@codemirror/lang-javascript'
import { oneDark } from '@codemirror/theme-one-dark'

const LANGUAGE = {
  html: () => htmlLang(),
  css: () => cssLang(),
  js: () => jsLang(),
}

/**
 * A single CodeMirror 6 editor configured for the active language. Fills the
 * height of its parent (which must have a definite height).
 */
export default function CodeEditor({ language = 'html', value, onChange }) {
  const extensions = useMemo(() => {
    const make = LANGUAGE[language] || LANGUAGE.html
    return [make()]
  }, [language])

  return (
    <CodeMirror
      value={value}
      onChange={onChange}
      theme={oneDark}
      extensions={extensions}
      height="100%"
      style={{ height: '100%', fontSize: '13px' }}
      basicSetup={{
        lineNumbers: true,
        foldGutter: true,
        highlightActiveLine: true,
        highlightActiveLineGutter: true,
        autocompletion: true,
        bracketMatching: true,
        closeBrackets: true,
        indentOnInput: true,
        highlightSelectionMatches: true,
      }}
    />
  )
}
