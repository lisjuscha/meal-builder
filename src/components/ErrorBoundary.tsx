import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props { children: ReactNode }
interface State { error: Error | null }

/** Catches render errors so a crash shows a recoverable screen, not a blank page. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('App crashed:', error, info)
  }

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-8 text-center bg-[var(--bg)] text-[var(--text)]">
          <h1 className="text-xl font-bold">Etwas ist schiefgelaufen</h1>
          <p className="text-sm text-[var(--muted)] max-w-xs">
            Die App ist auf einen Fehler gestoßen. Deine gespeicherten Daten bleiben erhalten.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="rounded-xl bg-[var(--accent-text)] px-5 py-2.5 text-sm font-medium text-white"
          >
            Neu laden
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
