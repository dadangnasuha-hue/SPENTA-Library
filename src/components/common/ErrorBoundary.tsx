import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from './Button';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Terjadi kesalahan pada aplikasi.' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F7F9FC] dark:bg-[#0A111F] p-6">
          <div className="max-w-md w-full rounded-2xl border border-[#E4EAF2] dark:border-[#1F2D45] bg-white dark:bg-[#111A2C] p-8 text-center shadow-[0_8px_24px_-12px_rgba(18,45,82,0.14)]">
            <div className="h-12 w-12 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="h-6 w-6 text-[#C92A37] dark:text-rose-400" />
            </div>
            <h1 className="text-lg font-bold tracking-tight text-[#122D52] dark:text-white">Terjadi Kendala Aplikasi</h1>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-2 leading-relaxed break-words">{this.state.message}</p>
            <Button className="mt-6" onClick={() => window.location.reload()}>
              Muat Ulang Halaman
            </Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
