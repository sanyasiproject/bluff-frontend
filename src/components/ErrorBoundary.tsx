// "Something went wrong" instead of a blank app: wraps the whole app and each screen or table
import '../styles/conn.css';
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { forgetTabSession } from '../lib/storage';

interface Props {
  children: ReactNode;
  /** where it broke, for the console */
  where?: string;
  /** Back to Home; without it this tab forgets its seat and the page opens fresh */
  onHome?: () => void;
}

interface State {
  error: Error | null;
}

/** one short line saying what broke and where, so a photo of this screen is enough to find the cause */
const detailOf = (where: string | undefined, error: Error): string => {
  const at = /([\w.-]+\.js):(\d+):(\d+)/.exec(error.stack ?? '');
  return [where ?? 'app', `${error.name}: ${error.message}`.slice(0, 220), at ? `${at[1]}:${at[2]}:${at[3]}` : ''].filter(Boolean).join(' · ');
};
const DETAIL_STYLE = { fontSize: 12, opacity: 0.7, userSelect: 'text', wordBreak: 'break-word', maxWidth: 520 } as const;

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error(`[${this.props.where ?? 'app'}] screen crashed`, error, info.componentStack);
  }

  private home = () => {
    const { onHome } = this.props;
    if (onHome) {
      onHome();
      this.setState({ error: null });
      return;
    }
    forgetTabSession();
    location.assign(location.pathname);
  };

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <main className="screen center-screen crash-screen" role="alert">
        <h2>Something went wrong</h2>
        <p className="muted">This screen hit a problem. Reload to try again.</p>
        <p className="crash-detail" style={DETAIL_STYLE} data-no-translate>
          {detailOf(this.props.where, this.state.error)}
        </p>
        <div className="crash-actions">
          <button className="btn primary" onClick={() => location.reload()}>
            Reload
          </button>
          <button className="btn" onClick={this.home}>
            Back to Home
          </button>
        </div>
      </main>
    );
  }
}
