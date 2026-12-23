import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    let readable = 'Something went wrong while loading this view.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed.error && parsed.error.toLowerCase().includes('permission')) {
        readable = 'Access denied. Please sign in with the authorized account and try again.';
      }
    } catch {
      if (error.message && error.message.length < 180) {
        readable = error.message;
      }
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('UI ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F5F5F7] flex items-center justify-center px-6">
          <div className="w-full max-w-md bg-white border border-black/[0.08] rounded-3xl p-8 text-center">
            <h2 className="text-xl font-semibold tracking-tight text-[#1D1D1F]">
              Unable to load view
            </h2>
            <p className="mt-2 text-sm text-[#6E6E73] leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 px-5 py-2.5 text-sm font-medium rounded-full bg-[#1D1D1F] text-white hover:bg-black/85 transition-colors cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
