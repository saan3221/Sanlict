import { useCallback, useState } from 'react'
import { generate } from '../lib/api'

// Map the UI speed selector to backend fields. Quality asks for the premium
// tier; Fast / Balanced stay on the standard tier.
const SPEED_META = {
  Fast: { speed: 'fast', premium: false },
  Balanced: { speed: 'balanced', premium: false },
  Quality: { speed: 'quality', premium: true },
}

let nextId = 1
const makeId = () => `m${nextId++}`

/**
 * Manages the AI chat: message list, loading + error state, and the generate
 * call. `getContext()` returns the current editor state to send along; `onCode`
 * receives the returned { html|null, css|null, js|null } payload.
 */
export function useAI({ getContext, onCode }) {
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const send = useCallback(
    async (rawPrompt, speedLabel = 'Balanced') => {
      const prompt = (rawPrompt || '').trim()
      if (!prompt || loading) return

      const meta = SPEED_META[speedLabel] || SPEED_META.Balanced

      setError(null)
      setMessages((m) => [
        ...m,
        { id: makeId(), role: 'user', content: prompt },
      ])
      setLoading(true)

      try {
        const context = getContext ? getContext() : {}
        const data = await generate({
          prompt,
          speed: meta.speed,
          premium: meta.premium,
          context,
        })

        if (data.code && onCode) onCode(data.code)

        const changed = ['html', 'css', 'js'].filter(
          (k) => data.code && data.code[k] != null,
        )

        setMessages((m) => [
          ...m,
          {
            id: makeId(),
            role: 'assistant',
            content: data.message || 'Here you go.',
            provider: data.provider,
            model: data.model,
            usage: data.usage,
            changed,
          },
        ])
      } catch (e) {
        const message = e?.message || 'Something went wrong.'
        setError(message)
        setMessages((m) => [
          ...m,
          { id: makeId(), role: 'error', content: message },
        ])
      } finally {
        setLoading(false)
      }
    },
    [loading, getContext, onCode],
  )

  const clear = useCallback(() => {
    setMessages([])
    setError(null)
  }, [])

  return { messages, loading, error, send, clear }
}

export default useAI
