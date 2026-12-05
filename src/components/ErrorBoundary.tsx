import { Component, type ReactNode } from 'react'

/** Shows the error instead of a blank white page if something crashes while rendering. */
export default class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div style={{ maxWidth: 560, margin: '80px auto', padding: 24, fontFamily: 'system-ui, sans-serif', color: '#0d1233' }}>
        <h1 style={{ fontSize: 22, fontWeight: 700 }}>Қате орын алды / Произошла ошибка</h1>
        <pre style={{ whiteSpace: 'pre-wrap', background: '#f5f6fb', padding: 12, borderRadius: 12, fontSize: 13 }}>{String(this.state.error?.message ?? this.state.error)}</pre>
        <button
          onClick={() => { try { Object.keys(localStorage).filter((k) => k.startsWith('shyn:')).forEach((k) => localStorage.removeItem(k)) } catch { /* ignore */ } location.reload() }}
          style={{ marginTop: 12, padding: '10px 16px', borderRadius: 12, background: '#0d1233', color: '#fff', border: 0, fontWeight: 600 }}
        >
          Қайта жүктеу / Перезагрузить
        </button>
      </div>
    )
  }
}
