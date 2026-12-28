import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import Button from './button';
import Card from './card';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unexpected rendering error.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, info);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[var(--canvas-parchment)] text-[var(--ink)] flex items-center justify-center p-6">
          <Card
            role="alert"
            surface="white"
            className="max-w-md w-full p-8 text-center flex flex-col items-center gap-4 border-[var(--status-danger-border)]"
          >
            <div className="w-12 h-12 rounded-full bg-[var(--status-danger-bg)] text-[var(--status-danger-text)] flex items-center justify-center">
              <AlertCircle className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-[19px] font-semibold text-[var(--ink)]">
                Terjadi kesalahan saat memuat halaman
              </h1>
              <p className="text-[13px] text-[var(--ink-muted)] break-words">
                {this.state.message}
              </p>
            </div>
            <Button onClick={this.handleReload}>
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              Muat Ulang Halaman
            </Button>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}
