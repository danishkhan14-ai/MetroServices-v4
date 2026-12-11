import React from 'react';
import { CONTACT_PHONE_PRETTY } from '../lib/config.ts';

// Last line of defence: if any page throws while rendering, show a friendly screen instead of a blank page.
interface State { failed: boolean }

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { failed: false };
  static getDerivedStateFromError(): State { return { failed: true }; }
  componentDidCatch(error: unknown) { console.error('Page crashed:', error); }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24, textAlign: 'center', fontFamily: 'system-ui, sans-serif' }}>
        <p style={{ fontSize: 48 }}>⚠️</p>
        <p style={{ fontWeight: 800, fontSize: 20 }}>Something went wrong.</p>
        <p style={{ opacity: 0.7 }}>Please reload the page. If it keeps happening, call us on {CONTACT_PHONE_PRETTY}.</p>
        <button onClick={() => { window.location.href = '/'; }}
          style={{ background: '#2563EB', color: '#fff', border: 0, borderRadius: 16, padding: '12px 28px', fontWeight: 800, cursor: 'pointer' }}>Go to home</button>
      </div>
    );
  }
}

export default ErrorBoundary;
