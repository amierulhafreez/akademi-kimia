import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RefreshCw, ShieldAlert } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error?.message || 'Ralat paparan tidak dijangka.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[ErrorBoundary] Uncaught UI error:', error, info);
  }

  handleReload = () => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('v', String(Date.now()));
      window.location.replace(url.toString());
    } catch {
      window.location.reload();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 text-center shadow-xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-[#DC2626]">
              <ShieldAlert className="h-7 w-7" />
            </div>
            <h1 className="mt-4 text-lg font-extrabold text-[#0F172A]">
              Paparan Perlu Dimuat Semula
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Pelayar anda mungkin memegang versi lama portal ini. Tekan butang di bawah untuk
              memuatkan versi terkini dengan selamat.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#0F172A] px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
            >
              <RefreshCw className="h-4 w-4" />
              Muat Semula Portal
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
