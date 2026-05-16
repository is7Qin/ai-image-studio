import { Component, type ErrorInfo, type ReactNode } from 'react';

interface State {
  err: Error | null;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { err: null };

  static getDerivedStateFromError(err: Error): State {
    return { err };
  }

  componentDidCatch(err: Error, info: ErrorInfo) {
    // eslint-disable-next-line no-console
    console.error('App crashed:', err, info);
  }

  render() {
    const err = this.state.err;
    if (!err) return this.props.children;

    return (
      <div
        style={{
          minHeight: '100vh',
          padding: '24px',
          background: '#F0F0E8',
          color: '#000',
          fontFamily: 'IBM Plex Mono, ui-monospace, monospace',
          fontSize: '13px',
          lineHeight: 1.5,
        }}
      >
        <div
          style={{
            maxWidth: 700,
            margin: '0 auto',
            border: '2px solid #000',
            background: '#fff',
            boxShadow: '4px 4px 0 0 #000',
            padding: '20px',
          }}
        >
          <p style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.2em', margin: 0 }}>
            // App crashed
          </p>
          <h1 style={{ fontSize: 28, fontWeight: 700, margin: '8px 0 16px', lineHeight: 1.05 }}>
            Something broke.
          </h1>
          <pre
            style={{
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
              background: '#F0F0E8',
              border: '2px solid #000',
              padding: 12,
              fontSize: 12,
              margin: 0,
            }}
          >
            {err.name}: {err.message}
            {err.stack ? '\n\n' + err.stack : ''}
          </pre>
          <div style={{ marginTop: 16, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              onClick={() => location.reload()}
              style={{
                border: '2px solid #000',
                boxShadow: '2px 2px 0 0 #000',
                background: '#000',
                color: '#F0F0E8',
                padding: '8px 16px',
                fontFamily: 'inherit',
                fontSize: 11,
                textTransform: 'uppercase',
                letterSpacing: '0.18em',
                cursor: 'pointer',
              }}
            >
              Reload
            </button>
            <button
              onClick={() => {
                try {
                  localStorage.clear();
                } catch {
                  /* ignore */
                }
                location.reload();
              }}
              style={{
                border: '2px solid #000',
                boxShadow: '2px 2px 0 0 #000',
                background: '#fff',
                color: '#000',
                padding: '8px 16px',
                fontFamily: 'inherit',
                fontSize: 11,
                textTransform: 'uppercase',
                letterSpacing: '0.18em',
                cursor: 'pointer',
              }}
            >
              Clear data + reload
            </button>
          </div>
        </div>
      </div>
    );
  }
}
