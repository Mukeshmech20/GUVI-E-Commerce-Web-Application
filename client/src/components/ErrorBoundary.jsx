import { Component } from 'react';

export default class ErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error, info) { console.error('UI error:', error, info.componentStack); }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="container page">
        <div className="empty">
          <h2>This page hit a problem</h2>
          <p className="muted">Something unexpected broke while showing this page. Reloading usually fixes it.</p>
          <div className="row">
            <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>Reload page</button>
            <a className="btn btn-secondary" href="/">Go to home</a>
          </div>
        </div>
      </div>
    );
  }
}
