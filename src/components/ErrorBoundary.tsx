import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
  onResetToDashboard?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Storyboard Studio ErrorBoundary caught:', error, info);
  }

  private handleReload = (): void => {
    window.location.reload();
  };

  private handleReset = (): void => {
    this.setState({ hasError: false });
    this.props.onResetToDashboard?.();
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0a0a0c] text-[#ededf0] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#121317] border border-[#262932] rounded-md p-6 space-y-4">
            <div className="flex items-center gap-3 text-[#d4a259]">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h1 className="text-base font-semibold tracking-tight text-[#ededf0]">
                Something went wrong
              </h1>
            </div>
            <p className="text-sm text-[#9ca3af] leading-relaxed">
              An unexpected interface error occurred. Your projects remain safely stored in your
              browser&apos;s local database.
            </p>
            <div className="flex items-center gap-2 pt-2">
              {this.props.onResetToDashboard && (
                <button
                  type="button"
                  onClick={this.handleReset}
                  className="px-3 py-1.5 text-sm bg-[#1f222a] hover:bg-[#2a2e39] border border-[#323643] rounded text-[#ededf0] transition-colors"
                >
                  Return to Dashboard
                </button>
              )}
              <button
                type="button"
                onClick={this.handleReload}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm bg-[#d4a259] hover:bg-[#dfa95b] text-[#0a0a0c] font-medium rounded transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reload App
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

